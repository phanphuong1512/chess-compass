/**
 * One run of an endgame drill. The hero plays toward the goal; the tablebase judges
 * each move and answers with a best defence. A move that lowers the result is not
 * played: the run reports it, and the hero either retries or forces it ("play it out").
 */
import { Chess } from 'chess.js';
import type { EndgamePosition } from './catalog';
import {
  HOLD_TARGET,
  bestMoves,
  defenceMove,
  detectEnd,
  moveOutcome,
  outcomeOf,
  textbookWin,
  uciToMove,
  worse,
  type Color,
  type DrillEnd,
  type Outcome,
} from './judge';
import type { TbPosition } from './tablebase';
import type { RunResult } from './progress';

export type Probe = (fen: string) => Promise<TbPosition>;

export interface PlayedMove {
  uci: string;
  san: string;
  by: 'hero' | 'defence';
}

export type HeroMoveResult =
  | { kind: 'illegal' }
  | { kind: 'mistake'; before: Outcome; after: Outcome; keeping: string[] }
  | { kind: 'continue'; reply: PlayedMove }
  | { kind: 'ended'; end: DrillEnd };

export class DrillSession {
  readonly position: EndgamePosition;
  readonly hero: Color;
  private chess: Chess;
  private probe: Probe;
  private rand: () => number;
  moves: PlayedMove[] = [];
  /** Mistakes shown (retried or forced). */
  mistakes = 0;
  /** A mistake was played on the board: the goal is no longer reachable with best play. */
  spoilCommitted = false;
  hints = 0;
  takeBacks = 0;
  /** Consecutive accurate moves in a draw drill. */
  holdStreak = 0;
  private streakBefore: number[] = [];
  end: DrillEnd | null = null;
  /** The hero took the draw or the textbook win early. */
  claimed = false;

  constructor(position: EndgamePosition, probe: Probe, rand: () => number = Math.random) {
    this.position = position;
    this.chess = new Chess(position.fen);
    this.hero = this.chess.turn();
    this.probe = probe;
    this.rand = rand;
  }

  get fen(): string {
    return this.chess.fen();
  }

  get lastMove(): { from: string; to: string } | null {
    const m = this.moves[this.moves.length - 1];
    return m ? { from: m.uci.slice(0, 2), to: m.uci.slice(2, 4) } : null;
  }

  get heroToMove(): boolean {
    return !this.end && this.chess.turn() === this.hero;
  }

  /** Full moves played by the hero. */
  get heroMoveCount(): number {
    return this.moves.filter((m) => m.by === 'hero').length;
  }

  /** The textbook win (queen or rook against a bare king) can be taken without mating. */
  get claimableWin(): boolean {
    return !this.end && this.position.goal === 'win' && !this.spoilCommitted && textbookWin(this.fen, this.hero);
  }

  /** The draw is in the bag after HOLD_TARGET accurate defensive moves. */
  get claimableDraw(): boolean {
    return !this.end && this.position.goal === 'draw' && !this.spoilCommitted && this.holdStreak >= HOLD_TARGET;
  }

  /** The hero gives up: the run counts as failed. */
  resign(): void {
    if (!this.end) this.end = { result: 'failed', reason: 'resigned' };
  }

  claim(): boolean {
    if (!this.claimableWin && !this.claimableDraw) return false;
    this.claimed = true;
    this.end = { result: 'success', reason: this.position.goal === 'win' ? 'checkmate' : 'threefold-repetition' };
    return true;
  }

  /** How the run counts for mastery once it has ended. */
  result(): RunResult | null {
    if (!this.end) return null;
    if (this.end.result === 'failed') return 'failed';
    return this.mistakes === 0 && this.hints === 0 && this.takeBacks === 0 ? 'clean' : 'assisted';
  }

  /** The hero's current standing with best play, from the tablebase. */
  async standing(): Promise<Outcome> {
    const pos = await this.probe(this.fen);
    const o = outcomeOf(pos.category);
    return this.chess.turn() === this.hero ? o : o === 'win' ? 'loss' : o === 'loss' ? 'win' : 'draw';
  }

  /** Moves that keep the best result here, best first. Counts as a hint. */
  async hint(): Promise<string[]> {
    const pos = await this.probe(this.fen);
    this.hints += 1;
    return bestMoves(pos).map((m) => m.uci);
  }

  async heroMove(uci: string, opts: { force?: boolean } = {}): Promise<HeroMoveResult> {
    if (!this.heroToMove) return { kind: 'illegal' };
    const legal = this.chess.moves({ verbose: true }).find((m) => m.from + m.to + (m.promotion ?? '') === uci);
    if (!legal) return { kind: 'illegal' };

    const pos = await this.probe(this.fen);
    const before = outcomeOf(pos.category);
    const tbMove = pos.moves.find((m) => m.uci === uci);
    const after = tbMove ? moveOutcome(tbMove) : before;
    const mistake = worse(before, after);
    if (mistake && !opts.force) {
      this.mistakes += 1;
      const keeping = bestMoves(pos)
        .filter((m) => moveOutcome(m) === before)
        .map((m) => m.uci);
      return { kind: 'mistake', before, after, keeping };
    }
    if (mistake) this.spoilCommitted = true;

    const played = this.chess.move(uciToMove(uci));
    this.moves.push({ uci, san: played.san, by: 'hero' });
    this.streakBefore.push(this.holdStreak);
    if (this.position.goal === 'draw') this.holdStreak = mistake ? 0 : this.holdStreak + 1;

    const endAfterHero = detectEnd(this.chess, this.position.goal, this.hero, this.moves.length);
    if (endAfterHero) {
      this.end = endAfterHero;
      return { kind: 'ended', end: endAfterHero };
    }

    const replyPos = await this.probe(this.fen);
    const replyUci = defenceMove(replyPos, this.fen, this.rand);
    if (!replyUci) throw new Error('No defence move');
    const reply = this.chess.move(uciToMove(replyUci));
    const replyMove: PlayedMove = { uci: replyUci, san: reply.san, by: 'defence' };
    this.moves.push(replyMove);

    const endAfterReply = detectEnd(this.chess, this.position.goal, this.hero, this.moves.length);
    if (endAfterReply) {
      this.end = endAfterReply;
      return { kind: 'ended', end: endAfterReply };
    }
    return { kind: 'continue', reply: replyMove };
  }

  /** Undo the hero's last move and the reply to it. Counts against a clean run. */
  takeBack(): boolean {
    if (this.end && !this.claimed) this.end = null;
    if (this.moves.length === 0 || this.claimed) return false;
    const plies = this.moves[this.moves.length - 1].by === 'defence' ? 2 : 1;
    for (let i = 0; i < plies; i++) {
      this.chess.undo();
      this.moves.pop();
    }
    this.holdStreak = this.streakBefore.pop() ?? 0;
    this.takeBacks += 1;
    this.spoilCommitted = false;
    return true;
  }
}
