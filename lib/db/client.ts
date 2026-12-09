import type {
  Repertoire,
  RepertoireNode,
  RepertoireEdge,
  FSRSCard,
  ReviewLog,
  DeviationReport,
  MoveAnnotation,
} from '@/types/chess';
import { db as dexieDb } from './index';
import { isLegacySeedRepertoire } from '@/lib/chess/onboardingInsights';

/**
 * Cloudflare D1 Client Service with offline IndexedDB synchronizer.
 * Reads & writes all repertoires, nodes, moves, FSRS cards, and deviations
 * directly to Cloudflare D1 database.
 */

/**
 * POST/PATCH to a study route. If the server answers 404 `repertoire_not_found`
 * (the repertoire only exists in IndexedDB, e.g. a seed or one created while
 * signed out), upload that repertoire and retry. Up to 3 uploads per call.
 */
async function sendWithRepertoireSync(url: string, init: RequestInit): Promise<Response> {
  let res = await fetch(url, init);
  for (let attempt = 0; attempt < 3 && res.status === 404; attempt++) {
    const body = await res.clone().json().catch(() => null);
    if (body?.error !== 'repertoire_not_found' || typeof body.repertoireId !== 'string') break;
    const local = await dexieDb.repertoires.get(body.repertoireId);
    if (!local) break;
    const created = await fetch('/api/study/repertoires', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(local),
    });
    if (!created.ok) break;
    res = await fetch(url, init);
  }
  return res;
}

export async function fetchRepertoiresFromD1(): Promise<Repertoire[]> {
  try {
    const res = await fetch('/api/study/repertoires');
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const serverReps = json.data as Repertoire[];
        const serverIds = new Set(serverReps.map((r) => r.id));
        for (const r of serverReps) {
          await dexieDb.repertoires.put(r);
        }
        // Keep user-created repertoires that so far exist only on this device, and upload them.
        // Never auto-upload legacy seeded defaults into a newly signed-in user's empty account.
        const localOnly = (await dexieDb.repertoires.toArray()).filter(
          (r) => !serverIds.has(r.id) && !(serverReps.length === 0 && isLegacySeedRepertoire(r.id))
        );
        for (const r of localOnly) {
          fetch('/api/study/repertoires', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(r),
          }).catch(() => undefined);
        }
        return [...serverReps, ...localOnly].sort((a, b) => a.createdAt - b.createdAt);
      }
    }
  } catch (err) {
    console.warn('Network fetch from D1 repertoires failed, using local cache:', err);
  }

  // Fallback to local Dexie
  return dexieDb.repertoires.toArray();
}

export async function createRepertoireInD1(repertoire: Repertoire): Promise<void> {
  // Save local first
  await dexieDb.repertoires.put(repertoire);

  try {
    await fetch('/api/study/repertoires', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(repertoire),
    });
  } catch (err) {
    console.warn('Sync repertoire to D1 deferred:', err);
  }
}

export async function deleteRepertoireFromD1(id: string): Promise<void> {
  await dexieDb.repertoires.delete(id);
  await dexieDb.edges.where('repertoireId').equals(id).delete();

  try {
    await fetch(`/api/study/repertoires?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    console.warn('Delete repertoire from D1 deferred:', err);
  }
}

export async function fetchGraphFromD1(
  repertoireId?: string
): Promise<{ nodes: RepertoireNode[]; edges: RepertoireEdge[]; cards: FSRSCard[] }> {
  try {
    const url = repertoireId
      ? `/api/study/moves?repertoireId=${encodeURIComponent(repertoireId)}`
      : '/api/study/moves';
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const server = json.data as { nodes: RepertoireNode[]; edges: RepertoireEdge[]; cards: FSRSCard[] };
        const local = await readLocalGraph(repertoireId);

        // Cache into Dexie (cards and nodes by id; edges by their natural key, below)
        for (const n of server.nodes) await dexieDb.nodes.put(n);
        for (const c of server.cards) await dexieDb.cards.put(c);

        // Merge in data that so far exists only on this device (made offline or signed out).
        const edgeKey = (e: RepertoireEdge) => `${e.repertoireId}|${e.fromNodeId}|${e.toNodeId}|${e.san}`;
        const serverEdgeKeys = new Set(server.edges.map(edgeKey));
        const localOnlyEdges = local.edges.filter((e) => !serverEdgeKeys.has(edgeKey(e)));
        for (const e of server.edges) {
          const existing = local.edges.find((l) => edgeKey(l) === edgeKey(e));
          if (!existing) await dexieDb.edges.add({ ...e, id: undefined });
        }
        const nodeIds = new Set(server.nodes.map((n) => n.id));
        const cardIds = new Set(server.cards.map((c) => c.id));

        return {
          nodes: [...server.nodes, ...local.nodes.filter((n) => !nodeIds.has(n.id))],
          edges: [...server.edges, ...localOnlyEdges],
          cards: [...server.cards, ...local.cards.filter((c) => !cardIds.has(c.id))],
        };
      }
    }
  } catch (err) {
    console.warn('Network fetch from D1 moves failed, using local cache:', err);
  }

  // Fallback to local Dexie
  return readLocalGraph(repertoireId);
}

async function readLocalGraph(
  repertoireId?: string
): Promise<{ nodes: RepertoireNode[]; edges: RepertoireEdge[]; cards: FSRSCard[] }> {
  const nodes = await dexieDb.nodes.toArray();
  const edges = repertoireId
    ? await dexieDb.edges.where('repertoireId').equals(repertoireId).toArray()
    : await dexieDb.edges.toArray();
  const cards = await dexieDb.cards.toArray();
  return { nodes, edges, cards };
}

export async function recordMoveInD1(data: {
  fromFen: string;
  toFen: string;
  san: string;
  uci: string;
  repertoireId: string;
  sortOrder?: number;
  annotation?: MoveAnnotation;
}): Promise<{ node: RepertoireNode; edge: RepertoireEdge | null }> {
  try {
    const res = await sendWithRepertoireSync('/api/study/moves', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn('Direct D1 move post failed:', err);
  }

  // Fallback
  return {
    node: { id: data.toFen, fen: data.toFen, comments: '', annotations: [] },
    edge: null,
  };
}

export async function batchRecordMovesInD1(
  moves: Array<{
    fromFen: string;
    toFen: string;
    san: string;
    uci: string;
    sortOrder?: number;
    annotation?: MoveAnnotation;
  }>,
  repertoireId: string
): Promise<boolean> {
  if (moves.length === 0) return true;
  try {
    const res = await sendWithRepertoireSync('/api/study/moves', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moves, repertoireId }),
    });
    return res.ok;
  } catch (err) {
    console.warn('D1 batch moves deferred:', err);
    return false;
  }
}

export async function updateEdgesInD1(
  updates: Array<{
    fromNodeId: string;
    toNodeId: string;
    san: string;
    repertoireId: string;
    annotation?: MoveAnnotation;
    sortOrder?: number;
  }>
): Promise<void> {
  if (updates.length === 0) return;
  try {
    await fetch('/api/study/moves', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates }),
    });
  } catch (err) {
    console.warn('D1 update edges deferred:', err);
  }
}

export async function deleteEdgesFromD1(
  edges: Array<{ fromNodeId: string; toNodeId: string; san: string }>,
  repertoireId: string
): Promise<void> {
  if (edges.length === 0) return;
  for (const e of edges) {
    await dexieDb.edges
      .where('repertoireId')
      .equals(repertoireId)
      .filter((row) => row.fromNodeId === e.fromNodeId && row.toNodeId === e.toNodeId && row.san === e.san)
      .delete();
  }
  try {
    await fetch('/api/study/moves', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ edges, repertoireId }),
    });
  } catch (err) {
    console.warn('D1 delete edges deferred:', err);
  }
}

export async function updateCardInD1(card: FSRSCard, log?: ReviewLog): Promise<void> {
  await dexieDb.cards.put(card);
  if (log) await dexieDb.reviewLogs.put(log);

  try {
    await sendWithRepertoireSync('/api/study/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ card, log }),
    });
  } catch (err) {
    console.warn('D1 update card deferred:', err);
  }
}

export async function fetchDeviationsFromD1(repertoireId?: string): Promise<DeviationReport[]> {
  try {
    const url = repertoireId
      ? `/api/study/deviations?repertoireId=${encodeURIComponent(repertoireId)}`
      : '/api/study/deviations';
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        for (const d of json.data) {
          await dexieDb.deviations.put(d);
        }
        return json.data;
      }
    }
  } catch (err) {
    console.warn('D1 deviations fetch deferred:', err);
  }

  return dexieDb.deviations.toArray();
}

export async function recordDeviationsInD1(deviations: DeviationReport[]): Promise<void> {
  for (const d of deviations) {
    await dexieDb.deviations.put(d);
  }

  try {
    await sendWithRepertoireSync('/api/study/deviations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(deviations),
    });
  } catch (err) {
    console.warn('D1 record deviations deferred:', err);
  }
}

export async function markDeviationTrainedInD1(id: number): Promise<void> {
  await dexieDb.deviations.update(id, { addedToTraining: true });

  try {
    await fetch('/api/study/deviations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, addedToTraining: true }),
    });
  } catch (err) {
    console.warn('D1 mark deviation deferred:', err);
  }
}
