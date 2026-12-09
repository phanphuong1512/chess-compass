import type { OpponentGameSummary, PlyEval } from '@/lib/chess/opponentScout';
import { lookupOpeningByFen } from '@/lib/chess/openings';
import { classifyGameStructure, type StructureHit } from './pawnStructure';
import type { Termination } from './pgnExtras';
import {
  INITIAL_CP,
  cpOf,
  divideGame,
  gameAccuracy,
  judgeMove,
  phaseOfPly,
  whiteWinPercentOf,
  type Division,
  type GamePhase,
  type Judgement,
  type WhiteEval,
} from '@/lib/chess/lichessModel';

export type Phase = GamePhase;
export type Severity = Judgement;
export type EndgameType = 'pawn' | 'rook' | 'minor' | 'rook-minor' | 'queen' | 'queen-other';

/** Plies counted as "the opening" for repeated-opening-move statistics (repertoire depth, not the game phase). */
export const OPENING_PLIES = 24;

export interface MoveError {
  ply: number;
  moveNumber: number;
  phase: Phase;
  severity: Severity;
  /** Win-probability points lost by the scouted player (0-100 scale). */
  loss: number;
  winBefore: number;
  beforeFen4: string;
  san: string;
  /** Seconds left after the move, when clocks are known. */
  clockAfter: number | null;
}

export interface ClockFacts {
  initial: number;
  increment: number;
  /** Ply of the first own move that left less than the time-trouble threshold. */
  timeTroublePly: number | null;
  /** Share of the initial time used over the first 10 own moves (0-1). */
  openingTimeShare: number | null;
  /** Average seconds per own move in each phase. */
  avgMoveSeconds: Record<Phase, number | null>;
  /** Clock (s) left at the end of the game for the scouted player. */
  finalClock: number | null;
  threshold: number;
}

export interface EvalFacts {
  movesEvaluated: number;
  movesByPhase: Record<Phase, number>;
  errors: MoveError[];
  /** Highest / lowest win probability (0-100) of the scouted player during the game. */
  maxWin: number;
  minWin: number;
  /** Win probability at the last evaluated ply. */
  finalWin: number | null;
  /** Own moves played while winning (>= 70), level, losing (<= 30). */
  movesByState: { winning: number; level: number; losing: number };
  errorsByState: { winning: number; level: number; losing: number };
}

export interface GameFacts {
  game: OpponentGameSummary;
  side: 'w' | 'b';
  score: number;
  plies: number;
  fullMoves: number;
  termination: Termination;
  opening: string;
  family: string;
  eco: string | null;
  structure: StructureHit;
  structureRole: 'with' | 'against' | 'neutral';
  /** Game phases on the Lichess model; the move at ply i is in the phase of the position before it. */
  division: Division;
  /** First ply of the endgame (Lichess divider), or null. */
  endgameStartPly: number | null;
  endgame: { type: EndgameType; balance: number } | null;
  /** Accuracy of the scouted player: the platform's, else computed from evaluations with the Lichess formula. */
  accuracy: number | null;
  clock: ClockFacts | null;
  evals: EvalFacts | null;
  /** Number of plies still inside the ECO book. */
  bookDepth: number;
  /** Who played the first move out of book: the scouted player or their opponent. */
  leftBookBy: 'scouted' | 'other' | null;
  startedAt: number | null;
  sans: string[];
}

const PIECE_VALUE: Record<string, number> = { n: 3, b: 3, r: 5, q: 9 };

export function readMaterial(fen: string): {
  nonPawn: { w: number; b: number };
  total: { w: number; b: number };
  pieces: { w: string; b: string };
} {
  const board = fen.split(' ')[0] ?? '';
  const nonPawn = { w: 0, b: 0 };
  const total = { w: 0, b: 0 };
  const pieces = { w: '', b: '' };
  for (const ch of board) {
    const lower = ch.toLowerCase();
    if (!'pnbrq'.includes(lower)) continue;
    const color = ch === lower ? 'b' : 'w';
    if (lower === 'p') {
      total[color] += 1;
      continue;
    }
    nonPawn[color] += PIECE_VALUE[lower];
    total[color] += PIECE_VALUE[lower];
    pieces[color] += lower;
  }
  return { nonPawn, total, pieces };
}

export function classifyEndgame(fen: string): EndgameType {
  const { pieces } = readMaterial(fen);
  const all = pieces.w + pieces.b;
  if (all.length === 0) return 'pawn';
  const hasQ = all.includes('q');
  const hasR = all.includes('r');
  const hasMinor = /[nb]/.test(all);
  if (hasQ) return hasR || hasMinor ? 'queen-other' : 'queen';
  if (hasR) return hasMinor ? 'rook-minor' : 'rook';
  return 'minor';
}

/** Lichess win-probability model; returns White's chance in percent (a mate counts as ±1000 cp). */
export function whiteWinPercent(e: PlyEval): number {
  return whiteWinPercentOf(e);
}

/** Severity from a drop in win percentage, on the Lichess scale: 5 / 10 / 15 points. */
export function severityOf(loss: number): Severity | null {
  if (loss >= 15) return 'blunder';
  if (loss >= 10) return 'mistake';
  if (loss >= 5) return 'inaccuracy';
  return null;
}

/** The evaluation before the first move when the source has none (Lichess uses +0.15). */
export const START_EVAL: PlyEval = { cp: INITIAL_CP, mate: null };

/**
 * Judgement of the move at `ply`: the platform's own (Lichess analysis) when given,
 * else Lichess's rules on the evaluations around the move. A move the engine names as best is never an error.
 */
/**
 * Evaluation after ply `ply`. A mate in 0 means the side to move is mated, so after a move by White
 * (even ply) it is White's win; it is returned as a mate in 1 for the winner so its sign is unambiguous.
 */
export function evalAfter(evals: Array<PlyEval | null>, ply: number): PlyEval | null {
  const e = evals[ply] ?? null;
  if (!e || e.mate !== 0) return e;
  return { ...e, cp: null, mate: ply % 2 === 0 ? 1 : -1 };
}

export function judgePly(
  evals: Array<PlyEval | null>,
  ply: number,
  mover: 'w' | 'b',
  playedUci?: string
): { severity: Severity | null; before: PlyEval; after: PlyEval } | null {
  const after = evalAfter(evals, ply);
  const before: PlyEval | null = ply === 0 ? START_EVAL : evalAfter(evals, ply - 1);
  if (!before || !after) return null;
  // `null` means the platform analysed the move and found no error.
  if (after.judgment !== undefined) return { severity: after.judgment, before, after };
  if (playedUci && typeof after.best === 'string' && after.best === playedUci) return { severity: null, before, after };
  return { severity: judgeMove(before as WhiteEval, after as WhiteEval, mover), before, after };
}

/** Board before each ply plus the final board (length plies + 1). */
export function boardsOf(game: OpponentGameSummary): string[] {
  if (game.moves.length === 0) return [];
  return [game.moves[0].beforeFen, ...game.moves.map((m) => m.afterFen)];
}

/** Lichess-formula accuracy of `side` from per-ply evaluations; null when under 80 % of its moves are evaluated. */
export function accuracyFromEvals(evals: Array<PlyEval | null>, plies: number, side: 'w' | 'b'): number | null {
  const cps: Array<number | null> = [INITIAL_CP, ...Array.from({ length: plies }, (_, i) => cpOf(evalAfter(evals, i)))];
  const own = Array.from({ length: plies }, (_, i) => i).filter((i) => (side === 'w' ? i % 2 === 0 : i % 2 === 1));
  if (own.length === 0) return null;
  const known = own.filter((i) => cps[i] !== null && cps[i + 1] !== null).length;
  if (known / own.length < 0.8) return null;
  const acc = gameAccuracy(cps)[side];
  return acc === null ? null : Math.round(acc * 10) / 10;
}

function openingFamily(name: string): string {
  return name.split(':')[0].trim() || name;
}

export function buildGameFacts(game: OpponentGameSummary): GameFacts {
  const side = game.side;
  const plies = game.moves.length;
  const score = game.result === 'win' ? 1 : game.result === 'draw' ? 0.5 : 0;

  // Deepest ECO name within the first 30 plies.
  let eco: string | null = null;
  let deepestName: string | null = null;
  let bookDepth = 0;
  for (let i = 0; i < Math.min(30, plies); i++) {
    const hit = lookupOpeningByFen(game.moves[i].afterFen);
    if (hit) {
      deepestName = hit.name;
      eco = hit.eco;
      bookDepth = i + 1;
    }
  }
  const opening = deepestName ?? game.opening ?? 'Unknown opening';
  let leftBookBy: GameFacts['leftBookBy'] = null;
  if (bookDepth < plies) {
    const mover = bookDepth % 2 === 0 ? 'w' : 'b';
    leftBookBy = mover === side ? 'scouted' : 'other';
  }

  // Phases (Lichess divider). The endgame starts at the board `division.end`, i.e. before that ply.
  const division = divideGame(boardsOf(game));
  const endgameStartPly = division.end !== null && division.end < plies ? division.end : null;
  const phaseOf = (ply: number): Phase => phaseOfPly(division, ply);

  let endgame: GameFacts['endgame'] = null;
  if (endgameStartPly !== null && endgameStartPly > 0) {
    const fen = game.moves[endgameStartPly].beforeFen;
    const m = readMaterial(fen);
    const other = side === 'w' ? 'b' : 'w';
    endgame = { type: classifyEndgame(fen), balance: m.total[side] - m.total[other] };
  }

  const structure = classifyGameStructure(game.moves.map((m) => m.afterFen));
  const structureRole: GameFacts['structureRole'] =
    structure.owner === null ? 'neutral' : structure.owner === side ? 'with' : 'against';

  const ownPly = (i: number) => (side === 'w' ? i % 2 === 0 : i % 2 === 1);

  // Clocks.
  let clock: ClockFacts | null = null;
  if (game.clocks && game.clocks.length === plies && game.clockInitial && game.clockInitial > 0) {
    const initial = game.clockInitial;
    const increment = game.clockIncrement ?? 0;
    const threshold = Math.max(5, initial * 0.1);
    // Neither platform runs the clock on a player's first move, so the first own move costs nothing and its
    // clock reading (which may or may not include an increment) becomes the baseline.
    let prev = initial;
    let firstClock = initial;
    let own = 0;
    let timeTroublePly: number | null = null;
    let openingTimeShare: number | null = null;
    const sums: Record<Phase, { s: number; n: number }> = {
      opening: { s: 0, n: 0 },
      middlegame: { s: 0, n: 0 },
      endgame: { s: 0, n: 0 },
    };
    let finalClock: number | null = null;
    for (let i = 0; i < plies; i++) {
      if (!ownPly(i)) continue;
      const left = game.clocks[i];
      own++;
      if (own === 1) firstClock = left;
      const spent = own === 1 ? 0 : Math.max(0, prev + increment - left);
      prev = left;
      finalClock = left;
      const ph = phaseOf(i);
      if (own > 1) {
        sums[ph].s += spent;
        sums[ph].n++;
      }
      if (timeTroublePly === null && left < threshold) timeTroublePly = i;
      if (own === 10) openingTimeShare = Math.max(0, Math.min(1, (firstClock + 9 * increment - left) / initial));
    }
    const avg = (p: Phase) => (sums[p].n > 0 ? sums[p].s / sums[p].n : null);
    clock = {
      initial,
      increment,
      threshold,
      timeTroublePly,
      openingTimeShare,
      avgMoveSeconds: { opening: avg('opening'), middlegame: avg('middlegame'), endgame: avg('endgame') },
      finalClock,
    };
  }

  // Evaluations.
  let evals: EvalFacts | null = null;
  const list = game.evals;
  if (list && list.some((e) => e !== null)) {
    const toMine = (e: PlyEval) => (side === 'w' ? whiteWinPercent(e) : 100 - whiteWinPercent(e));
    const errors: MoveError[] = [];
    const movesByPhase: Record<Phase, number> = { opening: 0, middlegame: 0, endgame: 0 };
    const movesByState = { winning: 0, level: 0, losing: 0 };
    const errorsByState = { winning: 0, level: 0, losing: 0 };
    let movesEvaluated = 0;
    let maxWin = -1;
    let minWin = 101;
    let finalWin: number | null = null;
    for (let i = 0; i < plies; i++) {
      const after = evalAfter(list, i);
      if (after) {
        const w = toMine(after);
        maxWin = Math.max(maxWin, w);
        minWin = Math.min(minWin, w);
        finalWin = w;
      }
      if (!ownPly(i)) continue;
      const judged = judgePly(list, i, side, game.moves[i].uci);
      if (!judged) continue;
      const winBefore = toMine(judged.before);
      const loss = Math.max(0, winBefore - toMine(judged.after));
      const ph = phaseOf(i);
      const state: keyof typeof movesByState = winBefore >= 70 ? 'winning' : winBefore <= 30 ? 'losing' : 'level';
      movesEvaluated++;
      movesByPhase[ph]++;
      movesByState[state]++;
      const sev = judged.severity;
      if (sev) {
        if (sev !== 'inaccuracy') errorsByState[state]++;
        errors.push({
          ply: i,
          moveNumber: Math.floor(i / 2) + 1,
          phase: ph,
          severity: sev,
          loss,
          winBefore,
          beforeFen4: game.moves[i].beforeFen4,
          san: game.moves[i].san,
          clockAfter: game.clocks && game.clocks.length === plies ? game.clocks[i] : null,
        });
      }
    }
    if (movesEvaluated > 0) {
      evals = {
        movesEvaluated,
        movesByPhase,
        errors,
        maxWin,
        minWin,
        finalWin,
        movesByState,
        errorsByState,
      };
    }
  }

  return {
    game,
    side,
    score,
    plies,
    fullMoves: Math.ceil(plies / 2),
    termination: game.termination ?? 'other',
    opening,
    family: openingFamily(opening),
    eco,
    structure,
    structureRole,
    division,
    endgameStartPly,
    endgame,
    accuracy:
      typeof game.accuracy === 'number'
        ? game.accuracy
        : list && list.some((e) => e !== null)
          ? accuracyFromEvals(list, plies, side)
          : null,
    clock,
    evals,
    bookDepth,
    leftBookBy,
    startedAt: game.startedAt ?? (Number.isFinite(Date.parse(game.playedAt)) ? Date.parse(game.playedAt) : null),
    sans: game.moves.map((m) => m.san),
  };
}
