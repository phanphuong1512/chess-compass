import { englishT, tk, type Translator } from '@/lib/i18n';
import { Chess } from 'chess.js';
import type { ChessColor, ExplorerResult, RepertoireEdge } from '@/types/chess';
import { RepertoireDAG, STARTING_FEN, fenToNodeId } from './dag';
import { getMasterBookData, lookupOpeningByFen, getBookMovesForPosition } from './openings';
import type { PositionEngineEval } from './stockfish';

export interface ChessbookDepthPreset {
  id: 'starter' | 'club' | 'tournament' | 'master';
  label: string;
  sublabel: string;
  targetGames: number; // e.g., 50 means prepare for lines seen >= 1 in 50 games
  threshold: number; // 1 / targetGames
}

export const CHESSBOOK_DEPTH_PRESETS: ChessbookDepthPreset[] = [
  { id: 'starter', label: tk('1 in 20 games'), sublabel: tk('Essential basics'), targetGames: 20, threshold: 1 / 20 },
  { id: 'club', label: tk('1 in 50 games'), sublabel: tk('Club standard'), targetGames: 50, threshold: 1 / 50 },
  { id: 'tournament', label: tk('1 in 100 games'), sublabel: tk('Tournament ready'), targetGames: 100, threshold: 1 / 100 },
  { id: 'master', label: tk('1 in 200 games'), sublabel: tk('Deep mastery'), targetGames: 200, threshold: 1 / 200 },
];

export interface RatingBracketOption {
  id: string;
  label: string;
  lichessRatings: number[];
}

export const CHESSBOOK_RATING_BRACKETS: RatingBracketOption[] = [
  { id: '1000-1400', label: '1000–1400 Elo', lichessRatings: [1000, 1200, 1400] },
  { id: '1400-1600', label: '1400–1600 Elo', lichessRatings: [1400, 1600] },
  { id: '1600-1800', label: '1600–1800 Elo', lichessRatings: [1600, 1800] },
  { id: '1800-2000', label: '1800–2000 Elo', lichessRatings: [1800, 2000] },
  { id: '2000-2200', label: '2000–2200 Elo', lichessRatings: [2000, 2200] },
  { id: '2200+', label: '2200+ / Masters', lichessRatings: [2200, 2500] },
];

export interface GapPathStep {
  fromFen: string;
  toFen: string;
  san: string;
  uci: string;
}

export interface RepertoireGap {
  nodeId: string;
  fen: string;
  incidence: number; // Cumulative probability (0..1)
  expectedEveryNGames: number; // e.g. 12 => "1 in 12 games"
  movePath: GapPathStep[];
  formattedLine: string;
  lastOpponentSan: string | null;
  openingName?: string;
}

export interface RepertoireCoverageReport {
  /**
   * Share (0..100) of the games, weighted by real move frequencies, in which the repertoire has
   * an answer down to the target depth. Null when no game data was available to measure it.
   */
  coveragePercent: number | null;
  /** Share (0..100) of the walked games whose opponent moves had game data. */
  measuredPercent: number;
  gaps: RepertoireGap[];
  biggestGap: RepertoireGap | null;
  coveredPositionsCount: number;
  totalTargetPositions: number;
  nodeIncidenceMap: Map<string, number>;
}

export interface CandidateMoveRecommendation {
  san: string;
  uci: string;
  playRatePct: number;
  totalGames: number;
  whiteWinPct: number;
  drawPct: number;
  blackWinPct: number;
  expectedInNGames: number;
  evalCp?: number;
  mate?: number | null;
  isSavedInRepertoire: boolean;
  isMainLineInRepertoire: boolean;
  savedEdge?: RepertoireEdge;
  opponentResponseCovered?: boolean;
  opponentChildGapCount?: number;
  recommendationBadge?: 'Top Choice' | 'Most Popular' | 'High Winrate' | 'Saved';
  compositeScore: number;
}

function formatMovePath(steps: GapPathStep[]): string {
  if (steps.length === 0) return 'Starting Position';
  const tokens: string[] = [];
  for (let i = 0; i < steps.length; i++) {
    const moveNum = Math.floor(i / 2) + 1;
    if (i % 2 === 0) {
      tokens.push(`${moveNum}. ${steps[i].san}`);
    } else {
      tokens.push(steps[i].san);
    }
  }
  return tokens.join(' ');
}

/**
 * Chessbook Cumulative Path Incidence & Gap Finder
 * Walks the active repertoire tree from STARTING_FEN, propagating real game frequency
 * at opponent branches and checking for unprepared user positions with incidence >= 1/targetGames.
 */
export function computeRepertoireCoverage(
  dag: RepertoireDAG,
  repertoireId: string,
  repertoireColor: ChessColor,
  targetGames: number = 50,
  ratingBracket: string = '1600-1800',
  customExplorerCache?: Map<string, ExplorerResult>
): RepertoireCoverageReport {
  const threshold = 1 / Math.max(5, targetGames);
  const gaps: RepertoireGap[] = [];
  const gapSeenNodeIds = new Set<string>();
  const nodeIncidenceMap = new Map<string, number>();

  let coveredMass = 0;
  let uncoveredMass = 0;
  // Opponent positions without game data: frequencies unknown, so neither covered nor uncovered.
  let unmeasuredMass = 0;
  let coveredPositionsCount = 0;
  let totalTargetPositions = 0;

  const MAX_PLY = 20;

  // countMass=false walks a sideline only to find its gaps: the user plays their main move, so a
  // sideline's positions are not added to the share of games (no invented split between moves).
  const walk = (
    fen: string,
    incidence: number,
    path: GapPathStep[],
    visitedNodePath: Set<string>,
    countMass = true
  ) => {
    const add = (kind: 'covered' | 'uncovered' | 'unmeasured', mass: number) => {
      if (!countMass) return;
      if (kind === 'covered') coveredMass += mass;
      else if (kind === 'uncovered') uncoveredMass += mass;
      else unmeasuredMass += mass;
    };
    const nodeId = fenToNodeId(fen);
    const existingInc = nodeIncidenceMap.get(nodeId) ?? 0;
    if (incidence > existingInc) {
      nodeIncidenceMap.set(nodeId, incidence);
    }

    if (path.length >= MAX_PLY) {
      add('covered', incidence); // deeper than the report looks
      return;
    }

    let chess: Chess;
    try {
      chess = new Chess(fen);
    } catch {
      return;
    }
    if (chess.isGameOver()) {
      add('covered', incidence); // nothing left to prepare
      return;
    }

    const sideToMove: ChessColor = chess.turn() === 'w' ? 'white' : 'black';
    const repEdges = dag.getEdgesFrom(nodeId, repertoireId);

    if (sideToMove === repertoireColor) {
      if (countMass) totalTargetPositions++;
      if (repEdges.length === 0) {
        if (incidence >= threshold && !gapSeenNodeIds.has(nodeId)) {
          gapSeenNodeIds.add(nodeId);
          add('uncovered', incidence);
          const opening = lookupOpeningByFen(fen);
          gaps.push({
            nodeId,
            fen,
            incidence,
            expectedEveryNGames: Math.max(1, Math.round(1 / incidence)),
            movePath: path,
            formattedLine: formatMovePath(path),
            lastOpponentSan: path.length > 0 ? path[path.length - 1].san : null,
            openingName: opening?.name,
          });
        } else {
          // Rarer than the target depth: outside what this report measures.
          add('covered', incidence);
        }
        return;
      }

      if (countMass) coveredPositionsCount++;
      // Propagate incidence down prepared user moves (primary gets full weight, alternates capped so mass stays normalized)
      const primary = repEdges[0];
      try {
        const c = new Chess(fen);
        const res = c.move(primary.san);
        if (res) {
          const nextFen = c.fen();
          const nextId = fenToNodeId(nextFen);
          if (!visitedNodePath.has(nextId)) {
            const nextVisited = new Set(visitedNodePath);
            nextVisited.add(nextId);
            walk(
              nextFen,
              incidence,
              [...path, { fromFen: fen, toFen: nextFen, san: res.san, uci: primary.uci }],
              nextVisited,
              countMass
            );
          }
        }
      } catch {}

      // Sidelines: walked for their gaps (as often as you would meet them if you played them),
      // without adding to the share of games.
      for (let i = 1; i < repEdges.length; i++) {
        const alt = repEdges[i];
        try {
          const c = new Chess(fen);
          const res = c.move(alt.san);
          if (res) {
            const nextFen = c.fen();
            const nextId = fenToNodeId(nextFen);
            if (!visitedNodePath.has(nextId)) {
              const nextVisited = new Set(visitedNodePath);
              nextVisited.add(nextId);
              walk(
                nextFen,
                incidence,
                [...path, { fromFen: fen, toFen: nextFen, san: res.san, uci: alt.uci }],
                nextVisited,
                false
              );
            }
          }
        } catch {}
      }
      return;
    }

    // Opponent turn: use real opening book / explorer frequencies + any opponent edges in DAG
    const explorer =
      customExplorerCache?.get(nodeId) ?? getMasterBookData(fen, ratingBracket);

    const bookTotal = explorer
      ? Math.max(1, explorer.white + explorer.draws + explorer.black)
      : 0;

    interface OpponentBranch {
      san: string;
      uci: string;
      prob: number;
    }
    const branchMap = new Map<string, OpponentBranch>();

    if (explorer && explorer.moves.length > 0) {
      for (const m of explorer.moves) {
        const moveGames = m.white + m.draws + m.black;
        const prob = moveGames / bookTotal;
        if (prob > 0.002) {
          branchMap.set(m.san, { san: m.san, uci: m.uci, prob });
        }
      }
    }

    // Opponent moves saved in the repertoire but absent from the game data have no known
    // frequency, so they are not given an invented share of the games.

    if (branchMap.size === 0) {
      // No game data for this position: how often each reply comes is unknown.
      add('unmeasured', incidence);
      return;
    }

    let accountedProb = 0;
    for (const branch of branchMap.values()) {
      const childInc = incidence * branch.prob;
      accountedProb += branch.prob;

      if (childInc < threshold && !repEdges.some((e) => e.san === branch.san)) {
        // Rarer than the target depth: outside what this report measures.
        add('covered', childInc);
        continue;
      }

      try {
        const c = new Chess(fen);
        const res = c.move(branch.san);
        if (res) {
          const nextFen = c.fen();
          const nextId = fenToNodeId(nextFen);
          if (!visitedNodePath.has(nextId)) {
            const nextVisited = new Set(visitedNodePath);
            nextVisited.add(nextId);
            walk(
              nextFen,
              childInc,
              [...path, { fromFen: fen, toFen: nextFen, san: res.san, uci: branch.uci }],
              nextVisited,
              countMass
            );
          }
        }
      } catch {}
    }

    if (accountedProb < 1) {
      // Replies played in under 0.2% of games: below any target depth this report offers.
      add('covered', incidence * (1 - accountedProb));
    }
  };

  const rootVisited = new Set<string>([fenToNodeId(STARTING_FEN)]);
  walk(STARTING_FEN, 1.0, [], rootVisited);

  gaps.sort((a, b) => b.incidence - a.incidence);

  const measuredMass = coveredMass + uncoveredMass;
  const coveragePercent =
    measuredMass > 0 ? Math.min(100, Math.max(0, Math.round((coveredMass / measuredMass) * 100))) : null;
  const allMass = measuredMass + unmeasuredMass;
  const measuredPercent = allMass > 0 ? Math.round((measuredMass / allMass) * 100) : 0;

  return {
    coveragePercent,
    measuredPercent,
    gaps,
    biggestGap: gaps[0] ?? null,
    coveredPositionsCount,
    totalTargetPositions,
    nodeIncidenceMap,
  };
}

/**
 * Ranks candidate moves for the Chessbook Moves Table at the current FEN.
 */
export function rankPositionMoves(
  fen: string,
  nodeIncidence: number,
  repertoireColor: ChessColor,
  dag: RepertoireDAG,
  repertoireId: string,
  explorerData: ExplorerResult | null,
  ratingBracket: string = '1600-1800',
  engineEval?: PositionEngineEval | null
): CandidateMoveRecommendation[] {
  const nodeId = fenToNodeId(fen);
  const savedEdges = dag.getEdgesFrom(nodeId, repertoireId);
  const savedBySan = new Map<string, RepertoireEdge>();
  for (const e of savedEdges) {
    savedBySan.set(e.san, e);
  }

  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return [];
  }
  const sideToMove: ChessColor = chess.turn() === 'w' ? 'white' : 'black';
  const isUserTurn = sideToMove === repertoireColor;

  const bookData = explorerData ?? getMasterBookData(fen, ratingBracket);
  const posTotalGames = bookData
    ? Math.max(1, bookData.white + bookData.draws + bookData.black)
    : 0;

  // Map top Stockfish engine lines by SAN
  const evalBySan = new Map<string, { evalCp: number; mate: number | null }>();
  if (engineEval?.topLines) {
    for (const pv of engineEval.topLines) {
      if (pv.moveSan) {
        evalBySan.set(pv.moveSan, { evalCp: pv.scoreCp, mate: pv.mate });
      }
    }
  } else if (engineEval?.bestMoveSan) {
    evalBySan.set(engineEval.bestMoveSan, {
      evalCp: engineEval.scoreCp,
      mate: engineEval.mate ?? null,
    });
  }

  const candidateMap = new Map<string, CandidateMoveRecommendation>();

  const buildCandidate = (
    san: string,
    uci: string,
    white: number,
    draws: number,
    black: number
  ): CandidateMoveRecommendation => {
    const moveTotal = white + draws + black;
    const playRatePct =
      posTotalGames > 0 && moveTotal > 0 ? (moveTotal / posTotalGames) * 100 : 0;
    // No games means no result data: report 0 and let the UI show "—" (totalGames === 0).
    const whiteWinPct = moveTotal > 0 ? (white / moveTotal) * 100 : 0;
    const drawPct = moveTotal > 0 ? (draws / moveTotal) * 100 : 0;
    const blackWinPct = moveTotal > 0 ? (black / moveTotal) * 100 : 0;

    const savedEdge = savedBySan.get(san);
    // Unknown when the move has no games (0 = unknown, never a guessed rate).
    const moveIncidence = playRatePct > 0 ? nodeIncidence * (playRatePct / 100) : 0;
    const expectedInNGames =
      moveIncidence > 0 ? Math.max(1, Math.round(1 / Math.max(0.0005, moveIncidence))) : 0;

    // Check next position coverage when it's opponent's turn
    let opponentResponseCovered: boolean | undefined;
    // Only real Stockfish lines give an eval; no static guess.
    const evalCp = evalBySan.get(san)?.evalCp;
    const mate = evalBySan.get(san)?.mate ?? null;

    try {
      const nextChess = new Chess(fen);
      const mv = nextChess.move(san);
      if (mv) {
        const afterFen = nextChess.fen();
        const afterNodeId = fenToNodeId(afterFen);
        if (!isUserTurn) {
          opponentResponseCovered = dag.getEdgesFrom(afterNodeId, repertoireId).length > 0;
        }
      }
    } catch {}

    // Compute practical composite score for Chessbook sorting
    const userScoreRate =
      (repertoireColor === 'white' ? whiteWinPct : blackWinPct) + drawPct * 0.5;
    const evalForUserCp =
      evalCp !== undefined ? (repertoireColor === 'white' ? evalCp : -evalCp) : 0;
    const soundnessComponent = Math.max(-200, Math.min(200, evalForUserCp)) * 0.12;
    const popularityBonus = Math.min(25, playRatePct * 0.6);
    const compositeScore = userScoreRate + soundnessComponent + popularityBonus;

    return {
      san,
      uci,
      playRatePct,
      totalGames: moveTotal,
      whiteWinPct,
      drawPct,
      blackWinPct,
      expectedInNGames,
      evalCp,
      mate,
      isSavedInRepertoire: Boolean(savedEdge),
      isMainLineInRepertoire: Boolean(savedEdge && savedEdge.sortOrder === 0),
      savedEdge,
      opponentResponseCovered,
      compositeScore,
    };
  };

  // 1. Add moves from Explorer / Master Book
  if (bookData && bookData.moves.length > 0) {
    for (const m of bookData.moves.slice(0, 12)) {
      candidateMap.set(
        m.san,
        buildCandidate(m.san, m.uci, m.white, m.draws, m.black)
      );
    }
  }

  // 1b. Ensure every theoretical 3,865-line ECO book move at this position is included
  const ecoBookMoves = getBookMovesForPosition(fen);
  for (const bm of ecoBookMoves) {
    if (!candidateMap.has(bm.san)) {
      candidateMap.set(
        bm.san,
        buildCandidate(bm.san, bm.uci, bm.white, bm.draws, bm.black)
      );
    }
  }

  // 2. Ensure any move already saved in the repertoire is included even if rare
  for (const edge of savedEdges) {
    if (!candidateMap.has(edge.san)) {
      candidateMap.set(edge.san, buildCandidate(edge.san, edge.uci, 0, 0, 0));
    }
  }

  // 3. Out of book: add the moves Stockfish actually analysed (no static-eval guesses).
  for (const san of evalBySan.keys()) {
    if (candidateMap.has(san)) continue;
    try {
      const mv = new Chess(fen).move(san);
      if (mv) candidateMap.set(san, buildCandidate(san, mv.from + mv.to + (mv.promotion || ''), 0, 0, 0));
    } catch {}
  }

  const list = Array.from(candidateMap.values());

  // Sort:
  // - If user turn: Saved moves first, then highest compositeScore (or popularity if book exists)
  // - If opponent turn: Most popular opponent replies first!
  if (isUserTurn) {
    list.sort((a, b) => {
      if (a.isSavedInRepertoire !== b.isSavedInRepertoire) {
        return a.isSavedInRepertoire ? -1 : 1;
      }
      return b.compositeScore - a.compositeScore;
    });

    // Assign Chessbook badges
    let bestUnpickedAssigned = false;
    const mostPopular = [...list].sort((a, b) => b.totalGames - a.totalGames)[0];
    const highestWin = [...list]
      .filter((m) => m.totalGames >= 50)
      .sort((a, b) => {
        const wa = repertoireColor === 'white' ? a.whiteWinPct : a.blackWinPct;
        const wb = repertoireColor === 'white' ? b.whiteWinPct : b.blackWinPct;
        return wb - wa;
      })[0];

    for (const item of list) {
      if (item.isSavedInRepertoire) {
        item.recommendationBadge = 'Saved';
      } else if (!bestUnpickedAssigned) {
        item.recommendationBadge = 'Top Choice';
        bestUnpickedAssigned = true;
      } else if (mostPopular && item.san === mostPopular.san && item.playRatePct >= 15) {
        item.recommendationBadge = 'Most Popular';
      } else if (highestWin && item.san === highestWin.san) {
        item.recommendationBadge = 'High Winrate';
      }
    }
  } else {
    list.sort((a, b) => b.totalGames - a.totalGames);
  }

  return list;
}

/**
 * Clean-room PlanSentenceGenerator (modeled after Chessbook plan_sentences-HRHR-hzl.js):
 * Produces actionable middlegame strategic plans for the active position.
 */
export function generateMiddlegamePlans(
  fen: string,
  repertoireColor: ChessColor,
  t: Translator = englishT
): string[] {
  const plans: string[] = [];
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return [t('Develop pieces toward the center and castle to bring the king to safety.')];
  }

  const board = chess.board();
  const cChar = repertoireColor === 'white' ? 'w' : 'b';
  const eChar = repertoireColor === 'white' ? 'b' : 'w';

  let myKingsideCastled = false;
  let myQueensideCastled = false;
  let myKingPos: { r: number; c: number } | null = null;
  const myPawnsByFile = new Set<number>();
  const enemyPawnsByFile = new Set<number>();
  let hasFianchettoG = false;
  let hasFianchettoB = false;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.type === 'k' && p.color === cChar) {
        myKingPos = { r, c };
      }
      if (p.type === 'p') {
        if (p.color === cChar) myPawnsByFile.add(c);
        else enemyPawnsByFile.add(c);
      }
      if (p.type === 'b' && p.color === cChar) {
        if ((cChar === 'w' && r === 6 && c === 6) || (cChar === 'b' && r === 1 && c === 6)) {
          hasFianchettoG = true;
        }
        if ((cChar === 'w' && r === 6 && c === 1) || (cChar === 'b' && r === 1 && c === 1)) {
          hasFianchettoB = true;
        }
      }
    }
  }

  if (myKingPos) {
    const backRank = cChar === 'w' ? 7 : 0;
    if (myKingPos.r === backRank && myKingPos.c >= 6) myKingsideCastled = true;
    else if (myKingPos.r === backRank && myKingPos.c <= 2) myQueensideCastled = true;
  }

  // 1. King safety & castling plan
  if (!myKingsideCastled && !myQueensideCastled) {
    if (hasFianchettoG) {
      plans.push('Complete kingside fianchetto harmony and castle O-O so your bishop radiates pressure across the center.');
    } else {
      plans.push('Prioritize king safety: finish minor piece development and prepare to castle before launching flank actions.');
    }
  } else if (myKingsideCastled) {
    plans.push('King is tucked safely on the kingside — coordinate rooks onto central/semi-open files (e- or d-file).');
  } else if (myQueensideCastled) {
    plans.push('Opposite-side/queenside castling calls for fast kingside pawn expansion (g4-h4 / g5-h5) and keeping the b-file shielded.');
  }

  // 2. Open / semi-open file identification
  const fileNames = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const semiOpenForMe = [2, 3, 4, 5].filter(
    (f) => !myPawnsByFile.has(f) && enemyPawnsByFile.has(f)
  );
  const fullyOpenFiles = [2, 3, 4, 5].filter(
    (f) => !myPawnsByFile.has(f) && !enemyPawnsByFile.has(f)
  );

  if (fullyOpenFiles.length > 0) {
    plans.push(
      t('Contest the open {files} with heavy pieces (rooks/queen) for active counterplay.', {
        files: fullyOpenFiles.map((f) => t('{file}-file', { file: fileNames[f] })).join(t(' and ')),
      })
    );
  } else if (semiOpenForMe.length > 0) {
    plans.push(
      t('Target the semi-open {files} with rooks and prepare a minority or central break.', {
        files: semiOpenForMe.map((f) => t('{file}-file', { file: fileNames[f] })).join(', '),
      })
    );
  }

  // 3. Structure-specific breaks
  const opening = lookupOpeningByFen(fen);
  const opName = opening?.name.toLowerCase() ?? '';

  if (opName.includes('sicilian')) {
    plans.push(
      repertoireColor === 'black'
        ? t('Look for queenside expansion (...a6/...b5) and the thematic ...d5 central counter-strike when safe.')
        : t('Control the weak d5-outpost with knights/bishops and generate kingside attacking chances with f3/f4 or g4.')
    );
  } else if (opName.includes('caro-kann') || opName.includes('french')) {
    plans.push(
      repertoireColor === 'black'
        ? t('Challenge the White center at the base of the pawn chain with ...c5 and undermine d4 with ...Nc6/...Qb6.')
        : t('Keep a space bind in the center, guard d4 solidly, and play for a kingside clamp (f4-f5 or h4-h5).')
    );
  } else if (opName.includes('catalan') || opName.includes('gambit') || opName.includes('slav')) {
    plans.push(
      repertoireColor === 'white'
        ? t('Press along the long light-squared diagonal (g2-a8) and look for e4 central expansion once pieces are coordinated.')
        : t('Neutralize White’s queenside pressure with ...c5 or ...dxc4 followed by active piece development toward e5.')
    );
  } else if (opName.includes("king's indian") || opName.includes('grünfeld')) {
    plans.push(
      repertoireColor === 'black'
        ? t('Time the central ...e5 or ...c5 break carefully and mobilize kingside pieces with ...f5 if the center locks.')
        : t('Claim queenside space (c4-c5, b4) and penetrate on the c-file before Black’s kingside storm gains tempo.')
    );
  } else if (hasFianchettoB) {
    plans.push('Use your queenside fianchetto bishop to target central dark squares (e5/d4) and support queenside breaks.');
  }

  return plans.slice(0, 4);
}

/**
 * Automatically fills top repertoire gaps up to `targetGames` threshold using Explorer/Book + soundness checks.
 */
export function computeAutoFillMoves(
  dag: RepertoireDAG,
  repertoireId: string,
  repertoireColor: ChessColor,
  targetGames: number = 50,
  ratingBracket: string = '1600-1800',
  maxMovesToAdd: number = 20
): Array<{ fromFen: string; toFen: string; san: string; uci: string }> {
  // Clone DAG in memory so we can simulate step-by-step coverage gains without mutating React state prematurely
  const simDag = new RepertoireDAG(dag.getAllNodes(), dag.getAllEdges());
  const movesToAdd: Array<{ fromFen: string; toFen: string; san: string; uci: string }> = [];
  const addedEdgeKeys = new Set<string>();

  const recordSimMove = (fromFen: string, san: string): string | null => {
    try {
      const c = new Chess(fromFen);
      const res = c.move(san);
      if (!res) return null;
      const toFen = c.fen();
      const key = `${fenToNodeId(fromFen)}|${res.san}`;
      if (!addedEdgeKeys.has(key)) {
        const alreadyExists = simDag
          .getEdgesFrom(fenToNodeId(fromFen), repertoireId)
          .some((e) => e.san === res.san);
        simDag.addMove(fromFen, res.san, repertoireId);
        if (!alreadyExists) {
          addedEdgeKeys.add(key);
          movesToAdd.push({
            fromFen,
            toFen,
            san: res.san,
            uci: res.from + res.to + (res.promotion || ''),
          });
        }
      }
      return toFen;
    } catch {
      return null;
    }
  };

  let safety = 0;
  let userMovesAdded = 0;
  const totalCeiling = maxMovesToAdd * 4;
  while (userMovesAdded < maxMovesToAdd && movesToAdd.length < totalCeiling && safety < 60) {
    safety++;
    const report = computeRepertoireCoverage(
      simDag,
      repertoireId,
      repertoireColor,
      targetGames,
      ratingBracket
    );
    const gap = report.biggestGap;
    if (!gap) break;

    // 1. Ensure path leading to gap has opponent/parent moves recorded in simDag
    for (const step of gap.movePath) {
      if (movesToAdd.length >= totalCeiling) break;
      recordSimMove(step.fromFen, step.san);
    }
    if (movesToAdd.length >= totalCeiling) break;

    // 2. Pick best sound user move at gap.fen
    const ranked = rankPositionMoves(
      gap.fen,
      gap.incidence,
      repertoireColor,
      simDag,
      repertoireId,
      null,
      ratingBracket,
      null
    );
    // Only moves with real games behind them; without data nothing is guessed.
    const bestCandidate = ranked.find((c) => c.totalGames > 0);
    if (!bestCandidate) break;

    const beforeCount = movesToAdd.length;
    const afterUserFen = recordSimMove(gap.fen, bestCandidate.san);
    if (!afterUserFen) break;
    if (movesToAdd.length > beforeCount) {
      userMovesAdded++;
    }

    // 3. Also record top 1-2 opponent book replies after user's move if common enough
    const afterBook = getMasterBookData(afterUserFen, ratingBracket);
    if (afterBook && afterBook.moves.length > 0 && movesToAdd.length < totalCeiling) {
      const total = Math.max(1, afterBook.white + afterBook.draws + afterBook.black);
      const threshold = 1 / Math.max(5, targetGames);
      for (const oppM of afterBook.moves.slice(0, 2)) {
        if (movesToAdd.length >= totalCeiling) break;
        const share = (oppM.white + oppM.draws + oppM.black) / total;
        if (gap.incidence * share >= threshold * 0.7) {
          recordSimMove(afterUserFen, oppM.san);
        }
      }
    }
  }

  return movesToAdd;
}

/** "62%" or "—" when there was no game data; for every place that shows coverage. */
export function formatCoverage(report: Pick<RepertoireCoverageReport, 'coveragePercent'>): string {
  return report.coveragePercent === null ? '—' : `${report.coveragePercent}%`;
}

/** " (measured on 72% of games)" when part of the games had no data, else "". */
export function coverageScope(
  report: Pick<RepertoireCoverageReport, 'coveragePercent' | 'measuredPercent'>,
  t: Translator = englishT
): string {
  return report.coveragePercent !== null && report.measuredPercent < 100
    ? t(' (measured on {pct}% of games)', { pct: report.measuredPercent })
    : '';
}

/** Tooltip explaining what the coverage number is based on. */
export function coverageTitle(
  report: Pick<RepertoireCoverageReport, 'coveragePercent' | 'measuredPercent'>,
  t: Translator = englishT
): string {
  if (report.coveragePercent === null) return t('No game data for these positions, so coverage cannot be measured.');
  return report.measuredPercent < 100
    ? t('Measured on the {pct}% of games that have opening data; the rest is unknown.', { pct: report.measuredPercent })
    : t('Share of games, by real move frequencies, that your repertoire answers.');
}
