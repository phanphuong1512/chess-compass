import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { ChessColor, ExplorerResult } from '@/types/chess';
import { RepertoireDAG, fenToNodeId } from './dag';
import { getMasterBookData, lookupOpeningByFen, lookupOpeningAfterMove } from './openings';
import type { PositionEngineEval } from './stockfish';
import type { CandidateMoveRecommendation } from './chessbookBuilder';
import type { LiveEngineLine } from './useStockfishLive';
import type { MoveClassification } from './gameReview';

export interface ChessFlareEloRange {
  id: string;
  minElo: number;
  maxElo: number;
  label: string;
  chessbookBracket: string;
  lichessRatings: number[];
}

export const CHESSFLARE_ELO_RANGES: ChessFlareEloRange[] = [
  {
    id: '500-899',
    minElo: 500,
    maxElo: 899,
    label: '500–899',
    chessbookBracket: '1000-1400',
    lichessRatings: [1000, 1200],
  },
  {
    id: '900-1199',
    minElo: 900,
    maxElo: 1199,
    label: '900–1199',
    chessbookBracket: '1000-1400',
    lichessRatings: [1000, 1200, 1400],
  },
  {
    id: '1200-1599',
    minElo: 1200,
    maxElo: 1599,
    label: '1200–1599',
    chessbookBracket: '1400-1600',
    lichessRatings: [1200, 1400, 1600],
  },
  {
    id: '1600-1999',
    minElo: 1600,
    maxElo: 1999,
    label: '1600–1999',
    chessbookBracket: '1600-1800',
    lichessRatings: [1600, 1800, 2000],
  },
  {
    id: '2000-2499',
    minElo: 2000,
    maxElo: 2499,
    label: '2000–2499',
    chessbookBracket: '2000-2200',
    lichessRatings: [2000, 2200, 2500],
  },
  {
    id: '2500+',
    minElo: 2500,
    maxElo: 4000,
    label: '2500+',
    chessbookBracket: '2200+',
    lichessRatings: [2200, 2500],
  },
];

export const USER_ELO_STORAGE_KEY = 'cc_user_elo';
export const DEFAULT_USER_ELO = 1800;

export function buildUserEloRange(elo: number): { minElo: number; maxElo: number; label: string } {
  const safe = Number.isFinite(elo) ? Math.round(elo) : DEFAULT_USER_ELO;
  if (safe < 600) return { minElo: 500, maxElo: 899, label: '500–899' };
  const minElo = Math.max(500, safe - 100);
  const maxElo = Math.min(3200, safe + 250);
  return { minElo, maxElo, label: `${minElo}–${maxElo}` };
}

export function eloToChessbookBracket(elo: number): string {
  if (elo < 1400) return '1000-1400';
  if (elo < 1600) return '1400-1600';
  if (elo < 1800) return '1600-1800';
  if (elo < 2000) return '1800-2000';
  if (elo < 2200) return '2000-2200';
  return '2200+';
}

export type ChessFlareBadgeId =
  | 'main-line'
  | 'common-mistake'
  | 'trap-alert'
  | 'only-move'
  | 'practical-choice'
  | 'transposition'
  | 'anti-theory'
  | 'critical-test'
  | 'endgame-friendly'
  | 'time-pressure-weapon'
  | 'model-move'
  | 'sharpest-line'
  | 'hidden-gem';

export interface HeuristicBadgeMeta {
  id: ChessFlareBadgeId;
  label: string;
  description: string;
  color: string;
  quality: MoveClassification;
}

export const HEURISTIC_BADGE_META: Record<ChessFlareBadgeId, HeuristicBadgeMeta> = {
  'main-line': {
    id: 'main-line',
    label: 'Main line',
    description: 'This is a fundamental move to know first in this position.',
    color: '#22C55E',
    quality: 'best',
  },
  'common-mistake': {
    id: 'common-mistake',
    label: 'Common mistake',
    description: "This is a bad move that's common at your level, so you should be prepared to punish it.",
    color: '#F97316',
    quality: 'mistake',
  },
  'trap-alert': {
    id: 'trap-alert',
    label: 'Trap alert',
    description: 'This move often aims for a tactical trap. Be ready for the key refutation.',
    color: '#EF4444',
    quality: 'blunder',
  },
  'only-move': {
    id: 'only-move',
    label: 'Only move',
    description: 'This is the only reliable move to keep the position under control.',
    color: '#38BDF8',
    quality: 'great',
  },
  'practical-choice': {
    id: 'practical-choice',
    label: 'Practical choice',
    description: 'Not the most precise line, but very solid and practical in real games.',
    color: '#5C8BB4',
    quality: 'great',
  },
  transposition: {
    id: 'transposition',
    label: 'Transposition',
    description: 'This move often transposes to a known opening structure.',
    color: '#96BC4B',
    quality: 'best',
  },
  'anti-theory': {
    id: 'anti-theory',
    label: 'Anti-theory',
    description: 'This move quickly takes the game out of standard theory.',
    color: '#F43F5E',
    quality: 'inaccuracy',
  },
  'critical-test': {
    id: 'critical-test',
    label: 'Critical test',
    description: 'This move puts immediate pressure and asks concrete questions.',
    color: '#EF4444',
    quality: 'great',
  },
  'endgame-friendly': {
    id: 'endgame-friendly',
    label: 'Endgame-friendly',
    description: 'This line tends to simplify toward a favorable endgame.',
    color: '#81B64C',
    quality: 'best',
  },
  'time-pressure-weapon': {
    id: 'time-pressure-weapon',
    label: 'Time-pressure weapon',
    description: 'Easy to play, but hard to refute quickly under time pressure.',
    color: '#A855F7',
    quality: 'great',
  },
  'model-move': {
    id: 'model-move',
    label: 'Model move',
    description: 'A model move to remember: principled and easy to reuse in similar positions.',
    color: '#10B981',
    quality: 'best',
  },
  'sharpest-line': {
    id: 'sharpest-line',
    label: 'Sharpest line',
    description: 'This line is highly forcing and concrete. Accuracy matters immediately.',
    color: '#1BACA6',
    quality: 'brilliant',
  },
  'hidden-gem': {
    id: 'hidden-gem',
    label: 'Hidden gem',
    description: 'An uncommon move that can create practical chances if you know the idea.',
    color: '#2DD4BF',
    quality: 'great',
  },
};

export interface MoveHeuristicAnalysis {
  quality: MoveClassification;
  badge: ChessFlareBadgeId | null;
  insightTitle: string;
  coachDescription: string;
  motifs: string[];
}

const CENTER_KNIGHT_SQUARES = new Set(['c3', 'f3', 'c6', 'f6', 'd4', 'e4', 'd5', 'e5']);
const ACTIVE_BISHOP_SQUARES = new Set(['b5', 'c4', 'f4', 'g5', 'b4', 'c5', 'f5', 'g4']);
const CENTER_PAWN_SQUARES = new Set(['c4', 'd4', 'e4', 'f4', 'c5', 'd5', 'e5', 'f5']);

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3.25,
  r: 5,
  q: 9,
  k: 0,
};

function countUndevelopedMinors(chess: Chess, color: 'w' | 'b'): number {
  const homeSquares: Square[] =
    color === 'w' ? ['b1', 'c1', 'f1', 'g1'] : ['b8', 'c8', 'f8', 'g8'];
  let n = 0;
  for (const sq of homeSquares) {
    const p = chess.get(sq);
    if (p && p.color === color && (p.type === 'n' || p.type === 'b')) n++;
  }
  return n;
}

function isOpenFile(chess: Chess, fileChar: string): boolean {
  for (let r = 1; r <= 8; r++) {
    const p = chess.get(`${fileChar}${r}` as Square);
    if (p?.type === 'p') return false;
  }
  return true;
}

function createsFriendlyPawnChain(chess: Chess, toSq: string, color: 'w' | 'b'): boolean {
  const fileIdx = toSq.charCodeAt(0) - 97;
  const rank = parseInt(toSq[1], 10);
  const supportRanks = color === 'w' ? [rank - 1, rank + 1] : [rank + 1, rank - 1];
  for (const df of [-1, 1]) {
    for (const sr of supportRanks) {
      if (fileIdx + df < 0 || fileIdx + df > 7 || sr < 1 || sr > 8) continue;
      const sq = `${String.fromCharCode(97 + fileIdx + df)}${sr}` as Square;
      const p = chess.get(sq);
      if (p && p.color === color && p.type === 'p') return true;
    }
  }
  return false;
}

function detectForkOrTempo(
  afterChess: Chess,
  toSq: Square,
  moverColor: 'w' | 'b'
): { fork: boolean; tempoTarget: boolean; f7Pressure: boolean } {
  const oppColor = moverColor === 'w' ? 'b' : 'w';
  const movedPiece = afterChess.get(toSq);
  if (!movedPiece) return { fork: false, tempoTarget: false, f7Pressure: false };

  let highTargets = 0;
  let tempoTarget = false;
  const weakKingPawnSq = moverColor === 'w' ? 'f7' : 'f2';
  let f7Pressure = false;

  const board = afterChess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== oppColor) continue;
      const sq = `${String.fromCharCode(97 + c)}${8 - r}` as Square;
      const attackers = afterChess.attackers(sq, moverColor);
      if (!attackers.includes(toSq)) continue;

      if (sq === weakKingPawnSq) {
        f7Pressure = true;
      }
      if (piece.type !== 'p' && piece.type !== 'k') {
        highTargets++;
      }
      if (
        PIECE_VALUES[piece.type] > PIECE_VALUES[movedPiece.type] ||
        (piece.type !== 'p' && afterChess.attackers(sq, oppColor).length === 0)
      ) {
        tempoTarget = true;
      }
    }
  }

  return {
    fork: highTargets >= 2,
    tempoTarget,
    f7Pressure,
  };
}

/**
 * ChessFlare StockfishPositionHeuristicService port:
 * Detects tactical/strategic motifs, classifies move quality, and picks the badge + Coach insight.
 */
export function analyzeMoveHeuristics(params: {
  fen: string;
  sanOrUci: string;
  rankIndex: number; // 0-based
  cpFromSide?: number | null;
  bestCpFromSide?: number | null;
  secondBestCpFromSide?: number | null;
  mateFromSide?: number | null;
  playRatePct?: number;
}): MoveHeuristicAnalysis {
  const {
    fen,
    sanOrUci,
    rankIndex,
    cpFromSide = null,
    bestCpFromSide = null,
    secondBestCpFromSide = null,
    mateFromSide = null,
    playRatePct = 0,
  } = params;

  const motifs: string[] = [];
  let quality: MoveClassification = rankIndex === 0 ? 'best' : 'good';

  const cpLoss =
    cpFromSide !== null && bestCpFromSide !== null
      ? Math.max(0, bestCpFromSide - cpFromSide)
      : 0;

  if (mateFromSide !== null && mateFromSide > 0 && rankIndex === 0) {
    quality = 'great';
    motifs.push('missedMate');
  } else if (cpFromSide !== null && bestCpFromSide !== null) {
    if (rankIndex === 0 || cpLoss <= 12) quality = 'best';
    else if (cpLoss <= 38) quality = 'good';
    else if (cpLoss <= 90) quality = 'inaccuracy';
    else if (cpLoss <= 200) quality = 'mistake';
    else quality = 'blunder';
  }

  let moveObj: Move | null = null;
  let chessBefore: Chess | null = null;
  let chessAfter: Chess | null = null;

  try {
    chessBefore = new Chess(fen);
    chessAfter = new Chess(fen);
    if (/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(sanOrUci)) {
      moveObj = chessAfter.move({
        from: sanOrUci.slice(0, 2) as Square,
        to: sanOrUci.slice(2, 4) as Square,
        promotion: (sanOrUci[4] as 'q' | 'r' | 'b' | 'n') || undefined,
      });
    } else {
      moveObj = chessAfter.move(sanOrUci);
    }
  } catch {
    moveObj = null;
  }

  if (!moveObj || !chessBefore || !chessAfter) {
    return {
      quality,
      badge: rankIndex === 0 ? 'main-line' : null,
      insightTitle: rankIndex === 0 ? 'Main line' : 'Playable alternative',
      coachDescription: 'A standard continuation in this position.',
      motifs,
    };
  }

  const moverColor = moveObj.color;
  const moveNumber = chessBefore.moveNumber();
  const isOpening = moveNumber <= 12;
  const undevelopedMinors = countUndevelopedMinors(chessBefore, moverColor);
  const tactical = detectForkOrTempo(chessAfter, moveObj.to as Square, moverColor);

  const isOnlyMove =
    rankIndex === 0 &&
    bestCpFromSide !== null &&
    secondBestCpFromSide !== null &&
    bestCpFromSide - secondBestCpFromSide >= 90;

  if (isOnlyMove) motifs.push('onlyMove');
  if (moveObj.san.includes('+') || moveObj.san.includes('#')) motifs.push('check');
  if (tactical.fork) motifs.push('fork');
  if (tactical.f7Pressure) motifs.push('f7Pressure');
  if (tactical.tempoTarget && !moveObj.captured) motifs.push('tempoAttack');

  if (moveObj.flags.includes('k') || moveObj.flags.includes('q')) {
    motifs.push('castle');
  } else if (moveObj.piece === 'n' && CENTER_KNIGHT_SQUARES.has(moveObj.to)) {
    motifs.push('knightCentralization');
  } else if (moveObj.piece === 'b' && ACTIVE_BISHOP_SQUARES.has(moveObj.to)) {
    motifs.push('bishopActivity');
  } else if (moveObj.piece === 'r' && isOpenFile(chessAfter, moveObj.to[0])) {
    motifs.push('openFileRook');
  } else if (moveObj.piece === 'p' && CENTER_PAWN_SQUARES.has(moveObj.to)) {
    motifs.push('centerBreak');
  } else if (moveObj.piece === 'p' && createsFriendlyPawnChain(chessAfter, moveObj.to, moverColor)) {
    motifs.push('pawnChain');
  }

  const isEarlyQueen = moveObj.piece === 'q' && isOpening && undevelopedMinors >= 2;
  const isFlankPush =
    moveObj.piece === 'p' &&
    /^[abgh]/.test(moveObj.to) &&
    isOpening &&
    undevelopedMinors >= 3 &&
    !moveObj.captured;

  const isGambit =
    isOpening &&
    moveObj.piece === 'p' &&
    CENTER_PAWN_SQUARES.has(moveObj.to) &&
    chessBefore.attackers(moveObj.to as Square, moverColor === 'w' ? 'b' : 'w').length >
      chessBefore.attackers(moveObj.to as Square, moverColor).length &&
    (cpFromSide === null || cpFromSide >= -75);

  if (isGambit) motifs.push('gambit');
  if (isEarlyQueen) motifs.push('earlyQueenMove');
  if (isFlankPush && cpLoss > 40) motifs.push('antiPrinciple');

  // Badge resolution mirroring ChessFlare resolveCardBadge
  let badge: ChessFlareBadgeId | null = null;
  if (quality === 'mistake' || quality === 'blunder' || motifs.includes('antiPrinciple')) {
    badge = 'common-mistake';
  } else if (isOnlyMove) {
    badge = 'only-move';
  } else if (isGambit) {
    badge = 'trap-alert';
  } else if (rankIndex === 0 && (tactical.fork || tactical.f7Pressure || moveObj.san.includes('+'))) {
    badge = 'critical-test';
  } else if (rankIndex === 0) {
    badge = 'main-line';
  } else if (rankIndex >= 1 && cpLoss <= 30 && (cpFromSide === null || cpFromSide >= 15) && playRatePct > 0 && playRatePct < 8) {
    badge = 'hidden-gem';
  } else if (isEarlyQueen && cpLoss <= 55) {
    badge = 'anti-theory';
  } else if (motifs.includes('castle') || motifs.includes('knightCentralization') || motifs.includes('bishopActivity')) {
    badge = 'model-move';
  } else if (cpLoss <= 45) {
    badge = 'practical-choice';
  } else if (cpLoss <= 95) {
    badge = 'time-pressure-weapon';
  }

  // Human-readable title & Coach note (matching ChessFlare renderCardText)
  let insightTitle = 'Sound continuation';
  let coachDescription = 'Maintains a balanced structure with flexible piece placement.';

  if (motifs.includes('missedMate')) {
    insightTitle = 'Mating threat';
    coachDescription = 'Creates direct threats against the enemy king that demand immediate defense.';
  } else if (motifs.includes('onlyMove')) {
    insightTitle = 'Critical only move';
    coachDescription = 'There is a steep evaluation drop after alternatives — memorize this exact reply.';
  } else if (motifs.includes('fork')) {
    insightTitle = 'Fork motif';
    coachDescription = 'Attacks multiple high-value targets simultaneously to win tempo or material.';
  } else if (motifs.includes('gambit')) {
    insightTitle = 'Dynamic gambit';
    coachDescription = 'Accepts a temporary pawn sacrifice for rapid piece development and open lines.';
  } else if (motifs.includes('f7Pressure')) {
    insightTitle = `Pressure on ${moverColor === 'w' ? 'f7' : 'f2'}`;
    coachDescription = 'Targets the vulnerable king pawn immediately and generates tactical ideas.';
  } else if (motifs.includes('tempoAttack')) {
    insightTitle = 'Tempo gain';
    coachDescription = 'Improves piece activity while forcing an enemy piece to retreat or defend.';
  } else if (motifs.includes('antiPrinciple') || quality === 'mistake' || quality === 'blunder') {
    insightTitle = 'Anti-principle / Inaccurate';
    coachDescription = 'Neglects development or king safety; strong opponents can punish this quickly.';
  } else if (motifs.includes('earlyQueenMove')) {
    insightTitle = 'Early queen sortie';
    coachDescription = 'Brings the queen out early to press immediately, though opponents may chase it for tempo.';
  } else if (motifs.includes('castle')) {
    insightTitle = 'King safety';
    coachDescription = 'Tucks the king away early and connects rooks onto the central files.';
  } else if (motifs.includes('knightCentralization')) {
    insightTitle = 'Central knight';
    coachDescription = `Places the knight on ${moveObj.to}, controlling vital central squares.`;
  } else if (motifs.includes('bishopActivity')) {
    insightTitle = 'Active bishop';
    coachDescription = `Develops the bishop to an energetic diagonal at ${moveObj.to}.`;
  } else if (motifs.includes('openFileRook')) {
    insightTitle = 'Open file rook';
    coachDescription = `Activates the rook down the open ${moveObj.to[0]}-file.`;
  } else if (motifs.includes('centerBreak')) {
    insightTitle = 'Center control';
    coachDescription = `Contests key central squares directly via ${moveObj.san}.`;
  } else if (motifs.includes('pawnChain')) {
    insightTitle = 'Pawn chain';
    coachDescription = 'Reinforces connected pawns for lasting structural stability.';
  } else if (rankIndex >= 1 && cpLoss <= 25) {
    insightTitle = 'Solid secondary option';
    coachDescription = 'Keeps evaluation nearly equal to the top engine line while sidestepping main theory.';
  }

  return {
    quality,
    badge,
    insightTitle,
    coachDescription,
    motifs,
  };
}

export interface ChessFlareEnrichedCandidate extends CandidateMoveRecommendation {
  humanProbabilityPct: number;
  replyCoveragePct: number; // 0..100
  replyCoverageState: 'none' | 'partial' | 'ready';
  openingLabel: string | null;
  ecoCode: string | null;
  isBookMove: boolean;
  heuristic: MoveHeuristicAnalysis;
}

/**
 * Enriches candidate moves with ChessFlare's:
 * 1) Estimated human Elo probability ("Probability")
 * 2) Multi-ply repertoire reply coverage ("Coverage")
 * 3) Heuristic badges, quality classification & opening/plan insights
 */
export function enrichCandidatesWithChessFlareMetrics(
  candidates: CandidateMoveRecommendation[],
  currentFen: string,
  targetElo: number,
  dag: RepertoireDAG,
  repertoireId: string,
  repertoireColor: ChessColor,
  engineEval?: PositionEngineEval | null,
  customExplorer?: ExplorerResult | null
): ChessFlareEnrichedCandidate[] {
  if (candidates.length === 0) return [];

  let turn: 'w' | 'b' = 'w';
  try {
    turn = new Chess(currentFen).turn();
  } catch {}
  const turnSign = turn === 'w' ? 1 : -1;
  const chessbookBracket = eloToChessbookBracket(targetElo);

  // Extract engine lines mapped from side-to-move perspective
  const engineScoreBySan = new Map<string, { cp: number | null; mate: number | null }>();
  let bestEngineCp: number | null = null;
  let secondBestEngineCp: number | null = null;

  if (engineEval?.topLines && engineEval.topLines.length > 0) {
    const sorted = [...engineEval.topLines].sort((a, b) => a.pvIndex - b.pvIndex);
    for (let i = 0; i < sorted.length; i++) {
      const l = sorted[i];
      const cpFromSide = l.scoreCp * turnSign;
      if (i === 0) bestEngineCp = cpFromSide;
      if (i === 1) secondBestEngineCp = cpFromSide;
      if (l.moveSan) {
        engineScoreBySan.set(l.moveSan, {
          cp: cpFromSide,
          mate: l.mate !== null ? l.mate * turnSign : null,
        });
      }
    }
  }

  // Fallback best score from candidates
  const candidateCps = candidates
    .map((c) => (c.evalCp !== undefined ? c.evalCp * turnSign : null))
    .filter((v): v is number => v !== null);
  const fallbackBestCp =
    bestEngineCp ?? (candidateCps.length > 0 ? Math.max(...candidateCps) : null);

  // Sharpness factor rises with Elo (beginners scatter across legal moves; masters concentrate on theory)
  const sharpness = targetElo < 1100 ? 0.68 : targetElo < 1500 ? 0.85 : targetElo < 2000 ? 1.05 : 1.25;

  const rawProbs = candidates.map((m, idx) => {
    const baseFreq = Math.max(0.5, m.playRatePct);
    const engineInfo = engineScoreBySan.get(m.san);
    const cpSide =
      engineInfo?.cp ?? (m.evalCp !== undefined ? m.evalCp * turnSign : null);
    const cpLoss =
      cpSide !== null && fallbackBestCp !== null ? Math.max(0, fallbackBestCp - cpSide) : 25;

    // Higher Elo punishes >80cp mistakes sharply; lower Elo still plays trappy/natural lines often
    const evalMultiplier =
      targetElo >= 1900
        ? Math.exp(-cpLoss / 260)
        : targetElo >= 1400
        ? Math.exp(-cpLoss / 420)
        : Math.exp(-cpLoss / 700);

    const priorBoost = idx === 0 && targetElo >= 1700 ? 1.12 : 1;
    return Math.pow(baseFreq, sharpness) * evalMultiplier * priorBoost;
  });

  const probSum = Math.max(1e-6, rawProbs.reduce((s, v) => s + v, 0));

  return candidates.map((m, idx) => {
    const humanProbabilityPct = Number(((rawProbs[idx] / probSum) * 100).toFixed(1));
    const engineInfo = engineScoreBySan.get(m.san);
    const cpSide =
      engineInfo?.cp ?? (m.evalCp !== undefined ? m.evalCp * turnSign : null);

    // Compute subtree coverage + universal 3,865-line ECO book recognition
    let replyCoveragePct = 0;
    let replyCoverageState: 'none' | 'partial' | 'ready' = 'none';
    const bookHit = lookupOpeningAfterMove(currentFen, m.san);
    let openingLabel: string | null = bookHit?.name ?? null;
    let ecoCode: string | null = bookHit?.eco ?? null;
    let isBookMove = Boolean(bookHit);

    try {
      const childBoard = new Chess(currentFen);
      const mv = childBoard.move(m.san);
      if (mv) {
        const afterFen = childBoard.fen();
        const afterNodeId = fenToNodeId(afterFen);
        if (!openingLabel) {
          const openingAfter = lookupOpeningByFen(afterFen);
          if (openingAfter) {
            openingLabel = openingAfter.name;
            ecoCode = openingAfter.eco;
            isBookMove = true;
          }
        }

        const isCurrentUserTurn = (turn === 'w' ? 'white' : 'black') === repertoireColor;
        const childEdges = dag.getEdgesFrom(afterNodeId, repertoireId);

        if (!isCurrentUserTurn) {
          // Opponent moved -> check user's prepared reply AND one ply deeper (ChessFlare coverage metric)
          if (childEdges.length > 0) {
            replyCoverageState = 'partial';
            const userReplyEdge = childEdges[0];
            try {
              const grandBoard = new Chess(afterFen);
              const replyMove = grandBoard.move(userReplyEdge.san);
              if (replyMove) {
                const afterReplyFen = grandBoard.fen();
                const afterReplyNodeId = fenToNodeId(afterReplyFen);
                const oppNextBook =
                  (customExplorer && fenToNodeId(afterReplyFen) === fenToNodeId(currentFen)
                    ? customExplorer
                    : null) ?? getMasterBookData(afterReplyFen, chessbookBracket);

                if (oppNextBook && oppNextBook.moves.length > 0) {
                  const totalNext = Math.max(
                    1,
                    oppNextBook.moves.reduce((acc, bm) => acc + bm.white + bm.draws + bm.black, 0)
                  );
                  const grandChildren = dag.getEdgesFrom(afterReplyNodeId, repertoireId);
                  let coveredGames = 0;
                  for (const bm of oppNextBook.moves) {
                    const oppBranchEdge = grandChildren.find((e) => e.san === bm.san);
                    if (oppBranchEdge) {
                      const hasCounter =
                        dag.getEdgesFrom(oppBranchEdge.toNodeId, repertoireId).length > 0;
                      if (hasCounter) {
                        coveredGames += bm.white + bm.draws + bm.black;
                      }
                    }
                  }
                  const deepPct = Math.round((coveredGames / totalNext) * 100);
                  // First ply is already prepared (minimum 30% credit like ChessFlare screenshot), deep adds up to 100%
                  replyCoveragePct = grandChildren.length === 0 ? 30 : Math.max(30, deepPct);
                  replyCoverageState = replyCoveragePct >= 85 ? 'ready' : 'partial';
                } else {
                  replyCoveragePct = 100;
                  replyCoverageState = 'ready';
                }
              } else {
                replyCoveragePct = 100;
                replyCoverageState = 'ready';
              }
            } catch {
              replyCoveragePct = 50;
            }
          }
        } else {
          // User's own move -> check if saved in repertoire and how many opponent replies are covered
          if (m.isSavedInRepertoire) {
            const oppBook = getMasterBookData(afterFen, chessbookBracket);
            if (oppBook && oppBook.moves.length > 0) {
              const total = Math.max(
                1,
                oppBook.moves.reduce((acc, bm) => acc + bm.white + bm.draws + bm.black, 0)
              );
              let covered = 0;
              for (const bm of oppBook.moves) {
                const branch = childEdges.find((e) => e.san === bm.san);
                if (branch && dag.getEdgesFrom(branch.toNodeId, repertoireId).length > 0) {
                  covered += bm.white + bm.draws + bm.black;
                }
              }
              replyCoveragePct = Math.round((covered / total) * 100);
              replyCoverageState = replyCoveragePct >= 85 ? 'ready' : replyCoveragePct > 0 ? 'partial' : 'none';
            } else {
              replyCoveragePct = 100;
              replyCoverageState = 'ready';
            }
          }
        }
      }
    } catch {}

    const heuristic = analyzeMoveHeuristics({
      fen: currentFen,
      sanOrUci: m.san,
      rankIndex: idx,
      cpFromSide: cpSide,
      bestCpFromSide: fallbackBestCp,
      secondBestCpFromSide: secondBestEngineCp,
      mateFromSide: engineInfo?.mate ?? (m.mate !== undefined && m.mate !== null ? m.mate * turnSign : null),
      playRatePct: m.playRatePct,
    });

    return {
      ...m,
      humanProbabilityPct,
      replyCoveragePct,
      replyCoverageState,
      openingLabel,
      ecoCode,
      isBookMove,
      heuristic,
    };
  });
}

// ============================================================================
// ON-BOARD MOVE EVALUATION HEATMAP (Port of ChessFlare HeatMapEvalPlugin)
// ============================================================================

export interface HeatmapSquareTag {
  square: string;
  label: string;
  color: string;
  scorePawns: number;
}

function hslToHex(hDeg: number, sPct: number, lPct: number): string {
  const s = sPct / 100;
  const l = lPct / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hDeg % 360) / 60) % 2 - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  const hSector = (hDeg % 360) / 60;
  if (hSector >= 0 && hSector < 1) {
    [r, g, b] = [c, x, 0];
  } else if (hSector < 2) {
    [r, g, b] = [x, c, 0];
  } else if (hSector < 3) {
    [r, g, b] = [0, c, x];
  } else if (hSector < 4) {
    [r, g, b] = [0, x, c];
  } else if (hSector < 5) {
    [r, g, b] = [x, 0, c];
  } else {
    [r, g, b] = [c, 0, x];
  }

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function chessflareSmoothstepColor(minVal: number, maxVal: number): (val: number) => string {
  const span = maxVal - minVal;
  if (!Number.isFinite(span) || Math.abs(span) < 1e-6) {
    return () => hslToHex(60, 88, 46);
  }
  return (val: number) => {
    const raw = Math.max(0, Math.min(1, (val - minVal) / span));
    const smooth = raw * raw * (3 - 2 * raw);
    const s = 0.55 * Math.pow(raw, 0.72) + 0.45 * smooth;
    if (s >= 0.97) return hslToHex(120, 92, 40);
    if (s <= 0.03) return hslToHex(0, 92, 42);
    const hue = 120 * s;
    const sat = 70 + 24 * Math.pow(Math.abs(2 * s - 1), 0.85);
    const light = 35 + 8 * (1 - Math.abs(2 * s - 1));
    return hslToHex(hue, sat, light);
  };
}

function quickStaticEvalWhiteCp(boardObj: Chess): number {
  if (boardObj.isCheckmate()) {
    return boardObj.turn() === 'w' ? -29000 : 29000;
  }
  if (boardObj.isDraw()) return 0;

  let score = 0;
  const bd = boardObj.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = bd[r][c];
      if (!p) continue;
      const val = PIECE_VALUES[p.type] * 100;
      const centerBonus = r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 14 : 0;
      const devBonus =
        (p.type === 'n' || p.type === 'b') &&
        ((p.color === 'w' && r < 7) || (p.color === 'b' && r > 0))
          ? 12
          : 0;
      score += (p.color === 'w' ? 1 : -1) * (val + centerBonus + devBonus);
    }
  }
  if (boardObj.inCheck()) {
    score += boardObj.turn() === 'w' ? -35 : 35;
  }
  return score;
}

/**
 * Computes ChessFlare's on-board evaluation badges:
 * - No square selected -> shows best score for each piece (`from` square)
 * - Piece square selected -> shows destination scores (`to` squares) for all legal moves from that piece
 */
export function computeHeatmapSquares(
  fen: string,
  selectedSquare: string | null,
  engineEval?: PositionEngineEval | null,
  liveLines?: LiveEngineLine[]
): HeatmapSquareTag[] {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return [];
  }

  const legalMoves = chess.moves({ verbose: true }) as Move[];
  if (legalMoves.length === 0) return [];

  const turn = chess.turn();
  const sign = turn === 'w' ? 1 : -1;

  // Map known Stockfish 19 NNUE scores by UCI
  const sfCpByUci = new Map<string, number>();
  if (liveLines) {
    for (const l of liveLines) {
      if (l.pv[0]) sfCpByUci.set(l.pv[0], l.scoreCp);
    }
  }
  if (engineEval?.topLines) {
    for (const l of engineEval.topLines) {
      if (l.moveUci && !sfCpByUci.has(l.moveUci)) {
        sfCpByUci.set(l.moveUci, l.scoreCp);
      }
    }
  }

  const evaluated = legalMoves.map((m) => {
    const uci = `${m.from}${m.to}${m.promotion || ''}`;
    let whiteCp = sfCpByUci.get(uci);

    if (whiteCp === undefined) {
      try {
        const next = new Chess(fen);
        next.move(m);
        if (next.isCheckmate()) {
          whiteCp = turn === 'w' ? 2900 : -2900;
        } else {
          // 2-ply tactical minimax check so hanging captures don't mislead heatmap tags
          let worstAfter = quickStaticEvalWhiteCp(next);
          if (!next.isGameOver()) {
            const oppMoves = next.moves({ verbose: true }) as Move[];
            const tactical = oppMoves.filter((om) => om.captured || om.san.includes('+'));
            const sample = tactical.length > 0 ? tactical : oppMoves.slice(0, 6);
            for (const om of sample) {
              const g = new Chess(next.fen());
              g.move(om);
              const gs = quickStaticEvalWhiteCp(g);
              worstAfter = turn === 'w' ? Math.min(worstAfter, gs) : Math.max(worstAfter, gs);
            }
          }
          whiteCp = worstAfter;
        }
      } catch {
        whiteCp = 0;
      }
    }

    return {
      from: m.from as string,
      to: m.to as string,
      whiteCp,
      sideRelative: whiteCp * sign,
    };
  });

  if (selectedSquare) {
    const forSquare = evaluated.filter((e) => e.from === selectedSquare);
    if (forSquare.length > 0) {
      // If multiple promotions go to the same square, keep best one
      const bestByTo = new Map<string, (typeof forSquare)[number]>();
      for (const item of forSquare) {
        const prev = bestByTo.get(item.to);
        if (!prev || item.sideRelative > prev.sideRelative) {
          bestByTo.set(item.to, item);
        }
      }
      const list = Array.from(bestByTo.values());
      const minR = Math.min(...list.map((i) => i.sideRelative));
      const maxR = Math.max(...list.map((i) => i.sideRelative));
      const colorFn = chessflareSmoothstepColor(minR, maxR);
      return list.map((item) => {
        const pawns = item.whiteCp / 100;
        return {
          square: item.to,
          label: `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`,
          color: colorFn(item.sideRelative),
          scorePawns: pawns,
        };
      });
    }
  }

  // Group best move per origin square
  const bestByFrom = new Map<string, (typeof evaluated)[number]>();
  for (const item of evaluated) {
    const prev = bestByFrom.get(item.from);
    if (!prev || item.sideRelative > prev.sideRelative) {
      bestByFrom.set(item.from, item);
    }
  }

  const origins = Array.from(bestByFrom.values());
  const minR = Math.min(...origins.map((i) => i.sideRelative));
  const maxR = Math.max(...origins.map((i) => i.sideRelative));
  const colorFn = chessflareSmoothstepColor(minR, maxR);

  return origins.map((item) => {
    const pawns = item.whiteCp / 100;
    return {
      square: item.from,
      label: `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`,
      color: colorFn(item.sideRelative),
      scorePawns: pawns,
    };
  });
}
