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

/** 1st of the month 00:00 UTC for the month holding `now`. */
export function monthStart(now: number): number {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
}

export type LeaderboardPeriod = 'week' | 'month' | 'all';

export function parseLeaderboardPeriod(raw: unknown): LeaderboardPeriod {
  return raw === 'month' || raw === 'all' ? raw : 'week';
}

/** Start of the ranking window; 0 for all time. */
export function periodStart(period: LeaderboardPeriod, now: number): number {
  return period === 'week' ? weekStart(now) : period === 'month' ? monthStart(now) : 0;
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

/** Longest run of consecutive days in `days` (any order, duplicates allowed). */
export function bestStreakFor(days: Iterable<number>): number {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && sorted[i] === sorted[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/** Public leaderboard name: 3-20 letters, digits, "_" or "-". Returns the trimmed name or null. */
export function validLeaderboardName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const name = raw.trim();
  return /^[A-Za-z0-9_-]{3,20}$/.test(name) ? name : null;
}

export const NAME_ADJECTIVES = [
  'Quiet', 'Swift', 'Bold', 'Clever', 'Calm', 'Sharp', 'Brave', 'Sly', 'Steady', 'Lucky',
  'Silent', 'Rapid', 'Keen', 'Noble', 'Wild', 'Cosmic', 'Golden', 'Iron', 'Crimson', 'Arctic',
];
export const NAME_NOUNS = [
  'Knight', 'Bishop', 'Rook', 'Queen', 'King', 'Pawn', 'Gambit', 'Fianchetto', 'Castle', 'Tempo',
  'Zugzwang', 'Fork', 'Pin', 'Outpost', 'Endgame', 'Sicilian', 'Caro', 'Dragon', 'Najdorf', 'Grunfeld',
];

/** Random name such as "QuietBishop427"; always passes validLeaderboardName. */
export function randomLeaderboardName(rand: () => number = Math.random): string {
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length) % xs.length];
  const num = String(Math.floor(rand() * 1000)).padStart(3, '0');
  return `${pick(NAME_ADJECTIVES)}${pick(NAME_NOUNS)}${num}`.slice(0, 20);
}
