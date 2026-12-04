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
