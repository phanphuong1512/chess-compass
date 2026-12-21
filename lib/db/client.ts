import { handlePremiumRequired, notifyLinesChanged } from '@/lib/billing/premiumEvents';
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

/*
 * Graph revision. The server bumps `users.study_rev` on every write to the user's moves or cards.
 * The app remembers the revision of the graph it last downloaded in full; while the server still
 * reports that number, the next load uses the local copy instead of downloading everything again.
 * A card write of ours that moves the revision by exactly one keeps it current (the card is
 * already in IndexedDB); any other write of ours, or a failed one, forgets it, so the next load
 * downloads the graph again.
 */
const GRAPH_REV_KEY = 'cc_study_rev';

function storedGraphRev(): number | null {
  try {
    const raw = localStorage.getItem(GRAPH_REV_KEY);
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function setStoredGraphRev(rev: number | null): void {
  try {
    if (rev === null) localStorage.removeItem(GRAPH_REV_KEY);
    else localStorage.setItem(GRAPH_REV_KEY, String(rev));
  } catch {
    /* storage blocked: every load downloads the graph */
  }
}

/** The next load downloads the whole graph again (after a write that is not a card review). */
export function invalidateGraphRev(): void {
  setStoredGraphRev(null);
}

async function noteCardWriteRev(res: Response): Promise<void> {
  const body = (await res.clone().json().catch(() => null)) as { rev?: unknown } | null;
  const rev = Number(body?.rev);
  const known = storedGraphRev();
  setStoredGraphRev(Number.isFinite(rev) && known !== null && rev === known + 1 ? rev : null);
}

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
  // A free-plan limit (e.g. the line cap): open the upgrade dialog.
  await handlePremiumRequired(res);
  if (url === '/api/study/moves') {
    invalidateGraphRev();
    // Only move writes change the line count the sidebar shows.
    if (res.ok) notifyLinesChanged();
  }
  return res;
}

export async function clearLocalStudyCache(): Promise<void> {
  invalidateGraphRev();
  await dexieDb.transaction(
    'rw',
    [
      dexieDb.repertoires,
      dexieDb.nodes,
      dexieDb.edges,
      dexieDb.cards,
      dexieDb.reviewLogs,
      dexieDb.deviations,
    ],
    async () => {
      await Promise.all([
        dexieDb.repertoires.clear(),
        dexieDb.nodes.clear(),
        dexieDb.edges.clear(),
        dexieDb.cards.clear(),
        dexieDb.reviewLogs.clear(),
        dexieDb.deviations.clear(),
      ]);
    }
  );
}

export async function fetchRepertoiresFromD1(): Promise<Repertoire[]> {
  try {
    const res = await fetch('/api/study/repertoires', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const serverReps = json.data as Repertoire[];
        // Signed-in D1 state is authoritative: replace local cache so another
        // account's or old local repertoires never leak into this account.
        await dexieDb.repertoires.clear();
        if (serverReps.length > 0) {
          await dexieDb.repertoires.bulkPut(serverReps);
        }
        return [...serverReps].sort((a, b) => a.createdAt - b.createdAt);
      }
      return [];
    }
    if (res.status === 401) {
      return [];
    }
    console.warn('D1 repertoires request failed with status', res.status);
    return [];
  } catch (err) {
    console.warn('Network fetch from D1 repertoires failed, using local cache:', err);
  }

  // Offline fallback to local Dexie (never re-expose legacy seeded defaults)
  const fallbackReps = await dexieDb.repertoires.toArray();
  return fallbackReps
    .filter((r) => !isLegacySeedRepertoire(r.id))
    .sort((a, b) => a.createdAt - b.createdAt);
}

/** Thrown when the server refuses a write because the session is missing or expired. */
export class SignInRequiredError extends Error {
  constructor() {
    super('Sign in required to save repertoires on the server.');
    this.name = 'SignInRequiredError';
  }
}

/**
 * Saves a new repertoire on the server and in the local cache. A missing session throws
 * SignInRequiredError and stores nothing. Any other failure (network, 5xx) still keeps the
 * local copy, so a server hiccup never loses what the user just made.
 */
export async function createRepertoireInD1(repertoire: Repertoire): Promise<void> {
  let res: Response | null = null;
  try {
    res = await fetch('/api/study/repertoires', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(repertoire),
    });
  } catch (err) {
    console.warn('Sync repertoire to D1 deferred:', err);
  }
  if (res?.status === 401) throw new SignInRequiredError();
  if (res && !res.ok) console.warn('Sync repertoire to D1 deferred: status', res.status);
  await dexieDb.repertoires.put(repertoire);
}

/**
 * Deletes a repertoire on the server, then on this device. Throws when the server keeps it, so the
 * caller can say so: deleting only the local copy would bring it back at the next sync. Signed out
 * (401), the repertoire only lives on this device and is deleted there.
 */
export async function deleteRepertoireFromD1(id: string): Promise<void> {
  const res = await fetch(`/api/study/repertoires?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok && res.status !== 401) throw new Error(`Delete repertoire failed: ${res.status}`);
  await dexieDb.repertoires.delete(id);
  await dexieDb.edges.where('repertoireId').equals(id).delete();
  await dexieDb.cards.filter((c) => c.repertoireId === id).delete();
  invalidateGraphRev();
  if (res.ok) notifyLinesChanged();
}

type Graph = { nodes: RepertoireNode[]; edges: RepertoireEdge[]; cards: FSRSCard[] };

/** Parallel page requests during a full download. */
const GRAPH_PAGE_CONCURRENCY = 3;

async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.success ? (json.data as T) : null;
}

/**
 * The whole graph in small pages (moves per repertoire, then cards), so no single request has to
 * serialise thousands of rows within the Worker's CPU limit. Null when any page fails.
 */
async function downloadGraphInPages(repertoireIds: string[]): Promise<Graph | null> {
  const nodes = new Map<string, RepertoireNode>();
  const edges: RepertoireEdge[] = [];
  let failed = false;

  let cursor = 0;
  const worker = async () => {
    while (!failed && cursor < repertoireIds.length) {
      const repertoireId = repertoireIds[cursor++];
      let after: number | null = 0;
      while (!failed && after !== null) {
        const page: { edges: RepertoireEdge[]; nodes: RepertoireNode[]; next: number | null } | null = await getJson(
          `/api/study/moves?part=edges&repertoireId=${encodeURIComponent(repertoireId)}&after=${after}`
        );
        if (!page) {
          failed = true;
          break;
        }
        edges.push(...page.edges);
        for (const n of page.nodes) nodes.set(n.id, n);
        after = page.next;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(GRAPH_PAGE_CONCURRENCY, repertoireIds.length) }, worker));
  if (failed) return null;

  const cards: FSRSCard[] = [];
  let after: string | null = '';
  while (after !== null) {
    const page: { cards: FSRSCard[]; next: string | null } | null = await getJson(
      `/api/study/moves?part=cards&after=${encodeURIComponent(after)}`
    );
    if (!page) return null;
    cards.push(...page.cards);
    after = page.next;
  }

  // The same order the one-shot download gave: by sort order, then by insertion.
  edges.sort((x, y) => x.sortOrder - y.sortOrder || Number(x.id ?? 0) - Number(y.id ?? 0));
  return { nodes: [...nodes.values()], edges, cards };
}

/** Reviews still queued (the flush failed) are newer than the server's copy. */
function withPendingCards(graph: Graph): Graph {
  if (cardQueue.length === 0) return graph;
  const pending = new Map(cardQueue.map((item) => [item.card.id, item.card]));
  return { ...graph, cards: graph.cards.map((card) => pending.get(card.id) ?? card) };
}

async function replaceLocalGraph(server: Graph): Promise<void> {
  // Signed-in D1 graph is authoritative: replace cached data so stale
  // nodes/edges/cards from another account never bleed through.
  await dexieDb.nodes.clear();
  if (server.nodes.length > 0) await dexieDb.nodes.bulkPut(server.nodes);
  await dexieDb.edges.clear();
  if (server.edges.length > 0) {
    await dexieDb.edges.bulkAdd(server.edges.map((e) => ({ ...e, id: undefined })));
  }
  await dexieDb.cards.clear();
  if (server.cards.length > 0) await dexieDb.cards.bulkPut(server.cards);
}

/**
 * The signed-in user's graph. Asks the server for its graph revision first: unchanged since the
 * last full download, the IndexedDB copy is used; otherwise the graph is downloaded in pages
 * (repertoire ids from IndexedDB, refreshed by fetchRepertoiresFromD1 just before).
 * With `repertoireId`, that repertoire only, in one request.
 */
export async function fetchGraphFromD1(repertoireId?: string): Promise<Graph> {
  // Send pending reviews first so the server copy we are about to cache is current.
  await flushCardWrites();
  try {
    if (repertoireId) {
      const res = await fetch(`/api/study/moves?repertoireId=${encodeURIComponent(repertoireId)}`, { cache: 'no-store' });
      if (res.status === 401) return { nodes: [], edges: [], cards: [] };
      const json = res.ok ? await res.json() : null;
      if (json?.success && json.data) {
        const server = withPendingCards(json.data as Graph);
        if (server.nodes.length > 0) await dexieDb.nodes.bulkPut(server.nodes);
        await dexieDb.edges.where('repertoireId').equals(repertoireId).delete();
        if (server.edges.length > 0) {
          await dexieDb.edges.bulkAdd(server.edges.map((e) => ({ ...e, id: undefined })));
        }
        if (server.cards.length > 0) await dexieDb.cards.bulkPut(server.cards);
        return server;
      }
      return readLocalGraph(repertoireId);
    }

    const known = storedGraphRev();
    const head = await fetch(`/api/study/moves?rev=${known ?? -1}`, { cache: 'no-store' });
    if (head.status === 401) return { nodes: [], edges: [], cards: [] };
    const headJson = head.ok ? await head.json() : null;
    const status = headJson?.success ? (headJson.data as { rev: number; unchanged: boolean }) : null;
    if (status) {
      if (status.unchanged && known !== null) return readLocalGraph();
      const repertoireIds = (await dexieDb.repertoires.toArray()).map((r) => r.id);
      const downloaded = await downloadGraphInPages(repertoireIds);
      if (downloaded) {
        const server = withPendingCards(downloaded);
        await replaceLocalGraph(server);
        setStoredGraphRev(status.rev);
        return server;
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
  repertoireId: string,
  options: { initialLearned?: boolean } = {}
): Promise<boolean> {
  if (moves.length === 0) return true;
  const initialLearned = Boolean(options.initialLearned);
  // 60 moves per Worker request keeps chess.js validation ~4 ms CPU (< 10 ms Free Tier cap)
  // while server-side db.batch() executes each chunk in ~3 D1 subrequests (< 50 cap).
  const CHUNK_SIZE = 60;
  const CONCURRENCY = 2;
  const chunks: Array<typeof moves> = [];
  for (let i = 0; i < moves.length; i += CHUNK_SIZE) {
    chunks.push(moves.slice(i, i + CHUNK_SIZE));
  }
  try {
    // Send the first chunk alone so sendWithRepertoireSync creates the parent repertoire once if missing.
    const firstRes = await sendWithRepertoireSync('/api/study/moves', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moves: chunks[0], repertoireId, initialLearned }),
    });
    if (!firstRes.ok) return false;

    if (chunks.length > 1) {
      let cursor = 1;
      let failed = false;
      const worker = async () => {
        while (!failed && cursor < chunks.length) {
          const idx = cursor++;
          const res = await sendWithRepertoireSync('/api/study/moves', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ moves: chunks[idx], repertoireId, initialLearned }),
          });
          if (!res.ok) failed = true;
        }
      };
      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, chunks.length - 1) }, () => worker())
      );
      if (failed) return false;
    }
    return true;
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
  invalidateGraphRev();
  const CHUNK_SIZE = 100;
  try {
    for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
      await fetch('/api/study/moves', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates: updates.slice(i, i + CHUNK_SIZE) }),
      });
    }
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
  const CHUNK_SIZE = 60;
  invalidateGraphRev();
  try {
    for (let i = 0; i < edges.length; i += CHUNK_SIZE) {
      await fetch('/api/study/moves', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ edges: edges.slice(i, i + CHUNK_SIZE), repertoireId }),
      });
    }
    notifyLinesChanged();
  } catch (err) {
    console.warn('D1 delete edges deferred:', err);
  }
}

// Card reviews are saved locally at once and sent to D1 in batches: one
// request every few seconds instead of one per reviewed move.
const CARD_FLUSH_DELAY_MS = 4000;
const CARD_BATCH_LIMIT = 100;
type QueuedCard = { card: FSRSCard; log?: ReviewLog };
let cardQueue: QueuedCard[] = [];
let cardFlushTimer: ReturnType<typeof setTimeout> | null = null;
let cardFlushHooked = false;

/** Send every queued card review now. `keepalive` lets it outlive a closing tab. */
export async function flushCardWrites(keepalive = false): Promise<void> {
  if (cardFlushTimer) clearTimeout(cardFlushTimer);
  cardFlushTimer = null;
  while (cardQueue.length > 0) {
    const batch = cardQueue.splice(0, CARD_BATCH_LIMIT);
    try {
      const res = await sendWithRepertoireSync('/api/study/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cards: batch }),
        keepalive,
      });
      if (res.ok) await noteCardWriteRev(res);
      else invalidateGraphRev();
      // A server error may pass; try again with the next flush. A 4xx will not.
      if (res.status >= 500) {
        cardQueue.unshift(...batch);
        scheduleCardFlush();
        return;
      }
    } catch (err) {
      // Offline: keep the batch for the next flush. The local copy is already saved.
      console.warn('D1 card sync deferred:', err);
      invalidateGraphRev();
      cardQueue.unshift(...batch);
      scheduleCardFlush();
      return;
    }
  }
}

function scheduleCardFlush() {
  if (!cardFlushHooked && typeof window !== 'undefined') {
    cardFlushHooked = true;
    window.addEventListener('pagehide', () => void flushCardWrites(true));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void flushCardWrites(true);
    });
  }
  if (!cardFlushTimer) cardFlushTimer = setTimeout(() => void flushCardWrites(), CARD_FLUSH_DELAY_MS);
}

export async function updateCardInD1(card: FSRSCard, log?: ReviewLog): Promise<void> {
  await dexieDb.cards.put(card);
  if (log) await dexieDb.reviewLogs.put(log);
  // A newer write of the same card replaces a queued one unless that one carries a review log.
  const queued = cardQueue.findIndex((item) => item.card.id === card.id && !item.log);
  if (queued >= 0) cardQueue.splice(queued, 1);
  cardQueue.push({ card, log });
  if (cardQueue.length >= CARD_BATCH_LIMIT) void flushCardWrites();
  else scheduleCardFlush();
}

export async function fetchDeviationsFromD1(repertoireId?: string): Promise<DeviationReport[]> {
  try {
    const url = repertoireId
      ? `/api/study/deviations?repertoireId=${encodeURIComponent(repertoireId)}`
      : '/api/study/deviations';
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        if (!repertoireId) {
          await dexieDb.deviations.clear();
        }
        if (json.data.length > 0) {
          await dexieDb.deviations.bulkPut(json.data);
        }
        return json.data;
      }
    } else if (res.status === 401) {
      return [];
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
