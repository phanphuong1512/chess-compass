import type { FSRSCard } from '@/types/chess';
import { isCardDueForReview } from './scheduler';

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export interface ForecastDay {
  /** Local midnight of the day. */
  day: number;
  /** Cards that come due on this day; day 0 also holds everything already due. */
  count: number;
}

/** Reviews coming due over the next `days` days, starting today. */
export function dueForecast(cards: FSRSCard[], now: number = Date.now(), days = 7): ForecastDay[] {
  const today = startOfDay(now);
  const out: ForecastDay[] = Array.from({ length: days }, (_, i) => ({ day: today + i * DAY, count: 0 }));
  for (const card of cards) {
    if (card.reps === 0 || card.state === 'new') continue;
    if (isCardDueForReview(card, now)) {
      out[0].count++;
      continue;
    }
    const idx = Math.floor((startOfDay(card.dueDate) - today) / DAY);
    if (idx >= 0 && idx < days) out[idx].count++;
  }
  return out;
}

export interface CardMix {
  /** Never studied. */
  unseen: number;
  /** Studied, not yet stable (learning or relearning). */
  learning: number;
  /** Due for review now. */
  due: number;
  /** Studied and not due. */
  solid: number;
  total: number;
}

/** How a set of positions splits by study state; every card lands in exactly one bucket. */
export function cardMix(cards: FSRSCard[], totalPositions: number, now: number = Date.now()): CardMix {
  let learning = 0;
  let due = 0;
  let solid = 0;
  for (const card of cards) {
    if (card.reps === 0 || card.state === 'new') continue;
    if (card.state === 'learning' || card.state === 'relearning') learning++;
    else if (isCardDueForReview(card, now)) due++;
    else solid++;
  }
  const studied = learning + due + solid;
  const total = Math.max(totalPositions, studied);
  return { unseen: total - studied, learning, due, solid, total };
}

/** Timestamp of the most recent review across all cards, or null if none. */
export function lastReviewedAt(cards: FSRSCard[]): number | null {
  let best = 0;
  for (const card of cards) if (card.reps > 0 && card.lastReview > best) best = card.lastReview;
  return best > 0 ? best : null;
}
