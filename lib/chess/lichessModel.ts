/**
 * Lichess's own analysis model, ported so figures computed here match what players see on lichess.org:
 * win percentage, move judgements (inaccuracy / mistake / blunder), game accuracy and game phases.
 *
 * Sources (lichess-org, AGPL-3.0, formulas only):
 * - scalachess `eval.scala` (WinPercent), `Divider.scala` (phases)
 * - lila `modules/tree/Advice.scala` (judgements), `modules/analyse/AccuracyPercent.scala` (accuracy)
 */

export type Judgement = 'inaccuracy' | 'mistake' | 'blunder';
export type GamePhase = 'opening' | 'middlegame' | 'endgame';

/** One evaluation from White's point of view. `mate` > 0: White mates; < 0: Black mates. */
export interface WhiteEval {
  cp: number | null;
  mate: number | null;
}

/** Lichess caps centipawns at ±1000 and scores a forced mate as the cap. */
export const CP_CEILING = 1000;
/** Evaluation Lichess assumes for the starting position when it has none. */
export const INITIAL_CP = 15;

const MULTIPLIER = -0.00368208;

/** Winning chances in [-1, 1] for the side the centipawns favour. */
export function winningChances(cp: number): number {
  const c = Math.max(-CP_CEILING, Math.min(CP_CEILING, cp));
  return 2 / (1 + Math.exp(MULTIPLIER * c)) - 1;
}

export function winPercentFromCp(cp: number): number {
  return 50 + 50 * winningChances(cp);
}

/** Centipawns with a mate replaced by the ceiling (Lichess `forceAsCp`). Null when unknown. */
export function cpOf(e: WhiteEval | null | undefined): number | null {
  if (!e) return null;
  if (e.mate !== null && e.mate !== undefined) return e.mate > 0 ? CP_CEILING : -CP_CEILING;
  if (e.cp === null || e.cp === undefined || !Number.isFinite(e.cp)) return null;
  return Math.max(-CP_CEILING, Math.min(CP_CEILING, e.cp));
}

/** White's win percentage, 0–100. A mate counts as ±1000 cp, as on Lichess. */
export function whiteWinPercentOf(e: WhiteEval): number {
  return winPercentFromCp(cpOf(e) ?? 0);
}

// ── Judgements (lila Advice.scala) ───────────────────────────────────────────

/**
 * Judgement of one move, the way Lichess judges it.
 * `before` and `after` are evaluations around the move, White's view; `mover` played it.
 * Cp → cp: drop in winning chances of 0.1 / 0.2 / 0.3 (5 / 10 / 15 win% points).
 * Involving mates: allowing a forced mate, or losing one, is judged by the centipawns on the other side.
 */
export function judgeMove(before: WhiteEval, after: WhiteEval, mover: 'w' | 'b'): Judgement | null {
  const sign = mover === 'w' ? 1 : -1;
  const hasMate = (e: WhiteEval) => e.mate !== null && e.mate !== undefined;
  if (!hasMate(before) && !hasMate(after)) {
    if (before.cp === null || after.cp === null) return null;
    const delta = sign * (winningChances(before.cp) - winningChances(after.cp));
    if (delta >= 0.3) return 'blunder';
    if (delta >= 0.2) return 'mistake';
    if (delta >= 0.1) return 'inaccuracy';
    return null;
  }
  // Mover's point of view.
  const prevMate = hasMate(before) ? sign * (before.mate as number) : null;
  const nextMate = hasMate(after) ? sign * (after.mate as number) : null;
  const prevCp = prevMate === null ? sign * (before.cp ?? 0) : 0;
  const nextCp = nextMate === null ? sign * (after.cp ?? 0) : 0;
  let sequence: 'created' | 'lost' | null = null;
  if (prevMate === null && nextMate !== null && nextMate <= 0) sequence = 'created';
  else if (prevMate !== null && prevMate > 0 && (nextMate === null || nextMate <= 0)) sequence = 'lost';
  if (sequence === 'created') return prevCp < -999 ? 'inaccuracy' : prevCp < -700 ? 'mistake' : 'blunder';
  if (sequence === 'lost') return nextCp > 999 ? 'inaccuracy' : nextCp > 700 ? 'mistake' : 'blunder';
  return null;
}

// ── Accuracy (lila AccuracyPercent.scala) ────────────────────────────────────

/** Accuracy of one move from the mover's win percentage before and after it. */
export function moveAccuracy(winBefore: number, winAfter: number): number {
  if (winAfter >= winBefore) return 100;
  const diff = winBefore - winAfter;
  const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * diff) - 3.166924740191411 + 1;
  return Math.max(0, Math.min(100, raw));
}

function stdDev(values: number[]): number {
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, v) => a + (v - m) ** 2, 0) / values.length);
}

/**
 * Game accuracy per colour: the mean of a volatility-weighted mean and a harmonic mean of move accuracies.
 * `cps` are White-view centipawns for the start position and after every ply (length = plies + 1);
 * null entries are unknown and drop the moves around them. White moves first.
 * A colour with no judged move gets null.
 */
export function gameAccuracy(cps: Array<number | null>): { w: number | null; b: number | null } {
  if (cps.length < 2) return { w: null, b: null };
  const wins = cps.map((c) => (c === null ? null : winPercentFromCp(c)));
  const windowSize = Math.max(2, Math.min(8, Math.floor((cps.length - 1) / 10)));
  const windows: Array<Array<number | null>> = [];
  const head = wins.slice(0, windowSize);
  for (let i = 0; i < Math.min(windowSize, wins.length) - 2; i++) windows.push(head);
  for (let i = 0; i + windowSize <= wins.length; i++) windows.push(wins.slice(i, i + windowSize));
  const weights = windows.map((w) =>
    w.some((v) => v === null) ? null : Math.max(0.5, Math.min(12, stdDev(w as number[])))
  );

  const per: Record<'w' | 'b', Array<{ acc: number; weight: number }>> = { w: [], b: [] };
  for (let i = 0; i + 1 < wins.length; i++) {
    const prev = wins[i];
    const next = wins[i + 1];
    const weight = weights[i];
    if (prev === null || next === null || weight === null || weight === undefined) continue;
    const color: 'w' | 'b' = i % 2 === 0 ? 'w' : 'b';
    const acc = color === 'w' ? moveAccuracy(prev, next) : moveAccuracy(100 - prev, 100 - next);
    per[color].push({ acc, weight });
  }

  const combine = (list: Array<{ acc: number; weight: number }>): number | null => {
    if (list.length === 0) return null;
    const totalWeight = list.reduce((n, m) => n + m.weight, 0);
    if (totalWeight === 0) return null;
    const weighted = list.reduce((n, m) => n + m.acc * m.weight, 0) / totalWeight;
    const harmonic = list.length / list.reduce((n, m) => n + 1 / Math.max(1, m.acc), 0);
    return (weighted + harmonic) / 2;
  };
  return { w: combine(per.w), b: combine(per.b) };
}

// ── Phases (scalachess Divider.scala) ────────────────────────────────────────

export interface Division {
  /** Index of the first board in the middlegame, or null. */
  middle: number | null;
  /** Index of the first board in the endgame, or null. */
  end: number | null;
}

type Grid = Array<Array<'w' | 'b' | null>>; // [rank 0..7][file 0..7], rank 0 = rank 1

function gridOf(fen: string): Grid {
  const rows = (fen.split(' ')[0] ?? '').split('/');
  const grid: Grid = Array.from({ length: 8 }, () => Array<'w' | 'b' | null>(8).fill(null));
  for (let r = 0; r < 8 && r < rows.length; r++) {
    const rank = 7 - r;
    let file = 0;
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) file += Number(ch);
      else {
        if (file < 8) grid[rank][file] = ch === ch.toUpperCase() ? 'w' : 'b';
        file++;
      }
    }
  }
  return grid;
}

function majorsAndMinors(fen: string): number {
  let n = 0;
  for (const ch of fen.split(' ')[0] ?? '') if ('nbrqNBRQ'.includes(ch)) n++;
  return n;
}

function backrankSparse(grid: Grid): boolean {
  const white = grid[0].filter((c) => c === 'w').length;
  const black = grid[7].filter((c) => c === 'b').length;
  return white < 4 || black < 4;
}

function regionScore(y: number, white: number, black: number): number {
  switch (white) {
    case 0:
      switch (black) {
        case 1: return 1 + y;
        case 2: return y < 6 ? 2 + (6 - y) : 0;
        case 3:
        case 4: return y < 7 ? 3 + (7 - y) : 0;
        default: return 0;
      }
    case 1:
      switch (black) {
        case 0: return 1 + (8 - y);
        case 1: return 5 + Math.abs(4 - y);
        case 2: return 4 + (7 - y);
        case 3: return 5 + (7 - y);
        default: return 0;
      }
    case 2:
      switch (black) {
        case 0: return y > 2 ? 2 + (y - 2) : 0;
        case 1: return 4 + (y - 1);
        case 2: return 7;
        default: return 0;
      }
    case 3:
      switch (black) {
        case 0: return y > 1 ? 3 + (y - 1) : 0;
        case 1: return 5 + (y - 1);
        default: return 0;
      }
    case 4:
      return black === 0 && y > 1 ? 3 + (y - 1) : 0;
    default:
      return 0;
  }
}

/** How interlocked the two armies are, summed over every 2×2 square. */
export function mixedness(fen: string): number {
  const grid = gridOf(fen);
  let acc = 0;
  for (let ry = 0; ry < 7; ry++) {
    for (let x = 0; x < 7; x++) {
      let white = 0;
      let black = 0;
      for (const [dy, dx] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
        const c = grid[ry + dy][x + dx];
        if (c === 'w') white++;
        else if (c === 'b') black++;
      }
      acc += regionScore(ry + 1, white, black);
    }
  }
  return acc;
}

/**
 * Splits a game into phases. `boards[i]` is the position before ply i (boards[0] is the start).
 * Middlegame: first board with at most 10 majors and minors, a sparse back rank or mixedness above 150.
 * Endgame: first board with at most 6 majors and minors, searched only once a middlegame exists.
 */
export function divideGame(boards: string[]): Division {
  let middle: number | null = null;
  for (let i = 0; i < boards.length; i++) {
    const b = boards[i];
    if (majorsAndMinors(b) <= 10 || backrankSparse(gridOf(b)) || mixedness(b) > 150) {
      middle = i;
      break;
    }
  }
  let end: number | null = null;
  if (middle !== null) {
    for (let i = 0; i < boards.length; i++) {
      if (majorsAndMinors(boards[i]) <= 6) {
        end = i;
        break;
      }
    }
  }
  return { middle: middle !== null && (end === null || middle < end) ? middle : null, end };
}

/** Phase of the move played from `boards[ply]`. */
export function phaseOfPly(division: Division, ply: number): GamePhase {
  if (division.end !== null && ply >= division.end) return 'endgame';
  if (division.middle !== null && ply >= division.middle) return 'middlegame';
  return 'opening';
}
