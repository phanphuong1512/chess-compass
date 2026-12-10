export interface FormattedChessScore {
  points: number;
  pointsText: string;
  total: number;
  scorePct: number;
  winPct: number;
}

/**
 * Formats chess points cleanly ("10" for whole points, "10.5" for half points).
 */
export function formatPoints(points: number): string {
  const rounded = Math.round(points * 2) / 2;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Summarizes wins/draws/losses into concrete chess points and score percentage.
 */
export function formatChessScore(
  wins: number,
  draws: number,
  losses: number
): FormattedChessScore {
  const safeWins = Math.max(0, wins);
  const safeDraws = Math.max(0, draws);
  const safeLosses = Math.max(0, losses);
  const total = safeWins + safeDraws + safeLosses;
  const points = safeWins + safeDraws * 0.5;
  const scorePct = total > 0 ? Math.round((points / total) * 100) : 0;
  const winPct = total > 0 ? Math.round((safeWins / total) * 100) : 0;

  return {
    points,
    pointsText: formatPoints(points),
    total,
    scorePct,
    winPct,
  };
}
