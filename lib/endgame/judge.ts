/**
 * Pure rules of an endgame drill, modelled on how tablebase trainers judge play:
 * a move is a mistake when it lowers the theoretical result (win → draw, draw → loss),
 * the defender always plays a best move (longest resistance when lost), and a run
 * counts only when it reaches the goal with no mistake, hint or take-back.
 */
import { Chess } from 'chess.js';
import type { TbCategory, TbMove, TbPosition } from './tablebase';

export type Outcome = 'win' | 'draw' | 'loss';
export type Goal = 'win' | 'draw';
export type Color = 'w' | 'b';

const RANK: Record<Outcome, number> = { loss: 0, draw: 1, win: 2 };

/**
 * Practical result for the side to move. A "cursed" win (only wins past the 50-move
 * rule) is a draw over the board, a "blessed" loss too.
 */
export function outcomeOf(c: TbCategory): Outcome {
  if (c === 'win' || c === 'maybe-win' || c === 'syzygy-win') return 'win';
  if (c === 'loss' || c === 'maybe-loss' || c === 'syzygy-loss') return 'loss';
  return 'draw';
}

export function flip(o: Outcome): Outcome {
  return o === 'win' ? 'loss' : o === 'loss' ? 'win' : 'draw';
}

/** Result for the mover after playing `m` (the API rates it for the opponent). */
export function moveOutcome(m: TbMove): Outcome {
  if (m.checkmate) return 'win';
  if (m.stalemate || m.insufficient_material) return 'draw';
  return flip(outcomeOf(m.category));
}

export function worse(before: Outcome, after: Outcome): boolean {
  return RANK[after] < RANK[before];
}

/** Moves that keep the best result available, fastest win / longest loss first. */
export function bestMoves(pos: TbPosition): TbMove[] {
  if (pos.moves.length === 0) return [];
  const best = Math.max(...pos.moves.map((m) => RANK[moveOutcome(m)]));
  const keep = pos.moves.filter((m) => RANK[moveOutcome(m)] === best);
  return [...keep].sort((a, b) => distanceScore(a) - distanceScore(b));
}

/**
 * Lower is better for the mover. Winning: mate first, then the shortest distance to mate
 * (or to zeroing when DTM is unknown). Losing: the longest. Drawing: no preference.
 */
function distanceScore(m: TbMove): number {
  const o = moveOutcome(m);
  if (m.checkmate) return -1e9;
  const d = Math.abs(m.dtm ?? m.dtz ?? 0);
  if (o === 'win') return d;
  if (o === 'loss') return -d;
  return 0;
}

/**
 * The defender's reply: always a move that keeps its best result. When lost it resists
 * longest; when drawing it prefers moves after which the hero has no immediate
 * stalemate or bare-king draw to fall into, so the drill is not won or held by accident.
 * Ties are broken by `rand` so retries meet a varied defence.
 */
export function defenceMove(pos: TbPosition, fen: string, rand: () => number = Math.random): string | null {
  const best = bestMoves(pos);
  if (best.length === 0) return null;
  const top = best.filter((m) => distanceScore(m) === distanceScore(best[0]));
  let pool = top;
  if (moveOutcome(top[0]) === 'draw') {
    const solid = top.filter((m) => !allowsTrivialDraw(fen, m.uci));
    if (solid.length > 0) pool = solid;
  }
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))].uci;
}

function allowsTrivialDraw(fen: string, uci: string): boolean {
  const c = new Chess(fen);
  try {
    c.move(uciToMove(uci));
  } catch {
    return false;
  }
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    const trivial = c.isStalemate() || c.isInsufficientMaterial();
    c.undo();
    if (trivial) return true;
  }
  return false;
}

export function uciToMove(uci: string): { from: string; to: string; promotion?: string } {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined };
}

export type EndKind =
  | 'checkmate'
  | 'checkmated'
  | 'stalemate'
  | 'insufficient-material'
  | 'fifty-move-rule'
  | 'threefold-repetition'
  | 'move-cap'
  | 'resigned';

export interface DrillEnd {
  result: 'success' | 'failed';
  reason: EndKind;
}

/** A drill stops after this many plies; a draw goal is held, a win goal has failed. */
export const MOVE_CAP_PLIES = 160;
/** A draw is "in the bag" once the defender has played this many accurate moves in a row. */
export const HOLD_TARGET = 8;

/** Whether the game in `chess` (with `plies` played in the drill) is over, and how it went. */
export function detectEnd(chess: Chess, goal: Goal, hero: Color, plies: number): DrillEnd | null {
  if (chess.isCheckmate()) {
    return chess.turn() === hero
      ? { result: 'failed', reason: 'checkmated' }
      : { result: 'success', reason: 'checkmate' };
  }
  const halfmove = Number(chess.fen().split(' ')[4]);
  const reason: EndKind | null = chess.isStalemate()
    ? 'stalemate'
    : chess.isInsufficientMaterial()
      ? 'insufficient-material'
      : halfmove >= 100
        ? 'fifty-move-rule'
        : chess.isThreefoldRepetition()
          ? 'threefold-repetition'
          : plies >= MOVE_CAP_PLIES
            ? 'move-cap'
            : null;
  if (!reason) return null;
  return { result: goal === 'draw' ? 'success' : 'failed', reason };
}

/**
 * A win goal may be claimed once the hero has a queen or rook against a bare king:
 * the rest is a textbook mate.
 */
export function textbookWin(fen: string, hero: Color): boolean {
  const board = fen.split(' ')[0];
  const mine = [...board].filter((ch) => /[a-z]/i.test(ch) && (ch === ch.toUpperCase()) === (hero === 'w'));
  const theirs = [...board].filter((ch) => /[a-z]/i.test(ch) && (ch === ch.toUpperCase()) !== (hero === 'w'));
  const heavy = mine.some((ch) => /[qr]/i.test(ch));
  return theirs.length === 1 && heavy;
}
