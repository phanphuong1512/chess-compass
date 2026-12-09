import { tk, type Params } from '@/lib/i18n';
/**
 * Milestones computed from the user's own data. Each one states the exact rule it checks, and
 * the unlock date is the date of the record that crossed the threshold when that record has one.
 * There is no XP here: XP comes only from reviews (lib/progress/xp.ts).
 */
export interface AchievementInput {
  repertoireCreatedAt: number[];
  reviewedAt: number[];
  deviationCreatedAt: number[];
  /** Positions with a drill card. */
  cards: number;
  /** Stability (days) of each drill card. */
  cardStability: number[];
  /** Moves saved in repertoires. */
  repertoireMoves: number;
  /** Imported games. */
  games: number;
}

export interface Achievement {
  id: string;
  /** Translation keys; show them with t(title) and t(rule, ruleParams). */
  title: string;
  rule: string;
  ruleParams?: Params;
  current: number;
  target: number;
  unlocked: boolean;
  /** When the threshold was crossed, if the data records it. */
  unlockedAt: number | null;
}

/** Days of FSRS stability at which a position counts as mastered (a 3-week memory). */
export const MASTERED_STABILITY_DAYS = 21;

function nth(times: number[], n: number): number | null {
  if (times.length < n) return null;
  return [...times].sort((a, b) => a - b)[n - 1] ?? null;
}

function milestone(
  id: string,
  title: string,
  rule: string,
  current: number,
  target: number,
  unlockedAt: number | null = null,
  ruleParams?: Params
): Achievement {
  const unlocked = current >= target;
  return { id, title, rule, ruleParams, current, target, unlocked, unlockedAt: unlocked ? unlockedAt : null };
}

export function computeAchievements(d: AchievementInput): Achievement[] {
  const mastered = d.cardStability.filter((s) => s >= MASTERED_STABILITY_DAYS).length;
  return [
    milestone('first-repertoire', tk('First repertoire'), tk('Create or import 1 repertoire.'), d.repertoireCreatedAt.length, 1, nth(d.repertoireCreatedAt, 1)),
    milestone('reviews-25', tk('25 reviews'), tk('Grade 25 drill reviews.'), d.reviewedAt.length, 25, nth(d.reviewedAt, 25)),
    milestone('reviews-250', tk('250 reviews'), tk('Grade 250 drill reviews.'), d.reviewedAt.length, 250, nth(d.reviewedAt, 250)),
    milestone('positions-15', tk('15 drill positions'), tk('Have 15 positions with a drill card.'), d.cards, 15),
    milestone('moves-20', tk('20 repertoire moves'), tk('Save 20 moves across your repertoires.'), d.repertoireMoves, 20),
    milestone('games-5', tk('5 imported games'), tk('Import 5 games from Chess.com, Lichess or PGN.'), d.games, 5),
    milestone('deviations-5', tk('5 deviations found'), tk('Find 5 places where a real game left your repertoire.'), d.deviationCreatedAt.length, 5, nth(d.deviationCreatedAt, 5)),
    milestone('mastered-5', tk('5 mastered positions'), tk('Reach {days} days of memory stability on 5 positions.'), mastered, 5, null, {
      days: MASTERED_STABILITY_DAYS,
    }),
  ];
}
