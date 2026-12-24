import type { ChessColor, Repertoire, RepertoireEdge } from '@/types/chess';

export type LineMoveResult = 'correct' | 'alternative' | 'wrong';

/**
 * Grades a move played while training a line. `correct` is the line's move; `alternative` is
 * another move the user's repertoires of this colour (any of them, transpositions included since
 * nodes are positions) or a book list knows for this position; anything else is `wrong`.
 */
export function classifyLineMove(input: {
  played: { san: string; uci: string };
  expected: { san: string; uci: string };
  /** Moves (SAN) that leave this position in the user's repertoires. */
  edgeSans?: Iterable<string>;
  /** Extra known moves (SAN) for this position, e.g. a course book. */
  bookMoves?: Iterable<string>;
}): LineMoveResult {
  const { played, expected } = input;
  if (played.san === expected.san || played.uci === expected.uci) return 'correct';
  for (const list of [input.edgeSans, input.bookMoves]) {
    if (list) for (const san of list) if (san === played.san) return 'alternative';
  }
  return 'wrong';
}

/**
 * Edges by position, from repertoires of the trained colour only. In a repertoire of the other
 * colour these moves are the opponent's, often bad ones, so they are not alternatives.
 */
export function edgesForColor(
  edges: RepertoireEdge[],
  repertoires: Pick<Repertoire, 'id' | 'color'>[],
  color: ChessColor
): Map<string, RepertoireEdge[]> {
  const ids = new Set(repertoires.filter((r) => r.color === color).map((r) => r.id));
  const map = new Map<string, RepertoireEdge[]>();
  for (const e of edges) {
    if (!ids.has(e.repertoireId)) continue;
    const list = map.get(e.fromNodeId);
    if (list) list.push(e);
    else map.set(e.fromNodeId, [e]);
  }
  return map;
}
