import { Chess, type Square } from 'chess.js';
import type { EngineTopLine } from './stockfish';
import type { MoveClassification } from './gameReview';

/*
 * How a reviewed move is graded.
 *
 * Win chances and accuracy follow Lichess's published model (lila: WinPercent and
 * AccuracyPercent): a logistic curve on centipawns, an exponential per-move accuracy, and a game
 * accuracy that averages a volatility-weighted mean with a harmonic mean. The labels (best,
 * excellent, ..., blunder, plus brilliant, great and miss) are the usual review vocabulary; the
 * rules below that assign them are Chess Compass's own.
 */

/* ── Win chances ─────────────────────────────────────────────────────────────────────────── */

/** Lichess's slope for converting centipawns to winning chances. */
const WIN_SLOPE = 0.00368208;

/** Winning chances on a -1..1 scale for a centipawn score, from the side that score favours. */
export function cpToWinChances(cp: number): number {
  return 2 / (1 + Math.exp(-WIN_SLOPE * cp)) - 1;
}

/** A forced mate counts as a large but finite score, shorter mates higher. */
export function mateToWinChances(movesToMate: number): number {
  const asCp = (21 - Math.min(10, Math.abs(movesToMate))) * 100;
  return cpToWinChances(movesToMate < 0 ? -asCp : asCp);
}

/** Win chance in percent (0..100) for a centipawn score; ±20000 and beyond are decided games. */
export function cpToWinPercent(cp: number): number {
  if (cp >= 20000) return 100;
  if (cp <= -20000) return 0;
  return 50 + 50 * cpToWinChances(Math.min(2500, Math.max(-2500, cp)));
}

/** Winning chances (-1..1) for White from an engine score that is either centipawns or mate. */
export function whiteWinChances(cp: number | null | undefined, mate: number | null | undefined): number {
  if (mate != null) return mate === 0 ? 0 : mateToWinChances(mate);
  return cpToWinChances(Math.min(4000, Math.max(-4000, cp ?? 0)));
}

/** Win chance in percent for the side that moved. */
export function moverWinPercent(
  cp: number | null | undefined,
  mate: number | null | undefined,
  mover: 'white' | 'black'
): number {
  const chances = whiteWinChances(cp, mate);
  return 50 + 50 * (mover === 'white' ? chances : -chances);
}

/** Per-move accuracy (0..100) from the drop in the mover's win percent. */
export function accuracyFromWinDrop(drop: number): number {
  const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * Math.max(0, drop)) - 3.166924740191411 + 1;
  return Math.min(100, Math.max(0, raw));
}

/**
 * Game accuracy per side. Each move's accuracy is weighted by how much the evaluation swung
 * around it (the standard deviation of White's win percent over a short window), then the
 * weighted mean is averaged with the harmonic mean so one collapse is not hidden by many easy moves.
 */
export function gameAccuracy(
  whiteWinAfterEachPly: number[],
  whiteMoveAccuracy: number[],
  blackMoveAccuracy: number[]
): { white: number; black: number } {
  const plies = whiteWinAfterEachPly.length;
  if (plies === 0) return { white: 80, black: 80 };

  const series = [50 + 50 * cpToWinChances(15), ...whiteWinAfterEachPly];
  const width = Math.min(8, Math.max(2, Math.floor(plies / 10)));
  // The first moves reuse the opening window, so every ply has a weight.
  const lead = Math.min(width, series.length) - 2;
  const windows: number[][] = Array.from({ length: Math.max(0, lead) }, () => series.slice(0, width));
  for (let start = 0; start + width <= series.length; start++) windows.push(series.slice(start, start + width));

  const swing = (values: number[]) => {
    const n = Math.max(1, values.length);
    const mean = values.reduce((a, v) => a + v, 0) / n;
    const sd = Math.sqrt(values.reduce((a, v) => a + (v - mean) ** 2, 0) / n);
    return Math.min(12, Math.max(0.5, sd));
  };
  const weights = windows.map(swing);
  const weightOf = (ply: number) => weights[ply] ?? 1;

  const side = (accuracies: number[], firstPly: number) => {
    if (accuracies.length === 0) return 80;
    let weighted = 0;
    let totalWeight = 0;
    let inverse = 0;
    accuracies.forEach((acc, i) => {
      const w = weightOf(firstPly + 2 * i);
      weighted += acc * w;
      totalWeight += w;
      inverse += 1 / Math.max(1, acc);
    });
    const mean = weighted / (totalWeight || 1);
    const harmonic = accuracies.length / inverse;
    return Math.min(100, Math.max(5, Math.round(((mean + harmonic) / 2) * 10) / 10));
  };

  return { white: side(whiteMoveAccuracy, 0), black: side(blackMoveAccuracy, 1) };
}

/* ── Labels ─────────────────────────────────────────────────────────────────────────────── */

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Score for the mover on one scale: centipawns, or ±(30000 - 100 per move) for a mate. */
export function moverScoreCp(cp: number | null | undefined, mate: number | null | undefined, mover: 'white' | 'black'): number {
  const sign = mover === 'white' ? 1 : -1;
  if (mate != null) {
    const m = sign * mate;
    return (m >= 0 ? 1 : -1) * (30000 - Math.min(20, Math.abs(m)) * 100);
  }
  return sign * (cp ?? 0);
}

/**
 * Is the mover's piece on `square` up for grabs after the move? It must be a piece (not a pawn or
 * the king) that the opponent can legally take and that is worth more than what the move itself
 * captured; then it counts as loose when a cheaper piece can take it, when nothing defends it, or
 * when attackers outnumber defenders and the cheapest attacker is worth no more than it.
 */
function isLoose(after: Chess, square: Square, mover: 'w' | 'b', capturedOnMove?: string): boolean {
  const piece = after.get(square);
  if (!piece || piece.color !== mover || piece.type === 'k' || piece.type === 'p') return false;
  const worth = VALUE[piece.type] ?? 0;
  if ((capturedOnMove ? VALUE[capturedOnMove] ?? 0 : 0) >= worth) return false;

  const takers = after.moves({ verbose: true }).filter((m) => m.to === square);
  if (takers.length === 0) return false;
  const enemy: 'w' | 'b' = mover === 'w' ? 'b' : 'w';
  const attackers = after.attackers(square, enemy).map((sq) => VALUE[after.get(sq)?.type ?? ''] ?? 0);
  if (attackers.length === 0) return false;

  if (Math.min(...takers.map((m) => VALUE[m.piece] ?? 9)) < worth) return true;
  const defenders = after.attackers(square, mover).filter((sq) => after.get(sq));
  if (defenders.length === 0) return true;
  return attackers.length > defenders.length && Math.min(...attackers) <= worth;
}

function looseAfter(fenAfter: string, square: Square, mover: 'w' | 'b', capturedOnMove?: string): boolean {
  try {
    return isLoose(new Chess(fenAfter), square, mover, capturedOnMove);
  } catch {
    return false;
  }
}

/**
 * A real sacrifice: at least one offered piece can be taken without the taker getting mated at
 * once, and after the capture the mover has no plain recapture of equal value elsewhere (which
 * would make it a trade, not a sacrifice).
 */
function sacrificeHolds(fenAfter: string, offered: Square[]): boolean {
  try {
    const after = new Chess(fenAfter);
    const replies = after.moves({ verbose: true });
    for (const square of offered) {
      const capture = replies.find((m) => m.to === square);
      if (!capture) continue;
      const worth = VALUE[after.get(square)?.type ?? 'p'] ?? 0;
      const line = new Chess(fenAfter);
      line.move(capture);
      if (line.isCheckmate()) return false;
      const tradesBack = line
        .moves({ verbose: true })
        .some((m) => m.captured && (VALUE[m.captured] ?? 0) >= worth && m.to !== square);
      if (!tradesBack) return true;
    }
  } catch {
    return false;
  }
  return false;
}

export interface GradeInput {
  move: { san: string; from: string; to: string; piece: string; captured?: string; promotion?: string };
  turn: 'white' | 'black';
  fenBefore: string;
  fenAfter: string;
  top1?: EngineTopLine;
  top2?: EngineTopLine;
  evalAfterCp: number;
  evalAfterMate: number | null;
  winProbBefore: number;
  winProbAfter: number;
  isBookMove: boolean;
  legalMovesCount: number;
  isCheckmateAfter?: boolean;
  prevClassification: MoveClassification | null;
  prevMoverEvalCpBefore: number | null;
}

/** Bands of win-percent drop: below 2 excellent, 5 good, 10 inaccuracy, 20 mistake. */
function byDrop(drop: number): MoveClassification {
  if (drop < 2) return 'excellent';
  if (drop < 5) return 'good';
  if (drop < 10) return 'inaccuracy';
  if (drop < 20) return 'mistake';
  return 'blunder';
}

/** Bands of the score kept after missing a forced mate. */
function byScoreAfterMissedMate(score: number): MoveClassification {
  if (score >= 600) return 'excellent';
  if (score >= 150) return 'good';
  if (score >= -50) return 'inaccuracy';
  if (score >= -250) return 'mistake';
  return 'blunder';
}

/** The label for one move of a reviewed game. */
export function gradeMove(input: GradeInput): MoveClassification {
  const { move, turn, top1, top2 } = input;
  const drop = Math.max(0, input.winProbBefore - input.winProbAfter);

  if (input.legalMovesCount <= 1) return 'forced';
  if (input.isCheckmateAfter) return 'best';
  if (input.isBookMove && drop <= 2.5) return 'book';

  const flip = (mate: number | null | undefined) => (mate == null ? null : turn === 'white' ? mate : -mate);
  const bestMate = flip(top1?.mate);
  const playedMate = flip(input.evalAfterMate);
  const best = top1 ? moverScoreCp(top1.cp, top1.mate, turn) : moverScoreCp(input.evalAfterCp, input.evalAfterMate, turn);
  const second = top2 ? moverScoreCp(top2.cp, top2.mate, turn) : null;
  const played = moverScoreCp(input.evalAfterCp, input.evalAfterMate, turn);
  const playedEngineMove = !!top1 && top1.moveUci === `${move.from}${move.to}${move.promotion || ''}`;

  let label: MoveClassification;
  if (playedEngineMove || playedMate === 0) {
    label = 'best';
  } else if (bestMate !== null && bestMate > 0) {
    if (playedMate !== null) label = playedMate < 0 ? 'blunder' : playedMate <= bestMate + 1 ? 'excellent' : 'good';
    else label = byScoreAfterMissedMate(played);
  } else if (playedMate !== null && playedMate < 0) {
    if (bestMate !== null && bestMate < 0) label = drop < 2 ? 'excellent' : drop < 5 ? 'good' : 'inaccuracy';
    else label = best <= -400 ? 'mistake' : 'blunder';
  } else {
    label = byDrop(drop);
  }

  // A "blunder" that still leaves a winning position is only good; one in an already lost
  // position (no mates involved) is only a mistake.
  if (label === 'blunder') {
    if (played >= 600) label = 'good';
    else if (bestMate === null && playedMate === null && best <= -600) label = 'mistake';
  }

  // Miss: the opponent just erred and handed over at least 1.5 pawns, and this move threw it away.
  const chanceGiven =
    (input.prevClassification === 'blunder' || input.prevClassification === 'mistake') &&
    input.prevMoverEvalCpBefore !== null &&
    best - input.prevMoverEvalCpBefore >= 150;
  if (chanceGiven && drop >= 10 && (label === 'inaccuracy' || label === 'mistake' || label === 'blunder') && played < 180) {
    return 'miss';
  }

  const mover: 'w' | 'b' = turn === 'white' ? 'w' : 'b';
  let inCheckBefore = false;
  try {
    inCheckBefore = new Chess(input.fenBefore).inCheck();
  } catch {}

  // Brilliant: the engine's move leaves material en prise on purpose, the alternatives were not
  // already winning outright, and the offer survives the obvious capture.
  const alternativesCrush = second !== null && second >= 700;
  const twoMates = top1?.mate != null && top2?.mate != null;
  if (label === 'best' && played >= 0 && !alternativesCrush && !twoMates && !move.promotion && !inCheckBefore && top1 && top2) {
    try {
      const after = new Chess(input.fenAfter);
      const offered: Square[] = [];
      for (const row of after.board()) {
        for (const cell of row) {
          if (cell && cell.color === mover && cell.type !== 'k' && cell.type !== 'p' && isLoose(after, cell.square, mover, move.captured)) {
            offered.push(cell.square);
          }
        }
      }
      if (offered.length > 0 && sacrificeHolds(input.fenAfter, offered)) return 'brilliant';
    } catch {}
  }

  // Great: the only good move (the next best is at least 1.5 pawns worse and not itself good),
  // or the right punishment of a blunder; never when the moved piece is simply left hanging.
  if ((label === 'best' || drop <= 0.8) && top1 && top2) {
    const onlyMove = second !== null && best - second >= 150 && best >= -50 && second <= 120;
    const punishes = input.prevClassification === 'blunder' && played >= 150 && (second ?? 0) < best - 100;
    if ((onlyMove || punishes) && !looseAfter(input.fenAfter, move.to as Square, mover, move.captured)) return 'great';
  }

  return label;
}
