/**
 * Small facts about a finished game for the games table: each side's score and the rating
 * change a platform recorded. Pure; no React.
 */

export type Side = 'white' | 'black';

/** Score of one side as written on a scoresheet: "1", "0" or "½"; null for an unknown result. */
export function sideScore(result: string, side: Side): '1' | '0' | '½' | null {
  if (result === '1/2-1/2') return '½';
  if (result === '1-0') return side === 'white' ? '1' : '0';
  if (result === '0-1') return side === 'white' ? '0' : '1';
  return null;
}

/**
 * Rating points a side won or lost, from the PGN's `WhiteRatingDiff` / `BlackRatingDiff` tags
 * (Lichess writes them; Chess.com does not). Null when the PGN does not say.
 */
export function ratingDiffOf(pgn: string, side: Side): number | null {
  const tag = side === 'white' ? 'WhiteRatingDiff' : 'BlackRatingDiff';
  const m = pgn.match(new RegExp(`\\[${tag}\\s+"([+-]?\\d+)"\\]`));
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

/** "+6", "−7" (true minus sign) or "±0". */
export function formatRatingDiff(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return '±0';
}
