import type { FSRSCard, RepertoireEdge } from '@/types/chess';

/**
 * Free plan: learning cap (change unify-free-learning-cap).
 *
 * Every line can be imported, browsed and reviewed on every plan. What the free plan caps is how
 * many lines the user has learned: a line counts once every move of yours on it has been learned
 * (its card is no longer new). Past the cap, Learn opens the upgrade dialog; reviewing and
 * practising what was already learned is never blocked.
 *
 * Lines are root-to-leaf paths of one repertoire, walked the way lib/chess/repertoireTree.ts walks
 * them for a lesson (same edge order, same rule for a transposition back into the path), so the
 * count matches the lines a Learn session shows. No chess.js here: whose move an edge is comes
 * from the side to move in its from-position id (a normalised FEN).
 */

export interface CapRepertoire {
  id: string;
  color: 'white' | 'black';
}

export interface LearnedLines {
  /** Lines whose every move of yours is learned. */
  learned: number;
  /** All lines. */
  total: number;
}

/** Guard against a pathological graph: stop counting after this many lines. */
const MAX_LINES = 50_000;

/** Same rule as cardNeeds() in lib/chess/lesson.ts: never graded means not learned. */
function isNew(card: FSRSCard | undefined): boolean {
  return !card || card.reps === 0 || card.state === 'new';
}

function sideToMove(nodeId: string): 'w' | 'b' {
  return nodeId.split(' ')[1] === 'b' ? 'b' : 'w';
}

export function countLearnedLines(
  repertoires: CapRepertoire[],
  edges: RepertoireEdge[],
  cards: FSRSCard[],
  rootNodeId: string
): LearnedLines {
  const out: LearnedLines = { learned: 0, total: 0 };
  for (const rep of repertoires) {
    const ours = rep.color === 'white' ? 'w' : 'b';
    const children = new Map<string, RepertoireEdge[]>();
    for (const e of edges) {
      if (e.repertoireId !== rep.id) continue;
      let list = children.get(e.fromNodeId);
      if (!list) children.set(e.fromNodeId, (list = []));
      list.push(e);
    }
    for (const list of children.values()) list.sort((a, b) => a.sortOrder - b.sortOrder);
    const cardOf = new Map<string, FSRSCard>();
    for (const c of cards) {
      if (!c.repertoireId || c.repertoireId === rep.id) cardOf.set(c.nodeId, c);
    }

    const onPath = new Set<string>([rootNodeId]);
    // Number of moves of yours on the current path that are not learned yet.
    let fresh = 0;
    let ourMoves = 0;
    const walk = (nodeId: string): void => {
      if (out.total >= MAX_LINES) return;
      const next = children.get(nodeId) ?? [];
      if (next.length === 0) {
        if (onPath.size > 1) {
          out.total++;
          if (ourMoves > 0 && fresh === 0) out.learned++;
        }
        return;
      }
      for (const edge of next) {
        if (onPath.has(edge.toNodeId)) continue;
        const mine = sideToMove(edge.fromNodeId) === ours;
        const isFresh = mine && isNew(cardOf.get(edge.toNodeId));
        if (mine) ourMoves++;
        if (isFresh) fresh++;
        onPath.add(edge.toNodeId);
        walk(edge.toNodeId);
        onPath.delete(edge.toNodeId);
        if (isFresh) fresh--;
        if (mine) ourMoves--;
      }
    };
    walk(rootNodeId);
  }
  return out;
}

/** New lines the user may still start learning; Infinity without a cap. */
export function newLineAllowance(limit: number | null, learned: number): number {
  return limit === null ? Infinity : Math.max(0, limit - learned);
}

/** The first `allowance` lines of a Learn session (all of them without a cap). */
export function capLearnLines<T>(lines: T[], allowance: number | null | undefined): T[] {
  if (allowance === null || allowance === undefined || !Number.isFinite(allowance)) return lines;
  return lines.slice(0, Math.max(0, Math.floor(allowance)));
}

/*
 * The current count, published by the study workspace (which holds the graph) and read by the
 * sidebar plan block and Settings → Billing. A tiny external store for useSyncExternalStore.
 */
let published: LearnedLines | null = null;
const listeners = new Set<() => void>();

export function publishLearnedLines(value: LearnedLines | null): void {
  if (published?.learned === value?.learned && published?.total === value?.total) return;
  published = value;
  for (const l of listeners) l();
}

export function getLearnedLines(): LearnedLines | null {
  return published;
}

export function subscribeLearnedLines(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
