import type { OpponentGameSummary, OpponentPlatform, PlyEval } from '@/lib/chess/opponentScout';
import { OPENING_PLIES, ENDGAME_MATERIAL, readMaterial, severityOf, whiteWinPercent, type Phase, type Severity } from '@/lib/chess/dossier/facts';
import { timeClassOf, type TimeClass } from '@/lib/chess/scoutFilters';

/**
 * Mistakes one account made in its own games: only the moves that account played,
 * judged by the drop in winning chances (the same scale the dossier uses).
 */
export interface PlayerMistake {
  id: string;
  gameId: string;
  platform: OpponentPlatform;
  url: string | null;
  /** Colour the account played in this game. */
  side: 'w' | 'b';
  opponent: string;
  playedAt: string;
  timeClass: TimeClass;
  opening: string | null;
  result: 'win' | 'draw' | 'loss';
  /** Index of the move in the game, 0-based. */
  ply: number;
  moveNumber: number;
  phase: Phase;
  fenBefore: string;
  playedSan: string;
  playedUci: string;
  severity: Severity;
  /** Winning chances (0–100, mover's view) before and after the move. */
  winBefore: number;
  winAfter: number;
  loss: number;
  /** Best move in UCI when the source already knows it; otherwise found by engine on demand. */
  bestUci: string | null;
}

const SEVERITY_RANK: Record<Severity, number> = { inaccuracy: 0, mistake: 1, blunder: 2 };

export interface FindMistakesOptions {
  /** Lowest severity kept; inaccuracies are left out by default. */
  minSeverity?: Severity;
  /** Evaluations to use instead of the game's own (e.g. from a local engine pass). */
  evals?: Array<PlyEval | null> | null;
}

function phaseAt(ply: number, fen: string): Phase {
  const m = readMaterial(fen);
  if (m.nonPawn.w + m.nonPawn.b <= ENDGAME_MATERIAL) return 'endgame';
  return ply < OPENING_PLIES ? 'opening' : 'middlegame';
}

/** The account's own mistakes in one game. Moves by the other player are never returned. */
export function findPlayerMistakes(game: OpponentGameSummary, options: FindMistakesOptions = {}): PlayerMistake[] {
  const evals = options.evals ?? game.evals ?? null;
  if (!evals || evals.length === 0) return [];
  const min = SEVERITY_RANK[options.minSeverity ?? 'mistake'];
  const mine = (e: PlyEval) => (game.side === 'w' ? whiteWinPercent(e) : 100 - whiteWinPercent(e));
  const out: PlayerMistake[] = [];

  for (let i = 0; i < game.moves.length; i++) {
    const step = game.moves[i];
    const mover = step.beforeFen.split(' ')[1] === 'b' ? 'b' : 'w';
    if (mover !== game.side) continue;
    const after = evals[i] ?? null;
    const before: PlyEval | null = i === 0 ? { cp: 20, mate: null } : evals[i - 1] ?? null;
    if (!before || !after) continue;
    const winBefore = mine(before);
    const winAfter = mine(after);
    const loss = Math.max(0, winBefore - winAfter);
    const severity = severityOf(loss);
    if (!severity || SEVERITY_RANK[severity] < min) continue;
    const best = typeof after.best === 'string' && after.best ? after.best : null;
    if (best && best === step.uci) continue;
    out.push({
      id: `${game.platform}:${game.id}:${i}`,
      gameId: game.id,
      platform: game.platform,
      url: game.url,
      side: game.side,
      opponent: game.otherPlayer,
      playedAt: game.playedAt,
      timeClass: timeClassOf(game.timeControl),
      opening: game.opening,
      result: game.result,
      ply: i,
      moveNumber: Math.floor(i / 2) + 1,
      phase: phaseAt(i, step.beforeFen),
      fenBefore: step.beforeFen,
      playedSan: step.san,
      playedUci: step.uci,
      severity,
      winBefore: Math.round(winBefore),
      winAfter: Math.round(winAfter),
      loss: Math.round(loss),
      bestUci: best,
    });
  }
  return out;
}

export interface MistakeSummary {
  gamesWithEvals: number;
  gamesWithoutEvals: number;
  total: number;
  bySeverity: Record<Severity, number>;
  byPhase: Record<Phase, number>;
  /** Phase holding most of the serious mistakes, when one clearly does (≥ 45%). */
  worstPhase: Phase | null;
}

export function hasEvals(game: OpponentGameSummary): boolean {
  return Array.isArray(game.evals) && game.evals.some((e) => e !== null);
}

/** Mistakes across games, newest game first, in move order within a game. */
export function collectMistakes(
  games: OpponentGameSummary[],
  options: { minSeverity?: Severity; evalOverrides?: Map<string, Array<PlyEval | null>> } = {}
): { mistakes: PlayerMistake[]; summary: MistakeSummary } {
  const sorted = [...games].sort((a, b) => {
    const ta = a.startedAt ?? Date.parse(a.playedAt);
    const tb = b.startedAt ?? Date.parse(b.playedAt);
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });
  const mistakes: PlayerMistake[] = [];
  let withEvals = 0;
  for (const g of sorted) {
    const override = options.evalOverrides?.get(g.id);
    if (!override && !hasEvals(g)) continue;
    withEvals++;
    mistakes.push(...findPlayerMistakes(g, { minSeverity: options.minSeverity, evals: override }));
  }
  const bySeverity: Record<Severity, number> = { inaccuracy: 0, mistake: 0, blunder: 0 };
  const byPhase: Record<Phase, number> = { opening: 0, middlegame: 0, endgame: 0 };
  for (const m of mistakes) {
    bySeverity[m.severity]++;
    byPhase[m.phase]++;
  }
  const top = (Object.keys(byPhase) as Phase[]).sort((a, b) => byPhase[b] - byPhase[a])[0];
  const worstPhase = mistakes.length >= 5 && byPhase[top] / mistakes.length >= 0.45 ? top : null;
  return {
    mistakes,
    summary: {
      gamesWithEvals: withEvals,
      gamesWithoutEvals: games.length - withEvals,
      total: mistakes.length,
      bySeverity,
      byPhase,
      worstPhase,
    },
  };
}
