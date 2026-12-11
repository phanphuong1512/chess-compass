/**
 * Repertoire lines, as counted for the free-plan limit: a line ends at a position with no
 * move after it in the same repertoire. Counted per (repertoire, position), so two move orders
 * reaching the same final position are one line.
 */
export interface EdgeKey {
  repertoireId: string;
  fromNodeId: string;
  toNodeId: string;
}

export function countLines(edges: Iterable<EdgeKey>): number {
  const ends = new Set<string>();
  const hasChild = new Set<string>();
  for (const e of edges) {
    ends.add(`${e.repertoireId}\u0000${e.toNodeId}`);
    hasChild.add(`${e.repertoireId}\u0000${e.fromNodeId}`);
  }
  let n = 0;
  for (const k of ends) if (!hasChild.has(k)) n++;
  return n;
}

/**
 * Whether adding `added` keeps the user within `limit`. Moves that do not raise the count
 * (extending a line, re-saving an existing move) are always allowed, even over the limit,
 * so nobody is locked out of editing what they already have.
 */
export function checkLineLimit(existing: EdgeKey[], added: EdgeKey[], limit: number): { ok: boolean; before: number; after: number } {
  const before = countLines(existing);
  const after = countLines([...existing, ...added]);
  return { ok: after <= limit || after <= before, before, after };
}
