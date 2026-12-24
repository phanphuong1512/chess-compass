import { Chess } from 'chess.js';

/** Lesson text written in both languages side by side, so a line and its translation change together. */
export interface Text {
  en: string;
  vi: string;
}

export interface GuidedStep {
  /** Position before the move. */
  fen: string;
  /** Said when the lesson jumps to a new position. */
  scene?: Text;
  /** The move the user plays, in SAN, and its squares. */
  san: string;
  from: string;
  to: string;
  promotion?: string;
  /** What the move is for (shown before it) and what it did (shown after it). */
  goal: Text;
  why: Text;
  /** Position after the move, then the opponent's reply and the position after that. */
  after: string;
  reply?: { san: string; from: string; to: string; fen: string };
}

export interface GuidedLesson {
  steps: GuidedStep[];
  /** The one thing to remember, shown when the line is over. */
  takeaway: Text;
}

/**
 * One row of a lesson script:
 * a move `[move, reply or '', goal en, goal vi, why en, why vi]`, or a jump `[fen, scene en, scene vi]`.
 */
export type Row = [string, string, string, string, string, string] | [string, string, string];

export interface Script {
  rows: Row[];
  takeaway: [string, string];
}

/** Plays a script from `fen`. Throws on an illegal move, which the tests rely on. */
export function buildGuide(fen: string, script: Script): GuidedLesson {
  let board = new Chess(fen);
  let scene: Text | undefined;
  const steps: GuidedStep[] = [];
  for (const row of script.rows) {
    if (row.length === 3) {
      board = new Chess(row[0]);
      scene = { en: row[1], vi: row[2] };
      continue;
    }
    const [move, reply, goalEn, goalVi, whyEn, whyVi] = row;
    const before = board.fen();
    const m = board.move(move);
    const after = board.fen();
    const r = reply ? board.move(reply) : null;
    steps.push({
      fen: before,
      scene,
      san: m.san,
      from: m.from,
      to: m.to,
      promotion: m.promotion,
      goal: { en: goalEn, vi: goalVi },
      why: { en: whyEn, vi: whyVi },
      after,
      reply: r ? { san: r.san, from: r.from, to: r.to, fen: board.fen() } : undefined,
    });
    scene = undefined;
  }
  return { steps, takeaway: { en: script.takeaway[0], vi: script.takeaway[1] } };
}

/** "3." or "3..." in front of a move played from `fen`. */
export function moveNumber(fen: string): string {
  const [, turn, , , , n] = fen.split(' ');
  return `${n}${turn === 'w' ? '.' : '...'}`;
}
