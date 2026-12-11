import { tk, type Params } from '@/lib/i18n';
import { MAX_COUNTED_PER_CARD_DAY, XP_PER_REVIEW, bestStreakFor, utcDay } from './xp';
/**
 * Milestones computed from the user's own data. Each one states the exact rule it checks, and
 * the unlock date is the date of the record that crossed the threshold when that record has one.
 * Achievements award no XP: XP comes only from reviews (lib/progress/xp.ts).
 */
export interface ReviewRecord {
  cardId: string;
  reviewedAt: number;
  /** 1 Again, 2 Hard, 3 Good, 4 Easy. */
  rating: number;
}

/** One analysed game in date order: did the user stay in their prep, and did they beat a stronger player there? */
export interface PrepGame {
  date: number;
  inPrep: boolean;
  wonAgainstHigherRated: boolean;
}

export interface AchievementInput {
  repertoireCreatedAt: number[];
  reviewedAt: number[];
  /** Graded reviews with their rating; drives sessions, streaks, XP and flawless sessions. */
  reviews?: ReviewRecord[];
  /** Analysed games, any order. */
  prepGames?: PrepGame[];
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

export type AchievementTier = 'bronze' | 'silver' | 'gold';

export interface Achievement {
  id: string;
  tier: AchievementTier;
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
  ruleParams?: Params,
  tier: AchievementTier = 'bronze'
): Achievement {
  const unlocked = current >= target;
  return { id, tier, title, rule, ruleParams, current, target, unlocked, unlockedAt: unlocked ? unlockedAt : null };
}

/** Reviews closer than this belong to one training session. */
export const SESSION_GAP_MS = 30 * 60_000;
/** A flawless session needs at least this many reviews, so one lucky answer does not count. */
export const FLAWLESS_MIN_REVIEWS = 5;

export interface Session {
  start: number;
  end: number;
  reviews: number;
  /** Every answer graded Good or Easy. */
  flawless: boolean;
}

/** Splits reviews into sessions: a new session starts after a gap longer than SESSION_GAP_MS. */
export function sessionsOf(reviews: ReviewRecord[]): Session[] {
  const sorted = [...reviews].sort((a, b) => a.reviewedAt - b.reviewedAt);
  const out: Session[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.reviewedAt - last.end <= SESSION_GAP_MS) {
      last.end = r.reviewedAt;
      last.reviews++;
      last.flawless = last.flawless && r.rating >= 3;
    } else {
      out.push({ start: r.reviewedAt, end: r.reviewedAt, reviews: 1, flawless: r.rating >= 3 });
    }
  }
  return out;
}

/** All-time XP from reviews, with the same per-card daily cap as the leaderboard; and when each 1 XP step was reached. */
function xpTimeline(reviews: ReviewRecord[]): number[] {
  const sorted = [...reviews].sort((a, b) => a.reviewedAt - b.reviewedAt);
  const perCardDay = new Map<string, number>();
  const at: number[] = [];
  for (const r of sorted) {
    const key = `${r.cardId}|${utcDay(r.reviewedAt)}`;
    const n = (perCardDay.get(key) ?? 0) + 1;
    perCardDay.set(key, n);
    if (n <= MAX_COUNTED_PER_CARD_DAY) at.push(r.reviewedAt);
  }
  return at;
}

/** Longest run of consecutive analysed games (by date) that stayed in prep, and when it first reached `n`. */
function prepRun(games: PrepGame[], n: number): { best: number; reachedAt: number | null } {
  const sorted = [...games].sort((a, b) => a.date - b.date);
  let run = 0;
  let best = 0;
  let reachedAt: number | null = null;
  for (const g of sorted) {
    run = g.inPrep ? run + 1 : 0;
    best = Math.max(best, run);
    if (reachedAt === null && run >= n) reachedAt = g.date;
  }
  return { best, reachedAt };
}

/** Day (UTC) on which a streak of `n` consecutive review days was first completed. */
function streakReachedAt(days: number[], n: number): number | null {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && sorted[i] === sorted[i - 1] + 1 ? run + 1 : 1;
    if (run >= n) return sorted[i] * 86_400_000;
  }
  return null;
}

export function computeAchievements(d: AchievementInput): Achievement[] {
  const mastered = d.cardStability.filter((s) => s >= MASTERED_STABILITY_DAYS).length;
  const reviews = d.reviews ?? [];
  const sessions = sessionsOf(reviews);
  const sessionEnds = sessions.map((x) => x.end);
  const days = reviews.map((r) => utcDay(r.reviewedAt));
  const best = bestStreakFor(days);
  const xpAt = xpTimeline(reviews);
  const xp = xpAt.length * XP_PER_REVIEW;
  const xpReached = (target: number) => xpAt[Math.ceil(target / XP_PER_REVIEW) - 1] ?? null;
  const flawless = sessions.filter((x) => x.flawless && x.reviews >= FLAWLESS_MIN_REVIEWS);
  const games = d.prepGames ?? [];
  const giant = games.filter((g) => g.inPrep && g.wonAgainstHigherRated).sort((a, b) => a.date - b.date);
  const run = (n: number) => prepRun(games, n);

  return [
    milestone('sessions-1', tk('First Steps'), tk('Complete your first training session.'), sessions.length, 1, nth(sessionEnds, 1)),
    milestone('sessions-10', tk('Getting Started'), tk('Complete 10 training sessions.'), sessions.length, 10, nth(sessionEnds, 10)),
    milestone('sessions-100', tk('Dedicated Learner'), tk('Complete 100 training sessions.'), sessions.length, 100, nth(sessionEnds, 100), undefined, 'gold'),
    milestone('streak-7', tk('Week Warrior'), tk('Review on 7 days in a row.'), best, 7, streakReachedAt(days, 7)),
    milestone('streak-30', tk('Monthly Master'), tk('Review on 30 days in a row.'), best, 30, streakReachedAt(days, 30), undefined, 'silver'),
    milestone('streak-100', tk('Century Streak'), tk('Review on 100 days in a row.'), best, 100, streakReachedAt(days, 100), undefined, 'gold'),
    milestone('xp-1000', tk('Rising Star'), tk('Earn {n} XP.'), xp, 1_000, xpReached(1_000), { n: 1_000 }),
    milestone('xp-10000', tk('Dedicated'), tk('Earn {n} XP.'), xp, 10_000, xpReached(10_000), { n: 10_000 }, 'silver'),
    milestone('xp-50000', tk('Master'), tk('Earn {n} XP.'), xp, 50_000, xpReached(50_000), { n: 50_000 }, 'gold'),
    milestone('xp-100000', tk('Grandmaster'), tk('Earn {n} XP.'), xp, 100_000, xpReached(100_000), { n: 100_000 }, 'gold'),
    milestone('flawless', tk('Flawless'), tk('Finish a session of at least {n} reviews without a wrong move.'), flawless.length, 1, flawless[0]?.end ?? null, { n: FLAWLESS_MIN_REVIEWS }, 'silver'),
    milestone('prep-3', tk('In the Book'), tk('Play {n} games in a row without leaving your repertoire.'), run(3).best, 3, run(3).reachedAt, { n: 3 }),
    milestone('prep-10', tk('Prepared Mind'), tk('Play {n} games in a row without leaving your repertoire.'), run(10).best, 10, run(10).reachedAt, { n: 10 }, 'silver'),
    milestone('prep-25', tk('Theory Machine'), tk('Play {n} games in a row without leaving your repertoire.'), run(25).best, 25, run(25).reachedAt, { n: 25 }, 'gold'),
    milestone('giant-slayer', tk('Giant Slayer'), tk('Win a game in your prep against a higher-rated opponent.'), giant.length, 1, giant[0]?.date ?? null, undefined, 'silver'),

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

/** Minimal game and deviation shapes prepGamesFrom reads. */
export interface GameForPrep {
  id: string;
  date: string;
  result: string;
  whiteRating?: number;
  blackRating?: number;
}
export interface DeviationForPrep {
  gameId: string;
  playerColor: 'white' | 'black';
  isOpponentDeviation: boolean;
  eventType?: 'ok' | 'deviation' | 'error';
}

/**
 * Analysed games for the prep achievements. A game counts once it has a deviation record (it
 * reached a repertoire). It stayed in prep when the user never left the repertoire first: every
 * record is either the opponent's deviation or an 'ok' event.
 */
export function prepGamesFrom(games: GameForPrep[], deviations: DeviationForPrep[]): PrepGame[] {
  const byGame = new Map<string, DeviationForPrep[]>();
  for (const d of deviations) {
    const list = byGame.get(d.gameId);
    if (list) list.push(d);
    else byGame.set(d.gameId, [d]);
  }
  const out: PrepGame[] = [];
  for (const g of games) {
    const devs = byGame.get(g.id);
    if (!devs) continue;
    const date = Date.parse(g.date);
    if (!Number.isFinite(date)) continue;
    const inPrep = devs.every((d) => d.isOpponentDeviation || d.eventType === 'ok');
    const color = devs[0].playerColor;
    const mine = color === 'white' ? g.whiteRating : g.blackRating;
    const theirs = color === 'white' ? g.blackRating : g.whiteRating;
    const won = (color === 'white' && g.result === '1-0') || (color === 'black' && g.result === '0-1');
    out.push({ date, inPrep, wonAgainstHigherRated: won && mine !== undefined && theirs !== undefined && theirs > mine });
  }
  return out;
}
