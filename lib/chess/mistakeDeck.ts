import type { FSRSCard, SrsSettings } from '@/types/chess';
import { createCard, loadSrsSettings, scheduleReview } from '@/lib/fsrs/scheduler';
import { db } from '@/lib/db';
import type { PlayerMistake } from '@/lib/chess/mistakes';

/*
 * The user's own mistakes as spaced-repetition cards. The card keeps the whole position, so due mistakes open
 * without loading any account. shortcut: kept in this browser only; move to D1 when people ask for two devices.
 */

/** clean: solved at the first try; helped: after a wrong try or a hint; shown: the answer was asked for. */
export type TryOutcome = 'clean' | 'helped' | 'shown';

const RATING = { clean: 3, helped: 2, shown: 1 } as const;

/** The card after a try; null when the try does not count (solved again before the card was due). */
export function rateTry(card: FSRSCard | null, id: string, outcome: TryOutcome, settings: SrsSettings, now: number): FSRSCard | null {
  if (card && card.dueDate > now && outcome !== 'shown') return null;
  return scheduleReview(card ?? createCard(id), RATING[outcome], settings, now).card;
}

/** Stores a try; resolves to when the mistake comes back. */
export async function recordTry(mistake: PlayerMistake, outcome: TryOutcome, now = Date.now()): Promise<number | null> {
  const stored = await db.mistakeCards.get(mistake.id);
  const card = rateTry(stored?.card ?? null, mistake.id, outcome, loadSrsSettings(), now);
  if (!card) return stored?.dueDate ?? null;
  await db.mistakeCards.put({ id: mistake.id, mistake, card, dueDate: card.dueDate });
  return card.dueDate;
}

/** Mistakes due now, the longest overdue first. */
export async function dueMistakes(now = Date.now()): Promise<PlayerMistake[]> {
  return (await db.mistakeCards.where('dueDate').belowOrEqual(now).sortBy('dueDate')).map((c) => c.mistake);
}

export const countDueMistakes = (now = Date.now()) => db.mistakeCards.where('dueDate').belowOrEqual(now).count();

/** A set of positions handed from another page to Mistake review; lost on a reload, which then shows the due ones. */
export interface PracticeSet {
  label: string;
  mistakes: PlayerMistake[];
}
let handed: PracticeSet | null = null;
export const openPractice = (label: string, mistakes: PlayerMistake[]) => void (handed = { label, mistakes });
export const peekPractice = () => handed;
export const clearPractice = () => void (handed = null);
