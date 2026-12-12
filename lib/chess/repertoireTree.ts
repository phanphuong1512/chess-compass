import { Chess } from 'chess.js';
import type { RepertoireEdge } from '@/types/chess';
import { RepertoireDAG, fenToNodeId, STARTING_FEN } from './dag';
import { lookupOpeningByFen } from './openings';
import { formatMoves } from './chapterTree';

export interface LineMove {
  fromFen: string;
  toFen: string;
  san: string;
  uci: string;
  moveNumber: number;
  isWhite: boolean;
}

export interface RepertoireLine {
  id: string;
  title: string;
  moves: LineMove[];
  formattedMoves: string;
  nodeIds: string[];
  isMainLine: boolean;
  leafNodeId: string;
  eco?: string;
  openingName?: string;
}

/** Plies played before `fen`, from its full-move number and side to move. */
function pliesBefore(fen: string): number {
  const [, turn, , , , full] = fen.split(' ');
  const fullMove = Number(full);
  return ((Number.isFinite(fullMove) && fullMove > 0 ? fullMove : 1) - 1) * 2 + (turn === 'b' ? 1 : 0);
}

/** "6...g6" / "2.c3" for one move. */
function moveLabel(m: LineMove): string {
  return `${m.moveNumber}${m.isWhite ? '.' : '...'}${m.san}`;
}

/** The deepest named opening the line passes through. */
function deepestOpening(moves: LineMove[]): { eco: string; name: string } | null {
  for (let i = moves.length - 1; i >= 0; i--) {
    const hit = lookupOpeningByFen(moves[i].toFen);
    if (hit) return hit;
  }
  return null;
}

/**
 * Every line of a repertoire, root to leaf, in the order its moves are sorted (the first line is
 * the main line). A line is named after the opening it reaches and the move where it leaves the
 * lines before it.
 */
export function extractRepertoireLines(
  dag: RepertoireDAG,
  repertoireId: string,
  rootFen = STARTING_FEN
): RepertoireLine[] {
  const rootNodeId = fenToNodeId(rootFen);
  const startPly = pliesBefore(rootFen);
  const lines: RepertoireLine[] = [];

  // The path being walked, kept as parallel stacks (pushed on the way down, popped on the way up).
  const moves: LineMove[] = [];
  const nodeIds: string[] = [rootNodeId];
  /** Index in `moves` of each move that is not its position's first choice. */
  const forks: number[] = [];
  const onPath = new Set<string>([rootNodeId]);

  const finishLine = (leafNodeId: string) => {
    const opening = deepestOpening(moves);
    const isMainLine = lines.length === 0;
    const fork = forks.length ? moves[forks[forks.length - 1]] : null;
    let title = 'Main Line';
    if (!isMainLine) {
      if (fork) title = opening ? `${opening.name} (${moveLabel(fork)})` : `Line after ${moveLabel(fork)}`;
      else title = opening?.name ?? `Line with ${moveLabel(moves[moves.length - 1])}`;
    }
    lines.push({
      id: `line_${lines.length + 1}`,
      title,
      moves: [...moves],
      formattedMoves: formatMoves(moves, startPly),
      nodeIds: [...nodeIds],
      isMainLine,
      leafNodeId,
      eco: opening?.eco,
      openingName: opening?.name,
    });
  };

  const walk = (nodeId: string, fen: string) => {
    const edges = dag
      .getEdgesFrom(nodeId)
      .filter((e: RepertoireEdge) => !repertoireId || e.repertoireId === repertoireId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (edges.length === 0) {
      if (moves.length > 0) finishLine(nodeId);
      return;
    }
    edges.forEach((edge, i) => {
      if (onPath.has(edge.toNodeId)) return; // a transposition back into the path
      let played;
      const board = new Chess(fen);
      try {
        played = board.move(edge.san);
      } catch {
        return;
      }
      const ply = startPly + moves.length;
      moves.push({
        fromFen: fen,
        toFen: board.fen(),
        san: edge.san,
        uci: edge.uci,
        moveNumber: Math.floor(ply / 2) + 1,
        isWhite: played.color === 'w',
      });
      nodeIds.push(edge.toNodeId);
      onPath.add(edge.toNodeId);
      if (i > 0) forks.push(moves.length - 1);

      walk(edge.toNodeId, board.fen());

      if (i > 0) forks.pop();
      onPath.delete(edge.toNodeId);
      nodeIds.pop();
      moves.pop();
    });
  };

  walk(rootNodeId, rootFen);
  return lines;
}
