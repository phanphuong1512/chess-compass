/**
 * Board size in CSS pixels.
 *
 * chessground draws its squares at a whole number of device pixels: the board is
 * floor(width × dpr / 8) × 8 / dpr wide. A frame of any other width leaves a strip
 * of up to 8 device pixels at the right and bottom edge, which shows as a gap
 * inside a rounded frame. Every board is therefore sized to that grid first.
 */
export const BOARD_MIN = 160;
export const BOARD_DEFAULT_MAX = 640;

export function snapBoard(px: number, dpr = 1): number {
  const ratio = dpr > 0 ? dpr : 1;
  return Math.max(0, Math.floor((px * ratio) / 8) * 8) / ratio;
}

/**
 * The size to render: the user's chosen size (or the default cap when they chose none),
 * never larger than the room available and never smaller than the minimum
 * (unless the room itself is smaller), snapped to chessground's grid.
 */
export function boardSize(opts: { available: number; chosen: number | null; defaultMax?: number; dpr?: number }): number {
  const available = Math.max(0, opts.available);
  const wanted = opts.chosen ?? Math.min(available, opts.defaultMax ?? BOARD_DEFAULT_MAX);
  const floor = Math.min(BOARD_MIN, available);
  return snapBoard(Math.min(available, Math.max(floor, wanted)), opts.dpr);
}

/** Pointer drag delta along the dominant axis, floored at BOARD_MIN. */
export function dragBoardSize(startSize: number, dx: number, dy: number): number {
  const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
  return Math.max(BOARD_MIN, startSize + delta);
}

/** A stored size, or null when it is missing or not a sensible number. */
export function parseStoredSize(raw: string | null): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= BOARD_MIN && n <= 4000 ? Math.round(n) : null;
}
