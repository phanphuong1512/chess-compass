import { Chess } from 'chess.js';
import type {
  DeviationReport,
  ImportedGame,
  Repertoire,
  ChessColor,
  DeviationEventType,
  DeviationEngineCategory,
  GameDeviationSummary,
} from '@/types/chess';
import { RepertoireDAG, fenToNodeId, STARTING_FEN } from './dag';
import { evaluateFenWithStockfish, type PositionEngineEval } from './stockfish';
import { cpOf, judgeMove, type WhiteEval } from './lichessModel';

function whiteEval(e: PositionEngineEval): WhiteEval {
  if (e.mate !== null && e.mate !== undefined) {
    // Mate on the board (mate 0): the side that just moved has won.
    if (e.mate === 0) return { cp: null, mate: e.scoreCp > 0 ? 1 : -1 };
    return { cp: null, mate: e.mate };
  }
  return { cp: e.scoreCp, mate: null };
}

/**
 * How much the deviating move cost, from the mover's side: the engine score of the position
 * before (best play) minus the score after the move that was played, capped like Lichess, and
 * the Lichess judgement for that drop. Null when no engine answered; never a guessed number.
 */
export async function judgeDeviation(
  fenBefore: string,
  fenAfter: string,
  mover: 'w' | 'b'
): Promise<{ loss: number | null; category: DeviationEngineCategory | null }> {
  try {
    const [b, a] = await Promise.all([evaluateFenWithStockfish(fenBefore), evaluateFenWithStockfish(fenAfter)]);
    const before = whiteEval(b);
    const after = whiteEval(a);
    const cb = cpOf(before);
    const ca = cpOf(after);
    const sign = mover === 'w' ? 1 : -1;
    const loss = cb === null || ca === null ? null : Math.max(0, sign * (cb - ca));
    return { loss, category: judgeMove(before, after, mover) ?? 'ok' };
  } catch {
    return { loss: null, category: null };
  }
}

export const EVENT_TYPE_SEVERITY: Record<DeviationEventType, number> = {
  ok: 0,
  deviation: 1,
  error: 2,
};

export const ENGINE_CATEGORY_SEVERITY: Record<DeviationEngineCategory, number> = {
  ok: 0,
  inaccuracy: 1,
  mistake: 2,
  blunder: 3,
};

export function compareDeviationSeverity(a: DeviationReport, b: DeviationReport): boolean {
  const evA = a.eventType ? EVENT_TYPE_SEVERITY[a.eventType] : 0;
  const evB = b.eventType ? EVENT_TYPE_SEVERITY[b.eventType] : 0;
  if (evA !== evB) return evA > evB;
  const engA = a.engineCategory ? ENGINE_CATEGORY_SEVERITY[a.engineCategory] : -1;
  const engB = b.engineCategory ? ENGINE_CATEGORY_SEVERITY[b.engineCategory] : -1;
  return engA > engB;
}

/**
 * Aggregates game-level deviations matching ChessAtlas's useDeviationsByGame reducer
 */
export function aggregateGameDeviations(
  deviations: DeviationReport[]
): Map<string, GameDeviationSummary> {
  const map = new Map<string, GameDeviationSummary>();
  for (const dev of deviations) {
    if (!map.has(dev.gameId)) {
      map.set(dev.gameId, {
        worst: 'ok',
        worstCategory: null,
        count: 0,
        primary: null,
        otherCourseNames: [],
        worstDeviation: null,
        worstDrillable: null,
        hasDrilled: false,
      });
    }
    const summary = map.get(dev.gameId)!;
    summary.count++;
    if (!summary.worstDeviation || compareDeviationSeverity(dev, summary.worstDeviation)) {
      summary.worstDeviation = dev;
    }
    const evType = dev.eventType || 'deviation';
    if (EVENT_TYPE_SEVERITY[evType] > EVENT_TYPE_SEVERITY[summary.worst]) {
      summary.worst = evType;
    }
    if (dev.engineCategory) {
      const curCat = summary.worstCategory ? ENGINE_CATEGORY_SEVERITY[summary.worstCategory] : -1;
      const newCat = ENGINE_CATEGORY_SEVERITY[dev.engineCategory];
      if (newCat > curCat) {
        summary.worstCategory = dev.engineCategory;
      }
    }
    if (dev.drillable && (!summary.worstDrillable || compareDeviationSeverity(dev, summary.worstDrillable))) {
      summary.worstDrillable = dev;
    }
    if (dev.drilled || dev.addedToTraining) {
      summary.hasDrilled = true;
    }
    if (dev.repertoireId) {
      const repName = dev.courseName || 'Repertoire';
      if (summary.primary) {
        if (dev.repertoireId !== summary.primary.courseId && !summary.otherCourseNames.includes(repName)) {
          summary.otherCourseNames.push(repName);
        }
      } else {
        summary.primary = {
          courseId: dev.repertoireId,
          courseName: repName,
          chapterName: dev.chapterName ?? null,
        };
      }
    }
  }
  return map;
}

export interface AnalysisSummary {
  totalAnalyzed: number;
  playerDeviations: number;
  opponentDeviations: number;
  deviations: DeviationReport[];
  byGameId: Map<string, GameDeviationSummary>;
}

/**
 * Traverses real games ply-by-ply against the Repertoire DAG
 * to identify exact player mistakes and opponent novelties.
 */
export async function detectDeviations(
  games: ImportedGame[],
  dag: RepertoireDAG,
  username: string,
  repertoire: Repertoire,
  options: { maxGames?: number; evaluate?: boolean } = {}
): Promise<AnalysisSummary> {
  const maxGames = options.maxGames ?? 40;
  const shouldEvaluate = options.evaluate ?? true;
  const cleanUsername = username.trim().toLowerCase();
  const deviations: DeviationReport[] = [];

  let playerDeviationsCount = 0;
  let opponentDeviationsCount = 0;
  let totalAnalyzed = 0;

  for (const game of games.slice(0, maxGames)) {
    if (!game.pgn && !game.id) continue;

    // The user's side, by exact username (a substring would match other accounts).
    const isWhite = game.white.trim().toLowerCase() === cleanUsername;
    const isBlack = game.black.trim().toLowerCase() === cleanUsername;
    if (isWhite === isBlack) continue;
    const playerColor: ChessColor = isWhite ? 'white' : 'black';

    // Only inspect games matching repertoire orientation
    if (playerColor !== repertoire.color) {
      continue;
    }

    totalAnalyzed++;

    try {
      const chess = new Chess();
      // Handle both raw PGN and move strings
      try {
        chess.loadPgn(game.pgn);
      } catch {
        continue;
      }

      const moveHistory = chess.history({ verbose: true });
      const walkChess = new Chess();

      for (let ply = 0; ply < moveHistory.length; ply++) {
        const move = moveHistory[ply];
        const currentFen = walkChess.fen();
        const nodeId = fenToNodeId(currentFen);

        const node = dag.getNode(nodeId);
        if (!node) {
          // Repertoire did not reach this position
          break;
        }

        // Get prepared moves in the active repertoire from this position
        const repEdges = dag
          .getEdgesFrom(nodeId)
          .filter((e) => e.repertoireId === repertoire.id);

        const isPlayerTurn =
          (playerColor === 'white' && walkChess.turn() === 'w') ||
          (playerColor === 'black' && walkChess.turn() === 'b');

        if (isPlayerTurn) {
          // It was player's turn to play
          const isPrepared = repEdges.some((e) => e.san === move.san);

          if (!isPrepared && repEdges.length > 0) {
            // Player DEVIATED from prepared repertoire!
            const preparedMove = repEdges[0].san;
            let centipawnLoss: number | undefined;
            let engineCategory: DeviationEngineCategory | null = null;

            if (shouldEvaluate) {
              const after = new Chess(currentFen);
              after.move(move.san);
              const judged = await judgeDeviation(currentFen, after.fen(), walkChess.turn());
              centipawnLoss = judged.loss ?? undefined;
              engineCategory = judged.category;
            }
            const eventType: DeviationEventType =
              engineCategory === null || engineCategory === 'ok' ? 'deviation' : 'error';

            deviations.push({
              gameId: game.id,
              platform: game.platform,
              playerUsername: username,
              playerColor,
              deviationPly: ply + 1,
              playedMove: move.san,
              preparedMove,
              positionFen: currentFen,
              centipawnLoss,
              isOpponentDeviation: false,
              repertoireId: repertoire.id,
              courseName: repertoire.name,
              eventType,
              engineCategory,
              drillable: true,
              drilled: false,
              addedToTraining: false,
              createdAt: Date.now(),
            });

            playerDeviationsCount++;
            break; // Stop traversing this game after first deviation
          }
        } else {
          // It was opponent's turn to play
          const isHandledByRepertoire = repEdges.some((e) => e.san === move.san);

          if (!isHandledByRepertoire && repEdges.length > 0) {
            // Opponent played a move not yet in the repertoire (novelty / blind spot)
            deviations.push({
              gameId: game.id,
              platform: game.platform,
              playerUsername: username,
              playerColor,
              deviationPly: ply + 1,
              playedMove: move.san,
              preparedMove: null,
              positionFen: currentFen,
              isOpponentDeviation: true,
              repertoireId: repertoire.id,
              courseName: repertoire.name,
              eventType: 'deviation',
              // The opponent's move is not judged here.
              engineCategory: null,
              drillable: true,
              drilled: false,
              addedToTraining: false,
              createdAt: Date.now(),
            });

            opponentDeviationsCount++;
            break; // Stop traversing this game after opponent novelty
          }
        }

        // Apply move to board
        walkChess.move(move);
      }
    } catch {
      // Continue to next game on parse error
    }
  }

  const byGameId = aggregateGameDeviations(deviations);

  return {
    totalAnalyzed,
    playerDeviations: playerDeviationsCount,
    opponentDeviations: opponentDeviationsCount,
    deviations,
    byGameId,
  };
}
