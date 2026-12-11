import { bestStreakFor, streakFor, utcDay } from './xp';

/*
 * The streak card in the bottom-right corner: the current run of review days, the last seven days
 * (today last) and when the card should appear. Days are UTC days, the same rule as the leaderboard.
 */

export interface StreakDay {
  day: number;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  active: boolean;
  isToday: boolean;
}

export interface StreakState {
  streak: number;
  best: number;
  reviewedToday: boolean;
  week: StreakDay[];
}

export function streakState(reviewedAt: Iterable<number>, now: number): StreakState {
  const days = new Set<number>();
  for (const t of reviewedAt) if (Number.isFinite(t) && t <= now + 300_000) days.add(utcDay(t));
  const today = utcDay(now);
  const week: StreakDay[] = [];
  for (let d = today - 6; d <= today; d++) {
    week.push({ day: d, weekday: new Date(d * 86_400_000).getUTCDay(), active: days.has(d), isToday: d === today });
  }
  return { streak: streakFor(days, now), best: bestStreakFor(days), reviewedToday: days.has(today), week };
}

export type StreakCardKind = 'extended' | 'at-risk';

/**
 * Which card to show, at most once per kind per day:
 * - 'extended' once today's first review keeps or starts the streak;
 * - 'at-risk' in the evening (local hour ≥ 18) when a streak ends yesterday and today has no review yet.
 */
export function streakCardFor(
  state: StreakState,
  shown: { extended?: number; atRisk?: number },
  today: number,
  localHour: number
): StreakCardKind | null {
  if (state.reviewedToday) return shown.extended === today ? null : 'extended';
  if (state.streak > 0 && localHour >= 18 && shown.atRisk !== today) return 'at-risk';
  return null;
}
