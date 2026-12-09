/** Figures for one library course, computed by scripts/library/build.ts. */
export interface LibraryCatalogEntry {
  id: string;
  title: string;
  color: 'white' | 'black';
  /** The defining moves, numbered, e.g. "1. e4 c5". */
  moves: string;
  /** The defining moves as SAN, both sides. */
  firstMoves: string[];
  description: string;
  summary: string;
  /** Leaf lines; equals the lines a user gets when copying the course. */
  lines: number;
  /** Distinct positions where the repertoire side has a move to learn. */
  positions: number;
  /** Deepest full-move number of any line. */
  maxDepth: number;
  /** Percent of master games from the root that stay inside the course until its lines end. */
  coverage: number;
  /** Master games in the Lichess Masters database at the course root. */
  masterGames: number;
  /** Hand-written idea comments in the course. */
  ideas: number;
  chapters: Array<{ name: string; lines: number }>;
  /**
   * Positions (FEN without move counters) where the course teaches more than one move of ours:
   * one system per chapter, e.g. Najdorf and Dragon inside the Sicilian.
   */
  systems?: string[];
}
