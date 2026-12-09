/**
 * Lichess Syzygy tablebase (up to 7 pieces), the "perfect opponent" of endgame drills.
 * Categories in the API are from the side to move: in `moves[]` that is the side to
 * move *after* the move, so the mover's result is the opposite.
 */
export type TbCategory =
  | 'win'
  | 'loss'
  | 'draw'
  | 'cursed-win'
  | 'blessed-loss'
  | 'maybe-win'
  | 'maybe-loss'
  | 'syzygy-win'
  | 'syzygy-loss'
  | 'unknown';

export interface TbMove {
  uci: string;
  san: string;
  category: TbCategory;
  dtz: number | null;
  dtm: number | null;
  checkmate: boolean;
  stalemate: boolean;
  insufficient_material: boolean;
}

export interface TbPosition {
  category: TbCategory;
  dtz: number | null;
  dtm: number | null;
  checkmate: boolean;
  stalemate: boolean;
  insufficient_material: boolean;
  moves: TbMove[];
}

export const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';
export const MAX_TABLEBASE_PIECES = 7;

export function pieceCount(fen: string): number {
  return (fen.split(' ')[0].match(/[prnbqk]/gi) ?? []).length;
}

export class TablebaseUnavailableError extends Error {
  constructor(message = 'Tablebase unavailable') {
    super(message);
    this.name = 'TablebaseUnavailableError';
  }
}

function isTbPosition(v: unknown): v is TbPosition {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.category === 'string' && Array.isArray(o.moves);
}

const cache = new Map<string, Promise<TbPosition>>();

/** Probe a position. Cached per FEN (without move counters); throws TablebaseUnavailableError. */
export function probe(fen: string, timeoutMs = 6000, fetchImpl: typeof fetch = fetch): Promise<TbPosition> {
  if (pieceCount(fen) > MAX_TABLEBASE_PIECES) {
    return Promise.reject(new TablebaseUnavailableError('More than 7 pieces'));
  }
  const key = fen.split(' ').slice(0, 4).join(' ');
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async () => {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => ctrl?.abort(), timeoutMs);
    try {
      const res = await fetchImpl(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, ctrl ? { signal: ctrl.signal } : {});
      if (!res.ok) throw new TablebaseUnavailableError(`HTTP ${res.status}`);
      const body: unknown = await res.json();
      if (!isTbPosition(body)) throw new TablebaseUnavailableError('Bad response');
      return body;
    } catch (e) {
      throw e instanceof TablebaseUnavailableError ? e : new TablebaseUnavailableError();
    } finally {
      clearTimeout(timer);
    }
  })();
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}
