/**
 * One XP model for the whole app, computed only from review logs the server stores, so every
 * number on the leaderboard can be traced back to real reviews.
 *
 * - Each graded review earns XP_PER_REVIEW.
 * - A card counts at most MAX_COUNTED_PER_CARD_DAY times per UTC day, so grinding one card does
 *   not buy rank (learning steps legitimately repeat a card a few times a day).
 * - The week runs Monday 00:00 UTC to the next Monday.
 * - The streak is the run of consecutive UTC days with at least one review, ending today or
 *   yesterday (a day is not lost until it is over).
 */
export const XP_PER_REVIEW = 10;
export const MAX_COUNTED_PER_CARD_DAY = 3;
export const XP_PER_LEVEL = 1000;

const DAY_MS = 86_400_000;

export const utcDay = (ms: number) => Math.floor(ms / DAY_MS);

/** Monday 00:00 UTC of the week holding `now`. */
export function weekStart(now: number): number {
  const day = utcDay(now);
  // 1970-01-01 was a Thursday: (day + 3) % 7 is 0 on Mondays.
  return (day - ((day + 3) % 7)) * DAY_MS;
}

export interface ReviewEvent {
  cardId: string;
  reviewedAt: number;
}

/** Reviews that earn XP after the per-card daily cap. */
export function countedReviews(events: ReviewEvent[]): number {
  const perCardDay = new Map<string, number>();
  for (const e of events) {
    const key = `${e.cardId}|${utcDay(e.reviewedAt)}`;
    perCardDay.set(key, (perCardDay.get(key) ?? 0) + 1);
  }
  let n = 0;
  for (const c of perCardDay.values()) n += Math.min(c, MAX_COUNTED_PER_CARD_DAY);
  return n;
}

export const xpFor = (counted: number) => counted * XP_PER_REVIEW;

/** Level 1 at 0 XP, one level per XP_PER_LEVEL. */
export const levelFor = (xp: number) => Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;

/** Consecutive UTC days with a review, ending today or yesterday. */
export function streakFor(days: Iterable<number>, now: number): number {
  const set = new Set(days);
  const today = utcDay(now);
  let d = set.has(today) ? today : today - 1;
  let n = 0;
  while (set.has(d)) {
    n++;
    d--;
  }
  return n;
}

/** Public leaderboard names: 3-20 letters, digits, '_' or '-'. */
export function validLeaderboardName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const name = raw.trim();
  return /^[A-Za-z0-9_-]{3,20}$/.test(name) ? name : null;
}
