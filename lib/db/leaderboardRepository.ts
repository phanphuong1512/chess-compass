import { tk } from '@/lib/i18n';
import type { D1DatabaseLike } from './d1';
import {
  MAX_COUNTED_PER_CARD_DAY,
  levelFor,
  periodStart,
  type LeaderboardPeriod,
  randomLeaderboardName,
  validLeaderboardName,
  streakFor,
  weekStart,
  xpFor,
} from '@/lib/progress/xp';

/**
 * The one cross-user read outside the admin area. Every signed-in user is on the leaderboard
 * under a public name: a random one is given at sign-in, and the user can change it (unique,
 * case-insensitive). Nothing else about other users (no email, Google name, picture or id)
 * leaves the server.
 */

export class LeaderboardNameError extends Error {}

/** Gives the user a random unique public name if they have none yet; returns their name. */
export async function ensureLeaderboardName(
  db: D1DatabaseLike,
  userId: string,
  rand: () => number = Math.random
): Promise<string | null> {
  const current = async () =>
    (await db.prepare('SELECT leaderboard_name FROM users WHERE id = ?').bind(userId).first<{ leaderboard_name: string | null }>()) ?? null;
  const row = await current();
  if (!row) return null;
  if (row.leaderboard_name) return row.leaderboard_name;
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      // The unique index on lower(leaderboard_name) rejects a name already in use.
      await db
        .prepare('UPDATE users SET leaderboard_name = ? WHERE id = ? AND leaderboard_name IS NULL')
        .bind(randomLeaderboardName(rand), userId)
        .run();
    } catch {
      continue;
    }
    const after = await current();
    if (after?.leaderboard_name) return after.leaderboard_name;
  }
  return null;
}

/** Changes the user's public name. Throws LeaderboardNameError when invalid or taken. */
export async function setLeaderboardName(db: D1DatabaseLike, userId: string, raw: unknown): Promise<string> {
  const name = validLeaderboardName(raw);
  if (!name) throw new LeaderboardNameError(tk('Use 3-20 letters, digits, "_" or "-".'));
  const taken = await db
    .prepare('SELECT id FROM users WHERE lower(leaderboard_name) = lower(?) AND id != ?')
    .bind(name, userId)
    .first<{ id: string }>();
  if (taken) throw new LeaderboardNameError(tk('That name is taken.'));
  try {
    await db.prepare('UPDATE users SET leaderboard_name = ? WHERE id = ?').bind(name, userId).run();
  } catch {
    throw new LeaderboardNameError(tk('That name is taken.'));
  }
  return name;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  /** XP in the chosen period (the ranking key). */
  xp: number;
  weeklyXp: number;
  totalXp: number;
  level: number;
  streak: number;
  isMe: boolean;
}

export interface LeaderboardData {
  period: LeaderboardPeriod;
  /** Start of the ranking window (0 for all time). */
  periodStart: number;
  weekStart: number;
  entries: LeaderboardEntry[];
  me: {
    name: string;
    xp: number;
    weeklyXp: number;
    totalXp: number;
    level: number;
    streak: number;
    rank: number | null;
  };
}

const DAY_MS = 86_400_000;
const MAX_ENTRIES = 100;
/** Logs dated in the future (a wrong client clock) do not count. */
const CLOCK_SLACK_MS = 5 * 60_000;

const PLAYERS = `SELECT id FROM users WHERE id != '__legacy__' AND ? IS NOT NULL`;

async function countedByUser(db: D1DatabaseLike, me: string, from: number, to: number): Promise<Map<string, number>> {
  const { results } = await db
    .prepare(
      `SELECT user_id, SUM(MIN(n, ${MAX_COUNTED_PER_CARD_DAY})) AS counted FROM (
         SELECT user_id, card_id, CAST(reviewed_at / ${DAY_MS} AS INTEGER) AS day, COUNT(*) AS n
         FROM study_review_logs
         WHERE user_id IN (${PLAYERS}) AND reviewed_at >= ? AND reviewed_at <= ?
         GROUP BY user_id, card_id, day
       ) GROUP BY user_id`
    )
    .bind(me, from, to)
    .all<{ user_id: string; counted: number }>();
  return new Map(results.map((r) => [r.user_id, Number(r.counted) || 0]));
}

export async function getLeaderboard(
  db: D1DatabaseLike,
  userId: string,
  now: number,
  period: LeaderboardPeriod = 'week'
): Promise<LeaderboardData> {
  const start = weekStart(now);
  const from = periodStart(period, now);
  const to = now + CLOCK_SLACK_MS;

  const { results: users } = await db
    .prepare(`SELECT id, leaderboard_name FROM users WHERE id IN (${PLAYERS})`)
    .bind(userId)
    .all<{ id: string; leaderboard_name: string | null }>();
  // Users who signed in before names were given get one now.
  for (const u of users) {
    if (!u.leaderboard_name) u.leaderboard_name = await ensureLeaderboardName(db, u.id);
  }

  const [weekly, allTime, inPeriod] = await Promise.all([
    countedByUser(db, userId, start, to),
    countedByUser(db, userId, 0, to),
    period === 'week' ? null : period === 'all' ? null : countedByUser(db, userId, from, to),
  ]);
  const periodCounts = period === 'week' ? weekly : period === 'all' ? allTime : inPeriod!;

  const { results: dayRows } = await db
    .prepare(
      `SELECT DISTINCT user_id, CAST(reviewed_at / ${DAY_MS} AS INTEGER) AS day
       FROM study_review_logs
       WHERE user_id IN (${PLAYERS}) AND reviewed_at >= ? AND reviewed_at <= ?`
    )
    .bind(userId, now - 400 * DAY_MS, to)
    .all<{ user_id: string; day: number }>();
  const days = new Map<string, number[]>();
  for (const r of dayRows) days.set(r.user_id, [...(days.get(r.user_id) ?? []), Number(r.day)]);

  const rows = users.map((u) => {
    const totalXp = xpFor(allTime.get(u.id) ?? 0);
    return {
      id: u.id,
      name: u.leaderboard_name ?? 'Player',
      xp: xpFor(periodCounts.get(u.id) ?? 0),
      weeklyXp: xpFor(weekly.get(u.id) ?? 0),
      totalXp,
      level: levelFor(totalXp),
      streak: streakFor(days.get(u.id) ?? [], now),
    };
  });

  const ranked = [...rows].sort((a, b) => b.xp - a.xp || b.totalXp - a.totalXp || a.name.localeCompare(b.name));

  const entries: LeaderboardEntry[] = ranked.slice(0, MAX_ENTRIES).map((r, i) => ({
    rank: i + 1,
    name: r.name,
    xp: r.xp,
    weeklyXp: r.weeklyXp,
    totalXp: r.totalXp,
    level: r.level,
    streak: r.streak,
    isMe: r.id === userId,
  }));

  const mine = rows.find((r) => r.id === userId);
  const myIndex = ranked.findIndex((r) => r.id === userId);
  return {
    period,
    periodStart: from,
    weekStart: start,
    entries,
    me: {
      name: mine?.name ?? 'Player',
      xp: mine?.xp ?? 0,
      weeklyXp: mine?.weeklyXp ?? 0,
      totalXp: mine?.totalXp ?? 0,
      level: mine?.level ?? 1,
      streak: mine?.streak ?? 0,
      rank: myIndex >= 0 ? myIndex + 1 : null,
    },
  };
}
