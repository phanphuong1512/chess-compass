import { Chess } from 'chess.js';
import { normalizeFen } from './dag';

export interface ValidatedMove {
  fromFen: string;
  toFen: string;
  san: string;
  uci: string;
}

/**
 * Replays `san` from `fromFen` and returns the canonical move, or null when the
 * move is illegal, the FEN is invalid, or `toFen` (if given) is not the position
 * the move produces. Server routes use this so stored edges always describe
 * real moves.
 */
export function validateMove(fromFen: unknown, san: unknown, toFen?: unknown): ValidatedMove | null {
  if (typeof fromFen !== 'string' || typeof san !== 'string') return null;
  if (fromFen.length > 120 || san.length > 12) return null;
  try {
    const chess = new Chess(fromFen);
    const move = chess.move(san);
    if (!move) return null;
    const resultFen = chess.fen();
    if (toFen !== undefined && toFen !== null) {
      if (typeof toFen !== 'string' || normalizeFen(toFen) !== normalizeFen(resultFen)) return null;
    }
    return {
      fromFen,
      toFen: resultFen,
      san: move.san,
      uci: move.from + move.to + (move.promotion ?? ''),
    };
  } catch {
    return null;
  }
}

/**
 * Validates a batch of moves while reusing a single Chess instance across chained
 * moves (`move[i].fromFen === move[i - 1].toFen`), cutting allocations and FEN
 * re-parsing overhead on Cloudflare Workers without relaxing validation rules.
 */
export function validateMovesBatch(
  inputs: ReadonlyArray<{ fromFen?: unknown; san?: unknown; toFen?: unknown }>
): { ok: true; moves: ValidatedMove[] } | { ok: false; index: number } {
  const chess = new Chess();
  let currentFen: string | null = chess.fen();
  const out: ValidatedMove[] = new Array(inputs.length);

  for (let i = 0; i < inputs.length; i++) {
    const { fromFen, san, toFen } = inputs[i];
    if (typeof fromFen !== 'string' || typeof san !== 'string' || fromFen.length > 120 || san.length > 12) {
      return { ok: false, index: i };
    }
    try {
      if (fromFen !== currentFen) {
        chess.load(fromFen);
        currentFen = fromFen;
      }
      const move = chess.move(san);
      if (!move) {
        currentFen = null;
        return { ok: false, index: i };
      }
      const resultFen = chess.fen();
      currentFen = resultFen;
      if (toFen !== undefined && toFen !== null) {
        if (typeof toFen !== 'string' || normalizeFen(toFen) !== normalizeFen(resultFen)) {
          return { ok: false, index: i };
        }
      }
      out[i] = {
        fromFen,
        toFen: resultFen,
        san: move.san,
        uci: move.from + move.to + (move.promotion ?? ''),
      };
    } catch {
      currentFen = null;
      return { ok: false, index: i };
    }
  }

  return { ok: true, moves: out };
}
