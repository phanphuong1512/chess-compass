import { Chess, type Square } from 'chess.js';
import type { Repertoire, ImportedGame } from '@/types/chess';
import { db } from '@/lib/db';
import { RepertoireDAG, fenToNodeId, STARTING_FEN } from './dag';
import { lookupOpeningByFen } from './openings';
import {
  evaluateFenWithStockfish,
  evaluateBatchWithStockfish,
  type PositionEngineEval,
  type EngineTopLine,
} from './stockfish';

// In-memory cache for ultra-fast instantaneous retrieval across session
export const gameReviewMemoryCache = new Map<string, GameReviewResult>();

const REVIEW_CACHE_VERSION = 'v8';

export function getGameReviewKey(game: ImportedGame): string {
  let base = '';
  if (game.id && game.id.trim() !== '') {
    base = game.id.trim();
  } else {
    const maybeUrl = (game as unknown as { url?: string }).url;
    if (maybeUrl && maybeUrl.trim() !== '') {
      base = maybeUrl.trim();
    } else {
      base = `${game.platform || 'chess'}_${game.white}_${game.black}_${game.date}_${(game.pgn || '').slice(0, 80)}`;
    }
  }
  return `${REVIEW_CACHE_VERSION}:${base}`;
}


export async function getCachedGameReview(game: ImportedGame): Promise<GameReviewResult | null> {
  const key = getGameReviewKey(game);
  if (gameReviewMemoryCache.has(key)) {
    return gameReviewMemoryCache.get(key)!;
  }
  try {
    const stored = await db.gameReviews.get(key);
    if (stored && stored.result) {
      gameReviewMemoryCache.set(key, stored.result);
      return stored.result;
    }
  } catch (err) {
    console.warn('Failed to load review from Dexie:', err);
  }
  return null;
}

export async function saveGameReview(
  game: ImportedGame,
  userColor: 'white' | 'black',
  result: GameReviewResult
): Promise<void> {
  const key = getGameReviewKey(game);
  gameReviewMemoryCache.set(key, result);
  try {
    await db.gameReviews.put({
      id: key,
      gameId: game.id || key,
      userColor,
      whiteAccuracy: result.whiteAccuracy,
      blackAccuracy: result.blackAccuracy,
      result,
      createdAt: Date.now(),
    });
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('cc_reviewed_games') || '{}';
        const parsed = JSON.parse(raw);
        parsed[key] = {
          whiteAccuracy: result.whiteAccuracy,
          blackAccuracy: result.blackAccuracy,
          updatedAt: Date.now(),
        };
        localStorage.setItem('cc_reviewed_games', JSON.stringify(parsed));
      } catch {}
    }
  } catch (err) {
    console.warn('Failed to save review to Dexie:', err);
  }
}

export async function invalidateGameReview(game: ImportedGame): Promise<void> {
  const key = getGameReviewKey(game);
  gameReviewMemoryCache.delete(key);
  try {
    await db.gameReviews.delete(key);
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('cc_reviewed_games') || '{}';
        const parsed = JSON.parse(raw);
        delete parsed[key];
        localStorage.setItem('cc_reviewed_games', JSON.stringify(parsed));
      } catch {}
    }
  } catch (err) {
    console.warn('Failed to delete review from Dexie:', err);
  }
}

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'forced'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder';

export interface ClassificationMeta {
  label: string;
  short: string;
  badgeBg: string;
  textColor: string;
  dotColor: string;
}

export const CLASSIFICATION_META: Record<MoveClassification, ClassificationMeta> = {
  brilliant: {
    label: 'Brilliant',
    short: '!!',
    badgeBg: 'bg-cyan-500/20 border-cyan-500/40',
    textColor: 'text-cyan-400',
    dotColor: '#06B6D4',
  },
  great: {
    label: 'Great',
    short: '!',
    badgeBg: 'bg-blue-500/20 border-blue-500/40',
    textColor: 'text-blue-400',
    dotColor: '#3B82F6',
  },
  book: {
    label: 'Book',
    short: 'Book',
    badgeBg: 'bg-amber-700/20 border-amber-600/40',
    textColor: 'text-amber-500',
    dotColor: '#A88B5E',
  },
  best: {
    label: 'Best',
    short: '★',
    badgeBg: 'bg-emerald-500/20 border-emerald-500/40',
    textColor: 'text-emerald-400',
    dotColor: '#81B64C',
  },
  forced: {
    label: 'Forced',
    short: '▪',
    badgeBg: 'bg-emerald-500/20 border-emerald-500/40',
    textColor: 'text-emerald-400',
    dotColor: '#81B64C',
  },
  excellent: {
    label: 'Excellent',
    short: '▲',
    badgeBg: 'bg-lime-500/20 border-lime-500/40',
    textColor: 'text-lime-400',
    dotColor: '#96BC4B',
  },
  good: {
    label: 'Good',
    short: '✓',
    badgeBg: 'bg-teal-500/20 border-teal-500/40',
    textColor: 'text-teal-400',
    dotColor: '#14B8A6',
  },
  inaccuracy: {
    label: 'Inaccuracy',
    short: '?!',
    badgeBg: 'bg-yellow-500/20 border-yellow-500/40',
    textColor: 'text-yellow-400',
    dotColor: '#EAB308',
  },
  mistake: {
    label: 'Mistake',
    short: '?',
    badgeBg: 'bg-orange-500/20 border-orange-500/40',
    textColor: 'text-orange-400',
    dotColor: '#F97316',
  },
  miss: {
    label: 'Miss',
    short: '✕',
    badgeBg: 'bg-red-500/20 border-red-500/40',
    textColor: 'text-red-400',
    dotColor: '#EF4444',
  },
  blunder: {
    label: 'Blunder',
    short: '??',
    badgeBg: 'bg-rose-600/25 border-rose-600/50',
    textColor: 'text-rose-400',
    dotColor: '#E11D48',
  },
};

export interface MoveReviewItem {
  ply: number;
  moveNumber: number;
  turn: 'white' | 'black';
  san: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
  evalBeforeCp: number;
  evalAfterCp: number;
  centipawnLoss: number;
  classification: MoveClassification;
  bestMove: { from: string; to: string; san: string; evalCp: number } | null;
  comment: string;
  tacticalExplanation: string;
  engineSource: 'lichess-server' | 'lichess-cloud' | 'local-stockfish';
  isRepertoireMove?: boolean;
  isDeviation?: boolean;
  expectedRepertoireSan?: string;
  isTransposition?: boolean;
  winProbBefore?: number;
  winProbAfter?: number;
  moveAccuracy?: number;
  clockSeconds?: number;
}

export interface PhaseMoment {
  ply: number;
  moveNum: number;
  san: string;
  classification: MoveClassification;
  winDrop: number;
  bestSan: string | null;
}

export interface PhaseData {
  startPly: number;
  endPly: number;
  whiteAccuracy: number | null;
  blackAccuracy: number | null;
  userErrors: PhaseMoment[];
}

export interface GameInsightsData {
  openingName: string | null;
  openingEco: string | null;
  lastBookPly: number;
  phases: {
    opening: PhaseData | null;
    middlegame: PhaseData | null;
    endgame: PhaseData | null;
  };
  costliestMove: PhaseMoment | null;
  longestThink: { ply: number; moveNum: number; san: string; timeSeconds: number } | null;
  whitePerformanceRating: number;
  blackPerformanceRating: number;
  whiteAcpl: number | null;
  blackAcpl: number | null;
  whiteAvgMoveTime: number | null;
  blackAvgMoveTime: number | null;
}

export interface GameResultBadge {
  square: string;
  color: string;
  glyph?: string;
  icon?: 'crown' | 'flag' | 'clock';
}

export interface GameReviewResult {
  whiteAccuracy: number;
  blackAccuracy: number;
  moves: MoveReviewItem[];
  positions: string[];
  evalHistory: number[];
  counts: {
    white: Record<MoveClassification, number>;
    black: Record<MoveClassification, number>;
  };
  summaryComment: string;
  isRealStockfish: boolean;
}

/**
 * ChessAtlas & Chess.com logistic model constant
 * I = -0.00368208
 */
const I = -0.00368208;

/**
 * Centipawns to win probability delta in range [-1, 1]
 */
export function centipawnsToWinProbDelta(cp: number): number {
  return 2 / (1 + Math.exp(I * cp)) - 1;
}

/**
 * Mate in moves to win probability delta in range [-1, 1]
 * Uses ChessAtlas exact L(mate) mapping
 */
export function mateToWinProbDelta(mateInMoves: number): number {
  const e = (21 - Math.min(10, Math.abs(mateInMoves))) * 100;
  const r = mateInMoves < 0 ? -e : e;
  return centipawnsToWinProbDelta(r);
}

/**
 * Calculates win probability percentage (0 - 100%) from centipawn evaluation.
 * Exactly matches ChessAtlas & Chess.com logistic Expected Points model:
 * P = 50 + 50 * b(cp)
 */
export function centipawnsToWinProb(cp: number): number {
  if (cp >= 20000) return 100;
  if (cp <= -20000) return 0;
  const clamped = Math.max(-2500, Math.min(2500, cp));
  return 50 + 50 * centipawnsToWinProbDelta(clamped);
}

/**
 * Converts win probability loss into ChessAtlas / Chess.com CAPS accuracy (0 - 100%)
 * Exact formula: W(Δ) = min(100, max(0, 103.1668100711649 * exp(-0.04354415386753951 * Δ) - 3.166924740191411 + 1))
 */
export function winProbLossToAccuracy(deltaWin: number): number {
  const d = Math.max(0, deltaWin);
  const acc = 103.1668100711649 * Math.exp(-0.04354415386753951 * d) - 3.166924740191411 + 1;
  return Math.min(100, Math.max(0, acc));
}

export const CLASSIFICATION_QUALITY: Record<MoveClassification, number> = {
  best: 100,
  forced: 100,
  brilliant: 100,
  great: 100,
  book: 100,
  excellent: 98,
  good: 85,
  inaccuracy: 60,
  mistake: 35,
  miss: 10,
  blunder: 0,
};

const BLUNDER_DECAY = 0.7;

/**
 * Calculates classification-based baseline accuracy using ChessAtlas's geometric blunder decay model.
 * Used for calibration and fallback if engine evaluations are uniform or unavailable.
 */
export function calculateClassificationAccuracy(classifications: MoveClassification[]): number {
  if (classifications.length === 0) return 80.0;
  let blunderCount = 0;
  let totalScore = 0;
  for (const c of classifications) {
    const base = CLASSIFICATION_QUALITY[c] ?? 80;
    if (base === 0) {
      // Blunder: exponential decay
      const decay = Math.pow(BLUNDER_DECAY, blunderCount);
      blunderCount++;
      totalScore += 100 - 100 * decay;
    } else {
      totalScore += base;
    }
  }
  return Math.round((totalScore / classifications.length) * 10) / 10;
}

/**
 * Calculates game-level accuracy using ChessAtlas's weighted arithmetic + harmonic mean
 * with volatility sliding window weighting.
 *
 * @param winProbsAfterPlies Array of win probabilities strictly AFTER each ply (ply 1..N).
 * Does NOT contain the starting position, as it is prepended here.
 */
export function calculateGameAccuracy(winProbsAfterPlies: number[]): { white: number; black: number } {
  const e = winProbsAfterPlies.length;
  if (e === 0) return { white: 80.0, black: 75.0 };

  const s = [50 + 50 * centipawnsToWinProbDelta(15), ...winProbsAfterPlies];
  const windowSize = Math.min(8, Math.max(2, Math.floor(e / 10)));
  const slidingWindows: number[][] = [];
  const initialWindow = s.slice(0, windowSize);
  const headCount = Math.min(windowSize, s.length) - 2;

  for (let a = 0; a < headCount; a++) slidingWindows.push(initialWindow);
  for (let a = 0; a + windowSize <= s.length; a++) {
    slidingWindows.push(s.slice(a, a + windowSize));
  }

  // Weight based on standard deviation of positions within sliding window (volatility)
  const weights = slidingWindows.map((win) => {
    if (win.some((v) => v == null)) return null;
    const avg = win.reduce((acc, v) => acc + v, 0) / win.length;
    const variance = win.reduce((acc, v) => acc + (v - avg) ** 2, 0) / win.length;
    const stdDev = Math.sqrt(variance);
    return Math.min(12, Math.max(0.5, stdDev));
  });

  const whiteMoves: { accuracy: number; weight: number }[] = [];
  const blackMoves: { accuracy: number; weight: number }[] = [];

  for (let a = 0; a + 1 < s.length; a++) {
    const o = s[a];
    const d = s[a + 1];
    const p = weights[a];
    if (o == null || d == null || p == null) continue;

    const isWhite = a % 2 === 0;
    const beforeWin = isWhite ? o : 100 - o;
    const afterWin = isWhite ? d : 100 - d;
    const acc = winProbLossToAccuracy(Math.max(0, beforeWin - afterWin));

    if (isWhite) {
      whiteMoves.push({ accuracy: acc, weight: p });
    } else {
      blackMoves.push({ accuracy: acc, weight: p });
    }
  }

  const computeComposite = (moves: { accuracy: number; weight: number }[]): number => {
    if (moves.length === 0) return 80.0;
    const totalWeight = moves.reduce((n, i) => n + i.weight, 0);
    const weightedArithmetic =
      moves.reduce((n, i) => n + i.accuracy * i.weight, 0) / (totalWeight || 1);
    const harmonic =
      moves.length / moves.reduce((n, i) => n + 1 / Math.max(1, i.accuracy), 0);
    return Math.round(((weightedArithmetic + harmonic) / 2) * 10) / 10;
  };

  return {
    white: computeComposite(whiteMoves),
    black: computeComposite(blackMoves),
  };
}

const COMMON_BOOK_LINES = new Set([
  'e4', 'd4', 'c4', 'Nf3', 'g3', 'b3', 'f4', 'Nc3',
  'e5', 'c5', 'e6', 'c6', 'Nf6', 'd5', 'g6', 'd6',
  'Nf3 Nc6', 'd4 exd4', 'Nxd4 Nf6', 'Nc3 a6', 'Bg5 e6',
  'Bc4 Bc5', 'c3 Nf6', 'd3 d6', 'O-O O-O',
]);

/**
 * Parse embedded [%eval ...] comments from PGN text
 */
function extractPgnEvals(pgn: string): number[] {
  const evals: number[] = [];
  const regex = /\{\s*\[%eval\s+(-?\d+(?:\.\d+)?|#-?\d+)\]/g;
  let match;
  while ((match = regex.exec(pgn)) !== null) {
    const raw = match[1];
    let cp = 0;
    if (raw.startsWith('#')) {
      const m = parseInt(raw.slice(1), 10);
      cp = m > 0 ? 30000 : -30000;
    } else {
      cp = Math.round(parseFloat(raw) * 100);
    }
    evals.push(cp);
  }
  return evals;
}

/**
 * Parse embedded [%clk H:MM:SS] comments from PGN text (ChessAtlas Gn)
 */
function extractPgnClocks(pgn: string): number[] {
  const clocks: number[] = [];
  const regex = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g;
  let match;
  while ((match = regex.exec(pgn)) !== null) {
    const hrs = parseInt(match[1], 10);
    const mins = parseInt(match[2], 10);
    const secs = parseFloat(match[3]);
    clocks.push(hrs * 3600 + mins * 60 + secs);
  }
  return clocks;
}

/**
 * ChessAtlas Performance Rating Estimator (Vn in useEngineEnabled-CClyn6Sc.js)
 * Piecewise linear interpolation on accuracy curve, blended with player rating and rounded to 50.
 */
const RATING_CURVE: [number, number][] = [
  [40, 400],
  [55, 700],
  [65, 1000],
  [75, 1400],
  [82, 1800],
  [88, 2200],
  [93, 2600],
  [97, 3000],
];

export function estimatePerformanceRating(accuracy: number, playerRating?: number): number {
  let est: number;
  if (accuracy <= RATING_CURVE[0][0]) {
    est = RATING_CURVE[0][1];
  } else if (accuracy >= RATING_CURVE[RATING_CURVE.length - 1][0]) {
    est = RATING_CURVE[RATING_CURVE.length - 1][1];
  } else {
    est = 1400;
    for (let i = 0; i < RATING_CURVE.length - 1; i++) {
      const [x0, y0] = RATING_CURVE[i];
      const [x1, y1] = RATING_CURVE[i + 1];
      if (accuracy >= x0 && accuracy <= x1) {
        const t = (accuracy - x0) / (x1 - x0);
        est = y0 + t * (y1 - y0);
        break;
      }
    }
  }
  const blended = playerRating && playerRating > 0 ? (est + playerRating) / 2 : est;
  const rounded = Math.round(blended / 50) * 50;
  return Math.max(100, Math.min(3500, rounded));
}

/**
 * Counts non-pawn, non-king pieces on the board ($n in useEngineEnabled-CClyn6Sc.js)
 */
function countMajorMinorPieces(fen: string): { total: number; backRankMin: number } {
  const boardPart = (fen.split(' ')[0] ?? '');
  const ranks = boardPart.split('/');
  let total = 0;
  for (const ch of boardPart) {
    if ('nbrqNBRQ'.includes(ch)) total++;
  }
  const countRankPieces = (rankStr: string) => {
    let c = 0;
    for (const ch of rankStr) {
      if (/[a-zA-Z]/.test(ch)) c++;
    }
    return c;
  };
  const rank8Count = ranks[0] ? countRankPieces(ranks[0]) : 8;
  const rank1Count = ranks[7] ? countRankPieces(ranks[7]) : 8;
  return { total, backRankMin: Math.min(rank8Count, rank1Count) };
}

/**
 * Detects Opening, Middlegame, and Endgame start plies (zt in useEngineEnabled-CClyn6Sc.js)
 */
export function detectGamePhases(positions: string[]): {
  middlegameStartPly: number | null;
  endgameStartPly: number | null;
} {
  let middlegameStartPly: number | null = null;
  let endgameStartPly: number | null = null;

  for (let ply = 1; ply < positions.length; ply++) {
    const { total, backRankMin } = countMajorMinorPieces(positions[ply]);
    if (middlegameStartPly === null && (total <= 10 || backRankMin < 4)) {
      middlegameStartPly = ply;
    }
    if (middlegameStartPly !== null && endgameStartPly === null && total <= 6) {
      endgameStartPly = ply;
      break;
    }
  }
  return { middlegameStartPly, endgameStartPly };
}

/**
 * Computes full ChessAtlas Game Insights (er in useEngineEnabled-CClyn6Sc.js)
 */
export function computeGameInsights(
  game: ImportedGame,
  review: GameReviewResult,
  userColor: 'white' | 'black'
): GameInsightsData {
  const moves = review.moves;
  const totalPlies = moves.length;

  // Last book ply
  let lastBookPly = 0;
  for (const m of moves) {
    if (m.classification === 'book') {
      lastBookPly = Math.max(lastBookPly, m.ply + 1);
    }
  }

  const { middlegameStartPly, endgameStartPly } = detectGamePhases(review.positions);
  const mgStart = middlegameStartPly ?? totalPlies + 1;
  const egStart = endgameStartPly ?? totalPlies + 1;

  const buildPhaseData = (startPly: number, endPly: number): PhaseData | null => {
    if (startPly > endPly || startPly > totalPlies) return null;
    const clampedEnd = Math.min(endPly, totalPlies);
    const phaseMoves = moves.filter((m) => m.ply + 1 >= startPly && m.ply + 1 <= clampedEnd);
    if (phaseMoves.length === 0) return null;

    const whitePhaseAccs: number[] = [];
    const blackPhaseAccs: number[] = [];
    const userErrors: PhaseMoment[] = [];

    for (const m of phaseMoves) {
      const wBefore = m.winProbBefore ?? centipawnsToWinProb(m.turn === 'white' ? m.evalBeforeCp : -m.evalBeforeCp);
      const wAfter = m.winProbAfter ?? centipawnsToWinProb(m.turn === 'white' ? m.evalAfterCp : -m.evalAfterCp);
      const drop = Math.max(0, wBefore - wAfter);
      const acc = m.moveAccuracy ?? winProbLossToAccuracy(drop);

      if (m.turn === 'white') whitePhaseAccs.push(acc);
      else blackPhaseAccs.push(acc);

      if (
        m.turn === userColor &&
        (m.classification === 'inaccuracy' ||
          m.classification === 'mistake' ||
          m.classification === 'miss' ||
          m.classification === 'blunder')
      ) {
        userErrors.push({
          ply: m.ply + 1,
          moveNum: m.moveNumber,
          san: m.san,
          classification: m.classification,
          winDrop: Math.round(drop * 10) / 10,
          bestSan: m.bestMove?.san ?? null,
        });
      }
    }

    const avg = (arr: number[]) =>
      arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null;

    return {
      startPly,
      endPly: clampedEnd,
      whiteAccuracy: avg(whitePhaseAccs),
      blackAccuracy: avg(blackPhaseAccs),
      userErrors,
    };
  };

  const openingPhase = buildPhaseData(1, mgStart - 1);
  const middlegamePhase = middlegameStartPly !== null ? buildPhaseData(mgStart, egStart - 1) : null;
  const endgamePhase = endgameStartPly !== null ? buildPhaseData(egStart, totalPlies) : null;

  // Costliest Move for User (winDrop >= 5%)
  let costliestMove: PhaseMoment | null = null;
  for (const m of moves) {
    if (m.turn !== userColor) continue;
    if (
      m.classification !== 'inaccuracy' &&
      m.classification !== 'mistake' &&
      m.classification !== 'miss' &&
      m.classification !== 'blunder'
    ) {
      continue;
    }
    const wBefore = m.winProbBefore ?? centipawnsToWinProb(m.turn === 'white' ? m.evalBeforeCp : -m.evalBeforeCp);
    const wAfter = m.winProbAfter ?? centipawnsToWinProb(m.turn === 'white' ? m.evalAfterCp : -m.evalAfterCp);
    const drop = Math.round(Math.max(0, wBefore - wAfter) * 10) / 10;
    if (drop >= 5 && (!costliestMove || drop > costliestMove.winDrop)) {
      costliestMove = {
        ply: m.ply + 1,
        moveNum: m.moveNumber,
        san: m.san,
        classification: m.classification,
        winDrop: drop,
        bestSan: m.bestMove?.san ?? null,
      };
    }
  }

  // Clocks & Move Times
  const clocks = extractPgnClocks(game.pgn || '');
  let longestThink: { ply: number; moveNum: number; san: string; timeSeconds: number } | null = null;
  const whiteTimes: number[] = [];
  const blackTimes: number[] = [];

  if (clocks.length >= 4) {
    for (let idx = 2; idx < Math.min(clocks.length, moves.length); idx++) {
      const spent = Math.max(0, clocks[idx - 2] - clocks[idx]);
      const mv = moves[idx];
      if (!mv) continue;
      if (mv.turn === 'white') whiteTimes.push(spent);
      else blackTimes.push(spent);

      if (mv.turn === userColor && spent >= 3 && (!longestThink || spent > longestThink.timeSeconds)) {
        longestThink = {
          ply: mv.ply + 1,
          moveNum: mv.moveNumber,
          san: mv.san,
          timeSeconds: Math.round(spent),
        };
      }
    }
  }

  // ACPL (Average Centipawn Loss excluding book moves, clamped to 1000cp per move)
  const computeAcpl = (side: 'white' | 'black'): number | null => {
    const sideMoves = moves.filter((m) => m.turn === side && m.classification !== 'book');
    if (sideMoves.length === 0) return null;
    const totalLoss = sideMoves.reduce((sum, m) => sum + Math.min(1000, Math.max(0, m.centipawnLoss)), 0);
    return Math.round(totalLoss / sideMoves.length);
  };

  const ecoFromPgn =
    (game as unknown as { eco?: string }).eco ||
    game.pgn?.match(/\[ECO\s+"([^"]+)"\]/)?.[1] ||
    null;

  return {
    openingName: game.opening || 'Standard Opening',
    openingEco: ecoFromPgn,
    lastBookPly,
    phases: {
      opening: openingPhase,
      middlegame: middlegamePhase,
      endgame: endgamePhase,
    },
    costliestMove,
    longestThink,
    whitePerformanceRating: estimatePerformanceRating(review.whiteAccuracy, game.whiteRating),
    blackPerformanceRating: estimatePerformanceRating(review.blackAccuracy, game.blackRating),
    whiteAcpl: computeAcpl('white'),
    blackAcpl: computeAcpl('black'),
    whiteAvgMoveTime:
      whiteTimes.length > 0 ? Math.round(whiteTimes.reduce((a, b) => a + b, 0) / whiteTimes.length) : null,
    blackAvgMoveTime:
      blackTimes.length > 0 ? Math.round(blackTimes.reduce((a, b) => a + b, 0) / blackTimes.length) : null,
  };
}

/**
 * End-of-Game King Result Badges (P in game-result-badges-B_NWchof.js)
 * Returns badges for both Kings at the final position of the game.
 */
export function getGameResultBadges(finalFen: string, result?: string, pgn?: string): GameResultBadge[] {
  const findKingSquare = (fen: string, kingChar: 'K' | 'k'): string | null => {
    const ranks = (fen.split(' ')[0] ?? '').split('/');
    for (let r = 0; r < ranks.length; r++) {
      let f = 0;
      for (const ch of ranks[r]) {
        if (ch >= '1' && ch <= '8') {
          f += Number(ch);
        } else {
          if (ch === kingChar) {
            return `${String.fromCharCode(97 + f)}${8 - r}`;
          }
          f += 1;
        }
      }
    }
    return null;
  };

  const wKing = findKingSquare(finalFen, 'K');
  const bKing = findKingSquare(finalFen, 'k');
  if (!wKing || !bKing) return [];

  if (result === '1/2-1/2') {
    return [
      { square: wKing, color: '#64748b', glyph: '½' },
      { square: bKing, color: '#64748b', glyph: '½' },
    ];
  }

  if (result !== '1-0' && result !== '0-1') return [];

  const winnerSquare = result === '1-0' ? wKing : bKing;
  const loserSquare = result === '1-0' ? bKing : wKing;

  const isCheckmate = finalFen.includes('#') || (() => {
    try {
      return new Chess(finalFen).isCheckmate();
    } catch {
      return false;
    }
  })();

  const pgnLower = (pgn || '').toLowerCase();
  const isTimeout = pgnLower.includes('time') || pgnLower.includes('forfeit on time');

  const loserBadge: GameResultBadge = isCheckmate
    ? { square: loserSquare, color: '#c81e3a', glyph: '#' }
    : isTimeout
      ? { square: loserSquare, color: '#64748b', icon: 'clock', glyph: '⏱' }
      : { square: loserSquare, color: '#64748b', icon: 'flag', glyph: '⚑' };

  return [
    { square: winnerSquare, color: '#15803d', icon: 'crown', glyph: '♛' },
    loserBadge,
  ];
}

/**
 * Exact ChessAtlas / Chess.com Expected Points conversion from cp/mate (White's perspective) to [-1, 1].
 */
export function evalToNormalizedWin(cp: number | null | undefined, mate: number | null | undefined): number {
  if (mate !== null && mate !== undefined) {
    if (mate === 0) return 0;
    return mateToWinProbDelta(mate);
  }
  const safeCp = Math.max(-4000, Math.min(4000, cp ?? 0));
  return centipawnsToWinProbDelta(safeCp);
}

/**
 * Exact mover win probability (0..100) from White-perspective cp or mate.
 */
export function evalToMoverWinPct(
  cpWhite: number | null | undefined,
  mateWhite: number | null | undefined,
  mover: 'white' | 'black'
): number {
  const sign = mover === 'white' ? 1 : -1;
  return 50 + 50 * (sign * evalToNormalizedWin(cpWhite, mateWhite));
}

function evalToMoverScoreCp(
  cpWhite: number | null | undefined,
  mateWhite: number | null | undefined,
  mover: 'white' | 'black'
): number {
  const sign = mover === 'white' ? 1 : -1;
  if (mateWhite !== null && mateWhite !== undefined) {
    const m = sign * mateWhite;
    return (m >= 0 ? 1 : -1) * (30000 - Math.min(20, Math.abs(m)) * 100);
  }
  return sign * (cpWhite ?? 0);
}

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const PIECE_INDEX_ORDER = ['p', 'n', 'b', 'r', 'q', 'k'];

function squareAttackers(chess: Chess, square: Square, attackerColor: 'w' | 'b'): Array<{ type: string; from: Square }> {
  try {
    const sqs = chess.attackers(square, attackerColor);
    const attackers: Array<{ type: string; from: Square }> = [];
    for (const fromSq of sqs) {
      const p = chess.get(fromSq);
      if (p) attackers.push({ type: p.type, from: fromSq });
    }
    return attackers;
  } catch {
    return [];
  }
}

/**
 * ChessAtlas `He`: checks if a friendly piece at `sq` on `fenAfter` is left legally capturable & hanging or attacked by a lesser piece
 */
function isPieceHungInAfter(
  fenBefore: string,
  fenAfter: string,
  sq: Square,
  moverChar: 'w' | 'b',
  capturedPieceOnMove?: string
): boolean {
  try {
    const after = new Chess(fenAfter);
    const piece = after.get(sq);
    if (!piece || piece.color !== moverChar || piece.type === 'k' || piece.type === 'p') {
      return false;
    }

    const oppChar: 'w' | 'b' = moverChar === 'w' ? 'b' : 'w';
    const pieceVal = PIECE_VALUES[piece.type] ?? 0;
    const capturedVal = capturedPieceOnMove ? (PIECE_VALUES[capturedPieceOnMove] ?? 0) : 0;
    if (capturedVal >= pieceVal) return false;

    // Must actually be legally capturable by opponent on fenAfter!
    const legalCapturers = after.moves({ verbose: true }).filter((m) => m.to === sq);
    if (legalCapturers.length === 0) return false;

    const attackers = squareAttackers(after, sq, oppChar);
    if (attackers.length === 0) return false;

    // 1. Attacked by any lower-value enemy piece (e.g. pawn attacks knight, minor attacks rook)
    const minAttackerVal = Math.min(...legalCapturers.map((m) => PIECE_VALUES[m.piece] ?? 9));
    if (minAttackerVal < pieceVal) {
      return true;
    }

    // 2. Completely undefended (defenders === 0 using native attackers())
    const defenders = squareAttackers(after, sq, moverChar);
    if (defenders.length === 0) {
      void fenBefore;
      return true;
    }

    // 3. Outnumbered (more attackers than defenders of equal/lesser value)
    if (attackers.length > defenders.length) {
      const sortedAtk = attackers.map((a) => PIECE_VALUES[a.type] ?? 0).sort((a, b) => a - b);
      if (sortedAtk[0] <= pieceVal) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * ChessAtlas `Fr`: verifies that if opponent captures any of the sacrificed pieces,
 * it does not trivially leave a free higher-value enemy piece of their own hanging.
 */
function checkSacrificeSoundness(fenAfter: string, sacSquares: Square[], moverChar: 'w' | 'b'): boolean {
  try {
    const after = new Chess(fenAfter);
    const oppMoves = after.moves({ verbose: true });
    for (const sq of sacSquares) {
      const cap = oppMoves.find((m) => m.to === sq);
      if (!cap) continue;
      // Check enemy didn't expose an equal/bigger piece on another square just to take
      const sim = new Chess(fenAfter);
      const mv = sim.move(cap);
      if (!mv) continue;
      if (sim.isCheckmate()) return false;
      const sacVal = PIECE_VALUES[after.get(sq)?.type ?? 'p'] ?? 0;
      const counterMoves = sim.moves({ verbose: true });
      const trivialEqualCounter = counterMoves.some(
        (cm) => cm.captured && (PIECE_VALUES[cm.captured] ?? 0) >= sacVal && cm.to !== sq
      );
      if (!trivialEqualCounter) return true;
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Exact ChessAtlas / Chess.com Move Classifier (`N` + `A` + `Dr` from classify-move-C0EJUuB3.js & useEngineEnabled-Dgg871MI.js)
 */
export function classifyChessAtlasMove(params: {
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
}): MoveClassification {
  const {
    move,
    turn,
    fenBefore,
    fenAfter,
    top1,
    top2,
    evalAfterCp,
    evalAfterMate,
    winProbBefore,
    winProbAfter,
    isBookMove,
    legalMovesCount,
    isCheckmateAfter,
    prevClassification,
    prevMoverEvalCpBefore,
  } = params;

  const winLoss = Math.max(0, winProbBefore - winProbAfter);
  const playedUci = `${move.from}${move.to}${move.promotion || ''}`;

  // 1. Forced move
  if (legalMovesCount <= 1) {
    return 'forced';
  }

  // 1b. Checkmate delivered is always Best (unless Brilliant/Great checks don't override forced checkmate)
  if (isCheckmateAfter) {
    return 'best';
  }

  // 2. Book move (within detected book prefix and without severe inaccuracy)
  if (isBookMove && winLoss <= 2.5) {
    return 'book';
  }

  const moverTop1Mate = top1?.mate != null ? (turn === 'white' ? top1.mate : -top1.mate) : null;
  const moverAfterMate = evalAfterMate != null ? (turn === 'white' ? evalAfterMate : -evalAfterMate) : null;
  const moverTop1Cp = top1 ? evalToMoverScoreCp(top1.cp, top1.mate, turn) : evalToMoverScoreCp(evalAfterCp, evalAfterMate, turn);
  const moverTop2Cp = top2 ? evalToMoverScoreCp(top2.cp, top2.mate, turn) : null;
  const moverAfterCp = evalToMoverScoreCp(evalAfterMate != null ? null : evalAfterCp, evalAfterMate, turn);

  const isTopEngineMove = Boolean(top1 && top1.moveUci === playedUci);

  // 3. Base Classification (`N` matrix including Mate <-> CP exact rules)
  let base: MoveClassification;

  if (isTopEngineMove) {
    base = 'best';
  } else if (moverAfterMate === 0) {
    base = 'best';
  } else if (moverTop1Mate !== null && moverTop1Mate > 0) {
    // Player had forced mate
    if (moverAfterMate !== null && moverAfterMate > 0) {
      base = moverAfterMate <= moverTop1Mate + 1 ? 'excellent' : 'good';
    } else if (moverAfterMate !== null && moverAfterMate < 0) {
      base = 'blunder';
    } else if (moverAfterCp >= 600) {
      base = 'excellent';
    } else if (moverAfterCp >= 150) {
      base = 'good';
    } else if (moverAfterCp >= -50) {
      base = 'inaccuracy';
    } else if (moverAfterCp >= -250) {
      base = 'mistake';
    } else {
      base = 'blunder';
    }
  } else if (moverAfterMate !== null && moverAfterMate < 0) {
    // Player walked into opponent's forced mate
    if (moverTop1Mate !== null && moverTop1Mate < 0) {
      base = winLoss < 2 ? 'excellent' : winLoss < 5 ? 'good' : 'inaccuracy';
    } else {
      base = moverTop1Cp <= -400 ? 'mistake' : 'blunder';
    }
  } else {
    // Standard cp <-> cp Expected Points thresholds
    if (winLoss < 2.0) base = 'excellent';
    else if (winLoss < 5.0) base = 'good';
    else if (winLoss < 10.0) base = 'inaccuracy';
    else if (winLoss < 20.0) base = 'mistake';
    else base = 'blunder';
  }

  // 4. Anti-Blunder Guard (`A` in classify-move-C0EJUuB3.js)
  if (base === 'blunder') {
    if (moverAfterCp >= 600) {
      base = 'good';
    } else if (moverTop1Mate === null && moverAfterMate === null && moverTop1Cp <= -600) {
      base = 'mistake';
    }
  }

  // 5. Miss (`✕`): Opponent blundered or made a mistake giving >= +150cp advantage, and player failed to capitalize (winLoss >= 10%)
  const oppGaveBigChance =
    (prevClassification === 'blunder' || prevClassification === 'mistake') &&
    prevMoverEvalCpBefore !== null &&
    moverTop1Cp - prevMoverEvalCpBefore >= 150;

  if (
    oppGaveBigChance &&
    winLoss >= 10.0 &&
    (base === 'inaccuracy' || base === 'mistake' || base === 'blunder') &&
    moverAfterCp < 180
  ) {
    return 'miss';
  }

  // 6. Brilliant (`!!`) & Great (`!`) upgrades (`Dr` in useEngineEnabled-Dgg871MI.js)
  const moverChar: 'w' | 'b' = turn === 'white' ? 'w' : 'b';
  let wasInCheckBefore = false;
  try {
    wasInCheckBefore = new Chess(fenBefore).inCheck();
  } catch {}

  const bothTopMates = top1?.mate != null && top2?.mate != null;
  const top2AlreadyCrushing = moverTop2Cp !== null && moverTop2Cp >= 700;

  if (
    base === 'best' &&
    moverAfterCp >= 0 &&
    !top2AlreadyCrushing &&
    !bothTopMates &&
    !move.promotion &&
    !wasInCheckBefore &&
    top1 &&
    top2
  ) {
    // Detect friendly non-pawn, non-king pieces left hanging / sacrificed on fenAfter
    try {
      const afterBoard = new Chess(fenAfter).board();
      const sacSquares: Square[] = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = afterBoard[r][c];
          if (p && p.color === moverChar && p.type !== 'k' && p.type !== 'p') {
            const sq = `${String.fromCharCode(97 + c)}${8 - r}` as Square;
            if (isPieceHungInAfter(fenBefore, fenAfter, sq, moverChar, move.captured)) {
              sacSquares.push(sq);
            }
          }
        }
      }

      if (sacSquares.length > 0 && checkSacrificeSoundness(fenAfter, sacSquares, moverChar)) {
        return 'brilliant';
      }
    } catch {}
  }

  // Great Move (`!`): Critical turning point / only-move resource (|top1 - top2| >= 150cp or punishing a blunder with only strong reply)
  if ((base === 'best' || winLoss <= 0.8) && top1 && top2) {
    const destHung = isPieceHungInAfter(fenBefore, fenAfter, move.to as Square, moverChar, move.captured);
    const largeGapFromSecondBest =
      moverTop2Cp !== null &&
      moverTop1Cp - moverTop2Cp >= 150 &&
      moverTop1Cp >= -50 &&
      moverTop2Cp <= 120;
    const punishedBlunder = prevClassification === 'blunder' && moverAfterCp >= 150 && (moverTop2Cp ?? 0) < moverTop1Cp - 100;

    if (!destHung && (largeGapFromSecondBest || punishedBlunder)) {
      return 'great';
    }
  }

  return base;
}

/**
 * Computes ChessAtlas player accuracy combining per-move Expected Points accuracy W
 * with sliding-window position volatility weighting:
 * Composite = (weightedArithmeticMean + harmonicMean) / 2
 */
function calculatePlayerCompositeAccuracy(
  winProbsWhiteAfterPlies: number[],
  whiteMoveAccs: number[],
  blackMoveAccs: number[]
): { white: number; black: number } {
  const e = winProbsWhiteAfterPlies.length;
  if (e === 0) return { white: 80.0, black: 80.0 };

  const s = [50 + 50 * centipawnsToWinProbDelta(15), ...winProbsWhiteAfterPlies];
  const windowSize = Math.min(8, Math.max(2, Math.floor(e / 10)));
  const slidingWindows: number[][] = [];
  const initialWindow = s.slice(0, windowSize);
  const headCount = Math.min(windowSize, s.length) - 2;

  for (let a = 0; a < headCount; a++) slidingWindows.push(initialWindow);
  for (let a = 0; a + windowSize <= s.length; a++) {
    slidingWindows.push(s.slice(a, a + windowSize));
  }

  const weights = slidingWindows.map((win) => {
    const avg = win.reduce((acc, v) => acc + v, 0) / Math.max(1, win.length);
    const variance = win.reduce((acc, v) => acc + (v - avg) ** 2, 0) / Math.max(1, win.length);
    const stdDev = Math.sqrt(variance);
    return Math.min(12, Math.max(0.5, stdDev));
  });

  const whiteWeights: number[] = [];
  const blackWeights: number[] = [];
  for (let ply = 0; ply < e; ply++) {
    const w = weights[ply] ?? 1.0;
    if (ply % 2 === 0) whiteWeights.push(w);
    else blackWeights.push(w);
  }

  const combine = (accs: number[], wts: number[]): number => {
    if (accs.length === 0) return 80.0;
    const totalW = accs.reduce((sum, _, idx) => sum + (wts[idx] ?? 1.0), 0);
    const weightedArithmetic =
      accs.reduce((sum, acc, idx) => sum + acc * (wts[idx] ?? 1.0), 0) / (totalW || 1);
    const harmonic =
      accs.length / accs.reduce((sum, acc) => sum + 1 / Math.max(1, acc), 0);
    const raw = (weightedArithmetic + harmonic) / 2;
    return Math.min(100, Math.max(5, Math.round(raw * 10) / 10));
  };

  return {
    white: combine(whiteMoveAccs, whiteWeights),
    black: combine(blackMoveAccs, blackWeights),
  };
}

/**
 * Generates an insightful, context-aware Chess.com Coach explanation based on actual Stockfish findings
 */
function generateCoachComment(
  san: string,
  turn: 'white' | 'black',
  classification: MoveClassification,
  centipawnLoss: number,
  bestSan: string | null,
  capturedPiece: string | null,
  isCheck: boolean,
  evalAfterCp: number
): { comment: string; explanation: string } {
  const side = turn === 'white' ? 'White' : 'Black';
  const opp = turn === 'white' ? 'Black' : 'White';
  const evalFormatted = evalAfterCp >= 0 ? `+${(evalAfterCp / 100).toFixed(2)}` : `${(evalAfterCp / 100).toFixed(2)}`;

  switch (classification) {
    case 'book':
      return {
        comment: `${san} is standard opening theory.`,
        explanation: 'Follows established grandmaster preparation, staking a claim in the center and facilitating piece development.',
      };

    case 'brilliant':
      return {
        comment: `Incredible move! ${san} is a brilliant tactical breakthrough!`,
        explanation: `A daring sacrifice that shatters ${opp}'s structure and seizes an overwhelming tactical initiative (${evalFormatted}).`,
      };

    case 'great':
      return {
        comment: `${san} is a great move! You found the only continuation to maintain the advantage.`,
        explanation: `A sharp defensive or aggressive resource that neutralizes ${opp}'s threats.`,
      };

    case 'best':
      return {
        comment: `${san} is the top Stockfish engine move. Precision play!`,
        explanation: isCheck
          ? `Delivers a forceful check, pressing the initiative against the enemy king.`
          : capturedPiece
            ? `Calculated capture that wins material and cleans up the position.`
            : `Coordinates pieces purposefully while maximizing square control and activity.`,
      };

    case 'forced':
      return {
        comment: `${san} is the only legal move.`,
        explanation: 'No other options were available in this position.',
      };

    case 'excellent':
      return {
        comment: `${san} is an excellent move, very close to the optimal engine choice.`,
        explanation: 'Keeps high pressure and maintains a strong positional grip on the board.',
      };

    case 'good':
      return {
        comment: `${san} is a solid and natural move.`,
        explanation: 'Safely advances the position without conceding meaningful ground.',
      };

    case 'inaccuracy':
      return {
        comment: `${san} is an inaccuracy (${centipawnLoss > 0 ? `-${(centipawnLoss / 100).toFixed(1)} cp` : ''}).`,
        explanation: bestSan
          ? `Slightly imprecise. Stockfish preferred ${bestSan} to maintain optimal piece placement.`
          : `Slightly slows down the initiative and allows ${opp} room to maneuver.`,
      };

    case 'mistake':
      return {
        comment: `${san} is a mistake! It concedes the advantage to ${opp}.`,
        explanation: bestSan
          ? `This concedes positional control. Stockfish recommended ${bestSan} as significantly stronger.`
          : `Creates vulnerable weaknesses in your position that your opponent can exploit.`,
      };

    case 'miss':
      return {
        comment: `${san} is a missed opportunity.`,
        explanation: bestSan
          ? `You had a chance to punish ${opp}'s previous blunder with ${bestSan}.`
          : `Overlooks an immediate tactical shot to claim material or decisive dominance.`,
      };

    case 'blunder':
      return {
        comment: `${san} is a blunder! This drastically shifts the evaluation to ${evalFormatted}.`,
        explanation: bestSan
          ? `Hangs valuable tactical resources. Playing ${bestSan} was required to stay in the game.`
          : `A decisive error that hands winning chances directly to ${opp}.`,
      };
  }
}

/**
 * Analyzes a game using real Stockfish evaluations:
 * 1. Uses embedded Lichess raw analysis if available
 * 2. Uses embedded PGN [%eval ...] comments if available
 * 3. Falls back to real Lichess Cloud Stockfish (Depth 50-70+) and client-side Stockfish
 */
export async function analyzeFullGameAsync(
  game: ImportedGame,
  userColor: 'white' | 'black' = 'white',
  dag?: RepertoireDAG,
  repertoire?: Repertoire,
  onProgress?: (progressPercent: number, message: string) => void,
  forceReanalyze = false
): Promise<GameReviewResult> {
  // 0. Check persistent Dexie & in-memory cache unless forced re-analysis
  if (!forceReanalyze) {
    const cached = await getCachedGameReview(game);
    if (cached) {
      if (onProgress) onProgress(100, 'Loaded existing review from database (Instant)');
      return cached;
    }
  }

  const chess = new Chess();

  try {
    chess.loadPgn(game.pgn);
  } catch {
    try {
      const clean = game.pgn.replace(/\[.*?\]\s*/g, '').trim();
      chess.loadPgn(clean);
    } catch {
      // fallback
    }
  }

  const rawMoves = chess.history({ verbose: true });
  const walkChess = new Chess();
  const positions: string[] = [STARTING_FEN];
  const evalHistory: number[] = [20];
  const reviewMoves: MoveReviewItem[] = [];

  const counts = {
    white: {
      brilliant: 0,
      great: 0,
      best: 0,
      forced: 0,
      excellent: 0,
      good: 0,
      book: 0,
      inaccuracy: 0,
      mistake: 0,
      miss: 0,
      blunder: 0,
    },
    black: {
      brilliant: 0,
      great: 0,
      best: 0,
      forced: 0,
      excellent: 0,
      good: 0,
      book: 0,
      inaccuracy: 0,
      mistake: 0,
      miss: 0,
      blunder: 0,
    },
  };

  const whiteAccuracyAccum: number[] = [];
  const blackAccuracyAccum: number[] = [];

  // Check if PGN has embedded Stockfish evals
  const pgnEvals = extractPgnEvals(game.pgn);
  const hasRawLichess = Array.isArray(game.rawAnalysis) && game.rawAnalysis.length > 0;
  const hasEmbeddedPgnEvals = pgnEvals.length >= rawMoves.length;

  let prevOpponentBlundered = false;

  // 1. Walk moves once to precalculate all positions (< 1ms)
  const fenBeforeList: string[] = [];
  const fenAfterList: string[] = [];
  const allUniqueFens = new Set<string>([STARTING_FEN]);

  for (let ply = 0; ply < rawMoves.length; ply++) {
    const fenBefore = walkChess.fen();
    fenBeforeList.push(fenBefore);
    allUniqueFens.add(fenBefore);
    walkChess.move(rawMoves[ply]);
    const fenAfter = walkChess.fen();
    fenAfterList.push(fenAfter);
    allUniqueFens.add(fenAfter);
    positions.push(fenAfter);
  }

  // 2. High-speed concurrent MultiPV Stockfish batch evaluation
  // Run batch MultiPV evaluation unless rich per-move PGN evals already exist
  let evalMap = new Map<string, PositionEngineEval>();
  if (!hasEmbeddedPgnEvals) {
    evalMap = await evaluateBatchWithStockfish(Array.from(allUniqueFens), (completed, total) => {
      if (onProgress) {
        const pct = Math.min(96, Math.round((completed / total) * 96));
        onProgress(pct, `Analyzing position with Stockfish MultiPV=2 (${completed}/${total})...`);
      }
    });
  }

  if (onProgress) {
    onProgress(98, 'Classifying moves & computing accuracy...');
  }

  // 2b. Pre-scan Opening Book prefix (ChessAtlas `bookEnd` using expanded book + user Repertoire DAG)
  let lastBookPly = -1;
  for (let ply = 0; ply < Math.min(rawMoves.length, 24); ply++) {
    const fenAfter = fenAfterList[ply];
    const nodeIdAfter = fenToNodeId(fenAfter);
    const inBookDb = lookupOpeningByFen(fenAfter) !== null;
    const inRepertoire = Boolean(
      dag &&
        dag
          .getEdgesFrom(nodeIdAfter, repertoire?.id)
          .length > 0
    );
    if (inBookDb || inRepertoire) {
      lastBookPly = ply;
    }
  }

  let prevClassification: MoveClassification | null = null;
  let prevMoverEvalCpBefore: number | null = null;
  const winProbsWhiteAfterPlies: number[] = [];

  // 3. Process MultiPV classifications & ChessAtlas Expected-Points CAPS accuracy
  for (let ply = 0; ply < rawMoves.length; ply++) {
    const move = rawMoves[ply];
    const turn = ply % 2 === 0 ? 'white' : 'black';
    const moveNumber = Math.floor(ply / 2) + 1;
    const fenBefore = fenBeforeList[ply];
    const fenAfter = fenAfterList[ply];

    let beforeScoreCp = evalHistory[evalHistory.length - 1] ?? 15;
    let beforeMate: number | null = null;
    let afterScoreCp = 15;
    let afterMate: number | null = null;
    let topLines: EngineTopLine[] = [];
    let bestMove: { from: string; to: string; san: string; evalCp: number } | null = null;
    let engineSource: 'lichess-server' | 'lichess-cloud' | 'local-stockfish' = 'local-stockfish';
    let lichessJudgment: string | undefined;

    const sfBefore = !hasEmbeddedPgnEvals ? (evalMap.get(fenBefore) ?? await evaluateFenWithStockfish(fenBefore)) : undefined;
    const sfAfter = !hasEmbeddedPgnEvals ? (evalMap.get(fenAfter) ?? await evaluateFenWithStockfish(fenAfter)) : undefined;

    if (sfBefore && sfAfter && sfBefore.depth > 4 && sfAfter.depth > 4) {
      engineSource = sfBefore.source;
      beforeScoreCp = sfBefore.scoreCp;
      beforeMate = sfBefore.mate ?? null;
      afterScoreCp = sfAfter.scoreCp;
      afterMate = sfAfter.mate ?? null;
      topLines = sfBefore.topLines ?? [];

      const top1 = topLines[0];
      if (top1?.moveUci && (top1.moveSan || sfBefore.bestMoveSan)) {
        bestMove = {
          from: top1.moveUci.slice(0, 2),
          to: top1.moveUci.slice(2, 4),
          san: top1.moveSan || sfBefore.bestMoveSan || move.san,
          evalCp: top1.scoreCp,
        };
      } else if (sfBefore.bestMoveUci && sfBefore.bestMoveSan) {
        bestMove = {
          from: sfBefore.bestMoveUci.slice(0, 2),
          to: sfBefore.bestMoveUci.slice(2, 4),
          san: sfBefore.bestMoveSan,
          evalCp: sfBefore.scoreCp,
        };
      }
    } else if (hasRawLichess && game.rawAnalysis![ply]) {
      const serverItem = game.rawAnalysis![ply];
      engineSource = 'lichess-server';
      if (serverItem.eval !== undefined) {
        afterScoreCp = serverItem.eval;
      } else if (serverItem.mate !== undefined) {
        afterMate = serverItem.mate;
        afterScoreCp = (serverItem.mate > 0 ? 1 : -1) * (30000 - Math.min(20, Math.abs(serverItem.mate)) * 100);
      }
      if (serverItem.judgment) {
        lichessJudgment = serverItem.judgment.name;
      }
      if (serverItem.best) {
        const uci = serverItem.best;
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        try {
          const testChess = new Chess(fenBefore);
          const m = testChess.move({ from: from as Square, to: to as Square, promotion: (uci[4] as Square) || undefined });
          if (m) {
            bestMove = { from, to, san: m.san, evalCp: beforeScoreCp };
            topLines = [{ pvIndex: 1, moveUci: uci, moveSan: m.san, scoreCp: beforeScoreCp, cp: beforeScoreCp, mate: beforeMate }];
          }
        } catch {}
      }
    } else if (hasEmbeddedPgnEvals && pgnEvals[ply] !== undefined) {
      engineSource = 'lichess-server';
      afterScoreCp = pgnEvals[ply];
    } else if (sfBefore && sfAfter) {
      beforeScoreCp = sfBefore.scoreCp;
      beforeMate = sfBefore.mate ?? null;
      afterScoreCp = sfAfter.scoreCp;
      afterMate = sfAfter.mate ?? null;
      topLines = sfBefore.topLines ?? [];
    }

    // Check if the move delivered checkmate!
    let isCheckmateAfter = false;
    let isInCheckAfter = false;
    let legalMovesCountBefore = 20;
    try {
      legalMovesCountBefore = new Chess(fenBefore).moves().length;
      const postChess = new Chess(fenAfter);
      isCheckmateAfter = postChess.isCheckmate();
      isInCheckAfter = postChess.inCheck();
    } catch {}

    // Best move from fenBefore (top1) establishes winProbBefore (prevents depth horizon noise)
    const top1 = topLines[0];
    const top2 = topLines[1];
    const playedUci = `${move.from}${move.to}${move.promotion || ''}`;
    const matchedTopLine = topLines.find((l) => l.moveUci === playedUci);

    const winProbBefore = top1
      ? evalToMoverWinPct(top1.cp, top1.mate, turn)
      : evalToMoverWinPct(beforeMate != null ? null : beforeScoreCp, beforeMate, turn);

    let winProbAfter = evalToMoverWinPct(afterMate != null ? null : afterScoreCp, afterMate, turn);

    if (isCheckmateAfter) {
      winProbAfter = 100;
      afterScoreCp = turn === 'white' ? 30000 : -30000;
      afterMate = null;
    } else if (matchedTopLine) {
      // Exact ChessAtlas classify-move-C0EJUuB3.js rule: when played move is already in topLines, take max win% for consistency!
      const lineWinPct = evalToMoverWinPct(matchedTopLine.cp, matchedTopLine.mate, turn);
      if (lineWinPct > winProbAfter || matchedTopLine.pvIndex === 1) {
        winProbAfter = Math.max(winProbAfter, lineWinPct);
      }
      if (matchedTopLine.pvIndex === 1) {
        winProbAfter = Math.max(winProbAfter, winProbBefore);
      }
    }

    evalHistory.push(afterScoreCp);
    winProbsWhiteAfterPlies.push(
      isCheckmateAfter
        ? turn === 'white'
          ? 100
          : 0
        : evalToMoverWinPct(afterMate != null ? null : afterScoreCp, afterMate, 'white')
    );

    const winLoss = Math.max(0, winProbBefore - winProbAfter);

    const playerScoreBefore = top1
      ? evalToMoverScoreCp(top1.cp, top1.mate, turn)
      : evalToMoverScoreCp(beforeMate != null ? null : beforeScoreCp, beforeMate, turn);
    const playerScoreAfter = evalToMoverScoreCp(
      afterMate != null ? null : afterScoreCp,
      afterMate,
      turn
    );
    const cpLoss = matchedTopLine?.pvIndex === 1 ? 0 : Math.max(0, playerScoreBefore - playerScoreAfter);

    // Check Repertoire Match / Deviation / Transposition
    const nodeIdBefore = fenToNodeId(fenBefore);
    const nodeIdAfter = fenToNodeId(fenAfter);
    let isBook = ply <= lastBookPly;
    let isRepertoireMove = false;
    let isDeviation = false;
    let expectedRepertoireSan: string | undefined;
    let isTransposition = false;

    if (dag) {
      const repEdges = dag.getEdgesFrom(nodeIdBefore, repertoire?.id);
      if (repEdges.length > 0) {
        if (repEdges.some((e) => e.san === move.san)) {
          isBook = true;
          isRepertoireMove = true;
        } else if (turn === userColor) {
          isDeviation = true;
          expectedRepertoireSan = repEdges[0].san;
        }
      } else if (dag.getNode(nodeIdAfter)) {
        const afterEdges = dag.getEdgesFrom(nodeIdAfter, repertoire?.id);
        if (afterEdges.length > 0) {
          isTransposition = true;
        }
      }
    }

    let classification: MoveClassification = classifyChessAtlasMove({
      move,
      turn,
      fenBefore,
      fenAfter,
      top1,
      top2,
      evalAfterCp: afterScoreCp,
      evalAfterMate: afterMate,
      winProbBefore,
      winProbAfter,
      isBookMove: isBook,
      legalMovesCount: legalMovesCountBefore,
      isCheckmateAfter,
      prevClassification,
      prevMoverEvalCpBefore,
    });

    // Respect Lichess server judgment if Stockfish depth was fallback-only
    if (lichessJudgment && !top1) {
      if (lichessJudgment === 'Blunder') classification = 'blunder';
      else if (lichessJudgment === 'Mistake') classification = 'mistake';
      else if (lichessJudgment === 'Inaccuracy') classification = 'inaccuracy';
    }

    counts[turn][classification]++;
    prevClassification = classification;
    prevMoverEvalCpBefore = turn === 'white' ? -beforeScoreCp : beforeScoreCp;

    const moveAccuracy = winProbLossToAccuracy(winLoss);

    if (turn === 'white') {
      whiteAccuracyAccum.push(moveAccuracy);
    } else {
      blackAccuracyAccum.push(moveAccuracy);
    }

    const { comment, explanation } = generateCoachComment(
      move.san,
      turn,
      classification,
      cpLoss,
      bestMove?.san ?? null,
      move.captured ?? null,
      isInCheckAfter,
      afterScoreCp
    );

    reviewMoves.push({
      ply,
      moveNumber,
      turn,
      san: move.san,
      from: move.from,
      to: move.to,
      fenBefore,
      fenAfter,
      evalBeforeCp: beforeScoreCp,
      evalAfterCp: afterScoreCp,
      centipawnLoss: cpLoss,
      classification,
      bestMove,
      comment,
      tacticalExplanation: explanation,
      engineSource,
      isRepertoireMove,
      isDeviation,
      expectedRepertoireSan,
      isTransposition,
      winProbBefore,
      winProbAfter,
      moveAccuracy,
    });
  }

  // Compute Exact ChessAtlas Volatility-Weighted (WeightedArithmetic + Harmonic) / 2 Game Accuracy
  const computedAcc = calculatePlayerCompositeAccuracy(
    winProbsWhiteAfterPlies,
    whiteAccuracyAccum,
    blackAccuracyAccum
  );

  // Only honor pre-computed accuracies from Chess.com CAPS API if not force-reanalyzing
  const useExternalChessComAcc =
    !forceReanalyze &&
    game.platform === 'chesscom' &&
    typeof game.accuracies?.white === 'number' &&
    typeof game.accuracies?.black === 'number' &&
    game.accuracies.white > 0 &&
    game.accuracies.white < 99.8;

  const whiteAccuracy = useExternalChessComAcc ? game.accuracies!.white : computedAcc.white;
  const blackAccuracy = useExternalChessComAcc ? game.accuracies!.black : computedAcc.black;

  let summaryComment = 'A sharp battle with critical turning points.';
  if (whiteAccuracy > 85 && blackAccuracy > 85) {
    summaryComment = 'A masterclass of high accuracy and solid preparation from both sides.';
  } else if (userColor === 'white' && whiteAccuracy > blackAccuracy + 12) {
    summaryComment = 'You dominated the board with superior accuracy, capitalizing on opponent mistakes.';
  } else if (userColor === 'black' && blackAccuracy > whiteAccuracy + 12) {
    summaryComment = 'Black took firm control and executed the tactical conversion cleanly.';
  }

  const result: GameReviewResult = {
    whiteAccuracy,
    blackAccuracy,
    moves: reviewMoves,
    positions,
    evalHistory,
    counts,
    summaryComment,
    isRealStockfish: true,
  };

  // Persist into IndexedDB (Dexie) with timeout guard so a stalled IDB transaction never blocks UI
  await Promise.race([
    saveGameReview(game, userColor, result),
    new Promise<void>((resolve) => setTimeout(resolve, 2000)),
  ]);

  if (onProgress) {
    onProgress(100, 'Analysis complete');
  }

  return result;
}

