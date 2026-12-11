import type { RepertoireEdge } from '@/types/chess';
import { fenToNodeId } from './dag';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/**
 * Repertoires in the order the user dragged them to. Ids not in `order` (new repertoires) keep
 * their incoming order after the ordered ones.
 */
export function applyOrder<T extends { id: string }>(items: T[], order: readonly string[]): T[] {
  const rank = new Map(order.map((id, i) => [id, i]));
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => {
      const ra = rank.get(a.item.id);
      const rb = rank.get(b.item.id);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return a.i - b.i;
    })
    .map((x) => x.item);
}

/** Moves `id` to the slot of `targetId` inside `ids`; returns a new array. */
export function moveBefore(ids: readonly string[], id: string, targetId: string): string[] {
  if (id === targetId) return [...ids];
  const from = ids.indexOf(id);
  const to = ids.indexOf(targetId);
  if (from < 0 || to < 0) return [...ids];
  const next = [...ids];
  next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
}

/** Moves `id` one step earlier (-1) or later (+1). */
export function moveBy(ids: readonly string[], id: string, delta: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= ids.length) return [...ids];
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/**
 * The position that names a repertoire: follow its first move from the start while there is
 * only one reply, up to `maxPlies`. Returns the node id (a FEN without counters) and the last move.
 */
export function repertoireThumbnail(
  edges: readonly Pick<RepertoireEdge, 'fromNodeId' | 'toNodeId' | 'uci' | 'sortOrder'>[],
  maxPlies = 8
): { fen: string; lastMove?: [string, string] } {
  const children = new Map<string, typeof edges[number][]>();
  for (const e of edges) {
    const list = children.get(e.fromNodeId);
    if (list) list.push(e);
    else children.set(e.fromNodeId, [e]);
  }
  let node = fenToNodeId(START_FEN);
  let lastMove: [string, string] | undefined;
  const seen = new Set([node]);
  for (let ply = 0; ply < maxPlies; ply++) {
    const next = [...(children.get(node) ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
    if (next.length === 0) break;
    // Past the first move, a branch means the repertoire splits: stop at the shared position.
    if (next.length > 1 && ply > 0) break;
    const e = next[0];
    if (seen.has(e.toNodeId)) break;
    seen.add(e.toNodeId);
    node = e.toNodeId;
    lastMove = [e.uci.slice(0, 2), e.uci.slice(2, 4)];
  }
  return { fen: node, lastMove };
}
