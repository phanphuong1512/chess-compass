import { Chess, type Square } from 'chess.js';
import type { Repertoire, ImportedGame } from '@/types/chess';
import { db } from '@/lib/db';
import { RepertoireDAG, fenToNodeId, STARTING_FEN } from './dag';
import { lookupOpeningByFen } from './openings';
import { divideGame, INITIAL_CP } from './lichessModel';
import { moveComment } from './moveComment';
import {
  accuracyFromWinDrop,
  cpToWinPercent,
  gameAccuracy,
  gradeMove,
  moverScoreCp,
  moverWinPercent,
} from './moveGrading';
import { LocalizedError, tk, type Params } from '@/lib/i18n';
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
    label: tk('Brilliant'),
    short: '!!',
    badgeBg: 'bg-cyan-500/20 border-cyan-500/40',
    textColor: 'text-cyan-400',
    dotColor: '#06B6D4',
  },
  great: {
    label: tk('Great'),
    short: '!',
    badgeBg: 'bg-blue-500/20 border-blue-500/40',
    textColor: 'text-blue-400',
    dotColor: '#3B82F6',
  },
  book: {
    label: tk('Book'),
    short: 'Book',
    badgeBg: 'bg-amber-700/20 border-amber-600/40',
    textColor: 'text-amber-500',
    dotColor: '#A88B5E',
  },
  best: {
    label: tk('Best'),
    short: '★',
    badgeBg: 'bg-emerald-500/20 border-emerald-500/40',
    textColor: 'text-emerald-400',
    dotColor: '#81B64C',
  },
  forced: {
    label: tk('Forced'),
    short: '▪',
    badgeBg: 'bg-emerald-500/20 border-emerald-500/40',
    textColor: 'text-emerald-400',
    dotColor: '#81B64C',
  },
  excellent: {
    label: tk('Excellent'),
    short: '▲',
    badgeBg: 'bg-lime-500/20 border-lime-500/40',
    textColor: 'text-lime-400',
    dotColor: '#96BC4B',
  },
  good: {
    label: tk('Good'),
    short: '✓',
    badgeBg: 'bg-teal-500/20 border-teal-500/40',
    textColor: 'text-teal-400',
    dotColor: '#14B8A6',
  },
  inaccuracy: {
    label: tk('Inaccuracy'),
    short: '?!',
    badgeBg: 'bg-yellow-500/20 border-yellow-500/40',
    textColor: 'text-yellow-400',
    dotColor: '#EAB308',
  },
  mistake: {
    label: tk('Mistake'),
    short: '?',
    badgeBg: 'bg-orange-500/20 border-orange-500/40',
    textColor: 'text-orange-400',
    dotColor: '#F97316',
  },
  miss: {
    label: tk('Miss'),
    short: '✕',
    badgeBg: 'bg-red-500/20 border-red-500/40',
    textColor: 'text-red-400',
    dotColor: '#EF4444',
  },
  blunder: {
    label: tk('Blunder'),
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
  /** Ratings recorded in the game itself (null when the source had none). */
  whiteRating: number | null;
  blackRating: number | null;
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
  isRealStockfish: boolean;
}

/**
 * Eval of the start position, in centipawns for White: the engine's when it ran, else the value
 * Lichess itself assumes, since games graded from Lichess server analysis or PGN evals carry none.
 */
export function startPositionEvalCp(evalMap: ReadonlyMap<string, { scoreCp: number }>): number {
  return evalMap.get(STARTING_FEN)?.scoreCp ?? INITIAL_CP;
}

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
 * Opening / middlegame / endgame boundaries on the Lichess divider. `positions[0]` is the start and
 * `positions[i]` the board after ply i. The returned values are 1-based plies: the move with 0-based
 * ply p belongs to a phase when p + 1 >= its start, i.e. the move is played from a board of that phase.
 */
export function detectGamePhases(positions: string[]): {
  middlegameStartPly: number | null;
  endgameStartPly: number | null;
} {
  const { middle, end } = divideGame(positions);
  return {
    middlegameStartPly: middle === null ? null : middle + 1,
    endgameStartPly: end === null ? null : end + 1,
  };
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
      const wBefore = m.winProbBefore ?? cpToWinPercent(m.turn === 'white' ? m.evalBeforeCp : -m.evalBeforeCp);
      const wAfter = m.winProbAfter ?? cpToWinPercent(m.turn === 'white' ? m.evalAfterCp : -m.evalAfterCp);
      const drop = Math.max(0, wBefore - wAfter);
      const acc = m.moveAccuracy ?? accuracyFromWinDrop(drop);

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
    const wBefore = m.winProbBefore ?? cpToWinPercent(m.turn === 'white' ? m.evalBeforeCp : -m.evalBeforeCp);
    const wAfter = m.winProbAfter ?? cpToWinPercent(m.turn === 'white' ? m.evalAfterCp : -m.evalAfterCp);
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
    openingName: game.opening || null,
    openingEco: ecoFromPgn,
    lastBookPly,
    phases: {
      opening: openingPhase,
      middlegame: middlegamePhase,
      endgame: endgamePhase,
    },
    costliestMove,
    longestThink,
    whiteRating: game.whiteRating && game.whiteRating > 0 ? game.whiteRating : null,
    blackRating: game.blackRating && game.blackRating > 0 ? game.blackRating : null,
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
  onProgress?: (progressPercent: number, message: string, params?: Params) => void,
  forceReanalyze = false
): Promise<GameReviewResult> {
  // 0. Check persistent Dexie & in-memory cache unless forced re-analysis
  if (!forceReanalyze) {
    const cached = await getCachedGameReview(game);
    if (cached) {
      if (onProgress) onProgress(100, tk('Loaded the saved review'));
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
  // Filled once the engine has run: the start position's eval comes first.
  const evalHistory: number[] = [];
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
        onProgress(pct, tk('Analysing positions with Stockfish ({done}/{total})…'), { done: completed, total });
      }
    });
  }

  if (onProgress) {
    onProgress(98, tk('Classifying moves and computing accuracy…'));
  }

  evalHistory.push(startPositionEvalCp(evalMap));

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

  // 3. Grade each move from the MultiPV lines and score its accuracy from the win-% drop
  for (let ply = 0; ply < rawMoves.length; ply++) {
    const move = rawMoves[ply];
    const turn = ply % 2 === 0 ? 'white' : 'black';
    const moveNumber = Math.floor(ply / 2) + 1;
    const fenBefore = fenBeforeList[ply];
    const fenAfter = fenAfterList[ply];

    let beforeScoreCp = evalHistory[evalHistory.length - 1];
    let beforeMate: number | null = null;
    // Every branch below sets it or throws; a mate overrides it.
    let afterScoreCp = 0;
    let afterMate: number | null = null;
    let topLines: EngineTopLine[] = [];
    let bestMove: { from: string; to: string; san: string; evalCp: number } | null = null;
    let engineSource: 'lichess-server' | 'lichess-cloud' | 'local-stockfish' = 'local-stockfish';
    let lichessJudgment: string | undefined;

    const engineOrNothing = async (fen: string) => {
      try {
        return evalMap.get(fen) ?? (await evaluateFenWithStockfish(fen));
      } catch {
        return undefined;
      }
    };
    const sfBefore = !hasEmbeddedPgnEvals ? await engineOrNothing(fenBefore) : undefined;
    const sfAfter = !hasEmbeddedPgnEvals ? await engineOrNothing(fenAfter) : undefined;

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
    } else if (new Chess(fenAfter).isDraw()) {
      afterScoreCp = 0;
    } else if (!new Chess(fenAfter).isCheckmate()) {
      // No engine, no Lichess analysis and no PGN eval for this move: stop rather than grade the
      // game against invented scores. (A mate or a drawn end position needs no engine.)
      throw new LocalizedError('No engine evaluation was available for move {n}. Check the connection and try again.', { n: moveNumber });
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
      ? moverWinPercent(top1.cp, top1.mate, turn)
      : moverWinPercent(beforeMate != null ? null : beforeScoreCp, beforeMate, turn);

    let winProbAfter = moverWinPercent(afterMate != null ? null : afterScoreCp, afterMate, turn);

    if (isCheckmateAfter) {
      winProbAfter = 100;
      afterScoreCp = turn === 'white' ? 30000 : -30000;
      afterMate = null;
    } else if (matchedTopLine) {
      // Exact ChessAtlas classify-move-C0EJUuB3.js rule: when played move is already in topLines, take max win% for consistency!
      const lineWinPct = moverWinPercent(matchedTopLine.cp, matchedTopLine.mate, turn);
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
        : moverWinPercent(afterMate != null ? null : afterScoreCp, afterMate, 'white')
    );

    const winLoss = Math.max(0, winProbBefore - winProbAfter);

    const playerScoreBefore = top1
      ? moverScoreCp(top1.cp, top1.mate, turn)
      : moverScoreCp(beforeMate != null ? null : beforeScoreCp, beforeMate, turn);
    const playerScoreAfter = moverScoreCp(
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

    let classification: MoveClassification = gradeMove({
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

    const moveAccuracy = accuracyFromWinDrop(winLoss);

    if (turn === 'white') {
      whiteAccuracyAccum.push(moveAccuracy);
    } else {
      blackAccuracyAccum.push(moveAccuracy);
    }

    // Stored in English for older readers; the review screen rebuilds it in the UI language.
    const { comment, explanation } = moveComment({ san: move.san, classification, evalAfterCp: afterScoreCp, bestMove });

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

  // Game accuracy per side (Lichess's volatility-weighted model, see moveGrading.ts)
  const computedAcc = gameAccuracy(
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


  const result: GameReviewResult = {
    whiteAccuracy,
    blackAccuracy,
    moves: reviewMoves,
    positions,
    evalHistory,
    counts,
    isRealStockfish: true,
  };

  // Persist into IndexedDB (Dexie) with timeout guard so a stalled IDB transaction never blocks UI
  await Promise.race([
    saveGameReview(game, userColor, result),
    new Promise<void>((resolve) => setTimeout(resolve, 2000)),
  ]);

  if (onProgress) {
    onProgress(100, tk('Analysis complete'));
  }

  return result;
}

