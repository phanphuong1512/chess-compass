import type { D1DatabaseLike } from './d1';
import {
  MAX_COUNTED_PER_CARD_DAY,
  levelFor,
  streakFor,
  validLeaderboardName,
  weekStart,
  xpFor,
} from '@/lib/progress/xp';

/**
 * The one cross-user read outside the admin area. It returns only users who chose a public
 * leaderboard name, plus the caller's own row; nothing else about other users (no email, no
 * Google name or picture) leaves the server.
 */

export class LeaderboardNameError extends Error {}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  weeklyXp: number;
  level: number;
  streak: number;
  isMe: boolean;
}

export interface LeaderboardData {
  weekStart: number;
  entries: LeaderboardEntry[];
  me: {
    name: string | null;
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

const PLAYERS = `SELECT id FROM users WHERE id != '__legacy__' AND (leaderboard_name IS NOT NULL OR id = ?)`;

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

export async function getLeaderboard(db: D1DatabaseLike, userId: string, now: number): Promise<LeaderboardData> {
  const start = weekStart(now);
  const to = now + CLOCK_SLACK_MS;

  const { results: users } = await db
    .prepare(`SELECT id, leaderboard_name FROM users WHERE id IN (${PLAYERS})`)
    .bind(userId)
    .all<{ id: string; leaderboard_name: string | null }>();

  const [weekly, allTime] = await Promise.all([
    countedByUser(db, userId, start, to),
    countedByUser(db, userId, 0, to),
  ]);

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
      name: u.leaderboard_name,
      weeklyXp: xpFor(weekly.get(u.id) ?? 0),
      totalXp,
      level: levelFor(totalXp),
      streak: streakFor(days.get(u.id) ?? [], now),
    };
  });

  const ranked = rows
    .filter((r): r is typeof r & { name: string } => r.name !== null)
    .sort((a, b) => b.weeklyXp - a.weeklyXp || b.totalXp - a.totalXp || a.name.localeCompare(b.name));

  const entries: LeaderboardEntry[] = ranked.slice(0, MAX_ENTRIES).map((r, i) => ({
    rank: i + 1,
    name: r.name,
    weeklyXp: r.weeklyXp,
    level: r.level,
    streak: r.streak,
    isMe: r.id === userId,
  }));

  const mine = rows.find((r) => r.id === userId);
  const myIndex = ranked.findIndex((r) => r.id === userId);
  return {
    weekStart: start,
    entries,
    me: {
      name: mine?.name ?? null,
      weeklyXp: mine?.weeklyXp ?? 0,
      totalXp: mine?.totalXp ?? 0,
      level: mine?.level ?? 1,
      streak: mine?.streak ?? 0,
      rank: myIndex >= 0 ? myIndex + 1 : null,
    },
  };
}

/** Joins the leaderboard under `name`, renames, or leaves it with null. */
export async function setLeaderboardName(db: D1DatabaseLike, userId: string, raw: unknown): Promise<string | null> {
  if (raw === null) {
    await db.prepare('UPDATE users SET leaderboard_name = NULL WHERE id = ?').bind(userId).run();
    return null;
  }
  const name = validLeaderboardName(raw);
  if (!name) throw new LeaderboardNameError('Use 3-20 letters, digits, "_" or "-".');
  const taken = await db
    .prepare('SELECT id FROM users WHERE lower(leaderboard_name) = lower(?) AND id != ?')
    .bind(name, userId)
    .first<{ id: string }>();
  if (taken) throw new LeaderboardNameError('That name is taken.');
  await db.prepare('UPDATE users SET leaderboard_name = ? WHERE id = ?').bind(name, userId).run();
  return name;
}
