import type { OpponentGameSummary, PlyEval } from '@/lib/chess/opponentScout';

export interface ScanPlan {
  gameIds: string[];
  fens: string[];
}

/** Picks recent games without evaluations and the positions (after each ply) to evaluate. */
export function planEngineScan(games: OpponentGameSummary[], maxGames = 10, maxPly = 50): ScanPlan {
  const targets = [...games]
    .filter((g) => !g.evals || !g.evals.some((e) => e !== null))
    .sort((a, b) => (b.startedAt ?? Date.parse(b.playedAt) ?? 0) - (a.startedAt ?? Date.parse(a.playedAt) ?? 0))
    .slice(0, maxGames);
  const fens = new Set<string>();
  for (const g of targets) {
    for (const step of g.moves.slice(0, maxPly)) fens.add(step.afterFen);
  }
  return { gameIds: targets.map((g) => g.id), fens: [...fens] };
}

/** Builds per-ply evaluations (White's view) for one game from a position → eval map. */
export function evalsFromPositions(
  game: OpponentGameSummary,
  lookup: (fen: string) => { scoreCp: number; mate?: number | null } | undefined,
  maxPly = 50
): Array<PlyEval | null> {
  return game.moves.map((step, i) => {
    if (i >= maxPly) return null;
    const hit = lookup(step.afterFen);
    if (!hit) return null;
    // A mate in 0 is a finished game: the side to move is mated, which the sign of the score tells.
    if (hit.mate === 0) return { cp: null, mate: hit.scoreCp >= 0 ? 1 : -1 };
    return { cp: hit.mate ? null : hit.scoreCp, mate: hit.mate ?? null };
  });
}
