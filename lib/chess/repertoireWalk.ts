import { Chess } from 'chess.js';
import { fenToNodeId, type RepertoireDAG } from './dag';

export interface RepertoireWalk {
  /** Repertoire the game followed longest; null when no repertoire reached its opening threshold (3 plies for White, 2 for Black). */
  repertoireId: string | null;
  /** Plies played inside the repertoire. */
  inBookPlies: number;
  /**
   * How the game left the repertoire: 'end' = the repertoire has no move there (nobody left it),
   * 'you' = the user played another move than prepared, 'opp' = the opponent did.
   */
  left: 'end' | 'you' | 'opp';
  /** 0-based ply where the game left the repertoire (or where it ended). */
  ply: number;
  playedSan?: string;
  /** Your prepared move at that position, when you left it. */
  preparedSan?: string;
}

/**
 * Follows a game through each of the user's repertoires of that colour and keeps the one it stayed
 * in longest. Pure: works on SAN moves and the DAG only.
 */
export function walkGameInRepertoires(
  sans: string[],
  color: 'white' | 'black',
  dag: RepertoireDAG,
  repertoireIds: string[],
  maxPlies = 60
): RepertoireWalk {
  const minPlies = color === 'white' ? 3 : 2;
  let best: RepertoireWalk = { repertoireId: null, inBookPlies: 0, left: 'end', ply: 0 };
  for (const repId of repertoireIds) {
    const walk = new Chess();
    let result: RepertoireWalk = { repertoireId: repId, inBookPlies: 0, left: 'end', ply: 0 };
    for (let ply = 0; ply < Math.min(sans.length, maxPlies); ply++) {
      result.ply = ply;
      const edges = dag.getEdgesFrom(fenToNodeId(walk.fen()), repId);
      if (edges.length === 0) {
        result.left = 'end';
        break;
      }
      const san = sans[ply];
      if (!edges.some((e) => e.san === san)) {
        const yours = (walk.turn() === 'w' ? 'white' : 'black') === color;
        result = {
          ...result,
          left: yours ? 'you' : 'opp',
          playedSan: san,
          preparedSan: yours ? edges[0].san : undefined,
        };
        break;
      }
      try {
        walk.move(san);
      } catch {
        break;
      }
      result.inBookPlies = ply + 1;
      result.ply = ply + 1;
    }
    if (result.inBookPlies >= minPlies && result.inBookPlies > best.inBookPlies) best = result;
  }
  return best;
}
