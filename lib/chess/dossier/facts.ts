import type { OpponentGameSummary, PlyEval } from '@/lib/chess/opponentScout';
import { lookupOpeningByFen } from '@/lib/chess/openings';
import { classifyGameStructure, type StructureHit } from './pawnStructure';
import type { Termination } from './pgnExtras';

export type Phase = 'opening' | 'middlegame' | 'endgame';
export type Severity = 'inaccuracy' | 'mistake' | 'blunder';
export type EndgameType = 'pawn' | 'rook' | 'minor' | 'rook-minor' | 'queen' | 'queen-other';

export const OPENING_PLIES = 24;
/** Combined non-pawn material (N/B 3, R 5, Q 9) of both sides at or below which the game is an endgame. */
export const ENDGAME_MATERIAL = 26;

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
  endgameStartPly: number | null;
  endgame: { type: EndgameType; balance: number } | null;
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

/** Lichess win-probability model; returns White's chance in percent. */
export function whiteWinPercent(e: PlyEval): number {
  if (e.mate !== null && e.mate !== undefined) return e.mate > 0 ? 100 : e.mate < 0 ? 0 : 50;
  const cp = Math.max(-1000, Math.min(1000, e.cp ?? 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

export function severityOf(loss: number): Severity | null {
  if (loss >= 30) return 'blunder';
  if (loss >= 15) return 'mistake';
  if (loss >= 10) return 'inaccuracy';
  return null;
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

  // Phases.
  let endgameStartPly: number | null = null;
  for (let i = 0; i < plies; i++) {
    const m = readMaterial(game.moves[i].afterFen);
    if (m.nonPawn.w + m.nonPawn.b <= ENDGAME_MATERIAL) {
      endgameStartPly = i;
      break;
    }
  }
  const phaseOf = (ply: number): Phase =>
    endgameStartPly !== null && ply > endgameStartPly ? 'endgame' : ply < OPENING_PLIES ? 'opening' : 'middlegame';

  let endgame: GameFacts['endgame'] = null;
  if (endgameStartPly !== null && endgameStartPly < plies - 1) {
    const fen = game.moves[endgameStartPly].afterFen;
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
    let prev = initial;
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
      const spent = Math.max(0, prev + (own > 1 ? increment : 0) - left);
      prev = left;
      finalClock = left;
      const ph = phaseOf(i);
      sums[ph].s += spent;
      sums[ph].n++;
      if (timeTroublePly === null && left < threshold) timeTroublePly = i;
      if (own === 10) openingTimeShare = Math.max(0, Math.min(1, (initial + 9 * increment - left) / initial));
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
      const after = list[i] ?? null;
      if (after) {
        const w = toMine(after);
        maxWin = Math.max(maxWin, w);
        minWin = Math.min(minWin, w);
        finalWin = w;
      }
      if (!ownPly(i)) continue;
      const before: PlyEval | null = i === 0 ? { cp: 20, mate: null } : list[i - 1] ?? null;
      if (!before || !after) continue;
      const winBefore = toMine(before);
      const loss = Math.max(0, winBefore - toMine(after));
      const ph = phaseOf(i);
      const state: keyof typeof movesByState = winBefore >= 70 ? 'winning' : winBefore <= 30 ? 'losing' : 'level';
      movesEvaluated++;
      movesByPhase[ph]++;
      movesByState[state]++;
      const sev = severityOf(loss);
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
    endgameStartPly,
    endgame,
    clock,
    evals,
    bookDepth,
    leftBookBy,
    startedAt: game.startedAt ?? (Number.isFinite(Date.parse(game.playedAt)) ? Date.parse(game.playedAt) : null),
    sans: game.moves.map((m) => m.san),
  };
}
