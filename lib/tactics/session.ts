import { Chess } from 'chess.js';
import type { TacticExercise } from './types';

export interface PlayedUci {
  fen: string;
  san: string;
  from: string;
  to: string;
}

/** Play a single UCI move on `fen`, returning the resulting FEN, SAN, and squares. */
export function playUci(fen: string, uci: string): PlayedUci {
  const c = new Chess(fen);
  const m = c.move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci[4] as 'q' | 'r' | 'b' | 'n' | undefined,
  });
  return { fen: c.fen(), san: m.san, from: m.from, to: m.to };
}

/** Convert an exercise solution (UCI array) into SAN notation from `fen`. */
export function solutionToSan(fen: string, solution: string[]): string[] {
  const out: string[] = [];
  let currentFen = fen;
  for (const uci of solution) {
    const played = playUci(currentFen, uci);
    out.push(played.san);
    currentFen = played.fen;
  }
  return out;
}

export type TacticStep =
  | { kind: 'wrong' }
  | { kind: 'continue'; reply: string; next: number }
  | { kind: 'solved' };

/**
 * Check the solver's move at solution index `at` (always even).
 * Matches `solution[at]`, `altFirstMoves` (on 1-ply exercises at `at === 0`),
 * or any legal checkmate on the final move.
 */
export function checkTacticMove(
  exercise: TacticExercise,
  fenBefore: string,
  at: number,
  uci: string
): TacticStep {
  const expected = exercise.solution[at];
  if (!expected) return { kind: 'wrong' };

  const isLast = at >= exercise.solution.length - 1;
  let ok =
    uci === expected ||
    (at === 0 && exercise.solution.length === 1 && (exercise.altFirstMoves?.includes(uci) ?? false));

  if (!ok && isLast) {
    const c = new Chess(fenBefore);
    try {
      c.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] as 'q' | 'r' | 'b' | 'n' | undefined,
      });
      ok = c.isCheckmate();
    } catch {
      ok = false;
    }
  }

  if (!ok) return { kind: 'wrong' };
  if (isLast) return { kind: 'solved' };
  return { kind: 'continue', reply: exercise.solution[at + 1], next: at + 2 };
}
