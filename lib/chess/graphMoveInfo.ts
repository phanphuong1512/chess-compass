import { centipawnsToWinProb } from './gameReview';

/** One engine line from Lichess cloud eval (White's point of view). */
export interface CloudPv {
  moves: string;
  cp?: number;
  mate?: number;
}

export type QuickClass = 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

/** White's win chance (0..100) for a cloud line. */
export function pvWinProb(pv: CloudPv): number {
  if (typeof pv.mate === 'number') return pv.mate > 0 ? 100 : 0;
  return centipawnsToWinProb(pv.cp ?? 0);
}

/** "+0.21", "-1.40", "#3", "#-2" from White's point of view. */
export function formatPv(pv: CloudPv): string {
  if (typeof pv.mate === 'number') return `#${pv.mate}`;
  const cp = pv.cp ?? 0;
  return `${cp > 0 ? '+' : cp < 0 ? '-' : ''}${(Math.abs(cp) / 100).toFixed(2)}`;
}

/**
 * How good a move was, from the cloud eval before it (best line) and after it, by the mover's lost
 * win chance. The engine's own first choice is always "best".
 */
export function quickClassify(before: CloudPv, after: CloudPv, playedUci: string, moverIsWhite: boolean): QuickClass {
  if (before.moves.split(' ')[0] === playedUci) return 'best';
  const mover = (w: number) => (moverIsWhite ? w : 100 - w);
  const loss = Math.max(0, mover(pvWinProb(before)) - mover(pvWinProb(after)));
  if (loss <= 1) return 'best';
  if (loss <= 2.5) return 'excellent';
  if (loss <= 5) return 'good';
  if (loss <= 10) return 'inaccuracy';
  if (loss <= 20) return 'mistake';
  return 'blunder';
}

/** "29.6%" for a reach chance of 0.296; under 0.1% shows "<0.1%". */
export function formatReach(p: number): string {
  const pct = p * 100;
  if (pct > 0 && pct < 0.1) return '<0.1%';
  return `${pct.toFixed(1)}%`;
}
