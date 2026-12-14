import type { OpponentGameSummary, OpponentPlatform, PlyEval } from '@/lib/chess/opponentScout';
import { boardsOf, judgePly, whiteWinPercent, type Phase, type Severity } from '@/lib/chess/dossier/facts';
import { divideGame, phaseOfPly } from '@/lib/chess/lichessModel';
import { moverScoreCp, moverWinPercent } from '@/lib/chess/moveGrading';
import type { EngineTopLine } from '@/lib/chess/stockfish';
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

/** The account's own mistakes in one game. Moves by the other player are never returned. */
export function findPlayerMistakes(game: OpponentGameSummary, options: FindMistakesOptions = {}): PlayerMistake[] {
  const evals = options.evals ?? game.evals ?? null;
  if (!evals || evals.length === 0) return [];
  const min = SEVERITY_RANK[options.minSeverity ?? 'mistake'];
  const mine = (e: PlyEval) => (game.side === 'w' ? whiteWinPercent(e) : 100 - whiteWinPercent(e));
  const division = divideGame(boardsOf(game));
  const phaseAt = (ply: number): Phase => phaseOfPly(division, ply);
  const out: PlayerMistake[] = [];

  for (let i = 0; i < game.moves.length; i++) {
    const step = game.moves[i];
    const mover = step.beforeFen.split(' ')[1] === 'b' ? 'b' : 'w';
    if (mover !== game.side) continue;
    const judged = judgePly(evals, i, game.side, step.uci);
    if (!judged) continue;
    const { before, after, severity } = judged;
    const winBefore = mine(before);
    const winAfter = mine(after);
    const loss = Math.max(0, winBefore - winAfter);
    if (!severity || SEVERITY_RANK[severity] < min) continue;
    const best = typeof after.best === 'string' && after.best ? after.best : null;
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
      phase: phaseAt(i),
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

/**
 * Determine all acceptable moves for a mistake-retry puzzle from MultiPV engine lines.
 * Allows Best, Brilliant, Great (only good move), and Excellent moves (win-chance drop < 2%,
 * or mate within 1 move of the fastest mate); rejects normal Good moves (drop >= 2%) and worse.
 */
export function acceptedMistakeMovesFromLines(
  topLines: EngineTopLine[],
  turn: 'white' | 'black',
  fallbackBestUci?: string | null
): { acceptedUcis: string[]; bestUci: string | null; mayHaveMore: boolean } {
  const accepted = new Set<string>();
  const top1 = topLines[0];
  const bestUci = top1?.moveUci ?? fallbackBestUci ?? null;
  if (fallbackBestUci) accepted.add(fallbackBestUci);
  if (!top1) {
    return { acceptedUcis: [...accepted], bestUci, mayHaveMore: false };
  }

  let lastAccepted = false;
  for (const line of topLines) {
    if (!line.moveUci) continue;
    const ok =
      line === top1 ||
      isAfterEvalAcceptable(top1, line.cp ?? line.scoreCp, line.mate, turn);
    if (ok) {
      accepted.add(line.moveUci);
      lastAccepted = true;
    } else {
      lastAccepted = false;
    }
  }

  return {
    acceptedUcis: [...accepted],
    bestUci,
    mayHaveMore: topLines.length >= 3 && lastAccepted,
  };
}

/**
 * Check whether an arbitrary move's resulting position evaluation meets the
 * Excellent/Best/Great/Brilliant threshold (win-chance drop < 2% vs top1).
 */
export function isAfterEvalAcceptable(
  top1: EngineTopLine,
  afterCpWhite: number | null | undefined,
  afterMateWhite: number | null | undefined,
  turn: 'white' | 'black'
): boolean {
  const flip = (mate: number | null | undefined) => (mate == null ? null : turn === 'white' ? mate : -mate);
  const bestMate = flip(top1.mate);
  const playedMate = flip(afterMateWhite);

  if (playedMate === 0) return true; // Immediate checkmate
  if (bestMate !== null && bestMate > 0) {
    if (playedMate !== null && playedMate > 0) {
      return playedMate <= bestMate + 1;
    }
    const playedScore = moverScoreCp(afterCpWhite, afterMateWhite, turn);
    return playedScore >= 600;
  }
  if (playedMate !== null && playedMate < 0) {
    if (bestMate === null || bestMate >= 0) return false;
  }

  const bestWin = moverWinPercent(top1.cp ?? top1.scoreCp, top1.mate, turn);
  const playedWin = moverWinPercent(afterCpWhite, afterMateWhite, turn);
  return Math.max(0, bestWin - playedWin) < 2;
}
