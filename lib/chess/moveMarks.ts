import type { MoveMark } from '@/types/chess';
import { tk } from '@/lib/i18n';

/** Marks shown first in the Add annotation menu, in the reference's order. */
export const MAIN_MARKS: readonly MoveMark[] = ['book', 'brilliant', 'great', 'best', 'mistake', 'miss', 'blunder'];
/** Marks under "See more". */
export const MORE_MARKS: readonly MoveMark[] = ['excellent', 'good', 'inaccuracy', 'forced'];

export const MARK_LABEL: Record<MoveMark, string> = {
  book: tk('Book'),
  brilliant: tk('Brilliant'),
  great: tk('Perfect'),
  best: tk('Best'),
  excellent: tk('Excellent'),
  good: tk('Good'),
  forced: tk('Forced'),
  inaccuracy: tk('Inaccuracy'),
  mistake: tk('Mistake'),
  miss: tk('Miss'),
  blunder: tk('Blunder'),
};

const ALL = new Set<string>([...MAIN_MARKS, ...MORE_MARKS]);
export function isMoveMark(v: unknown): v is MoveMark {
  return typeof v === 'string' && ALL.has(v);
}

/** Picking the mark a move already has clears it. */
export function toggleMark(current: MoveMark | undefined, picked: MoveMark): MoveMark | undefined {
  return current === picked ? undefined : picked;
}
