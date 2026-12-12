import { tk } from '@/lib/i18n';
import type { D1DatabaseLike } from './d1';
import {
  MAX_COUNTED_PER_CARD_DAY,
  levelFor,
  periodStart,
  type LeaderboardPeriod,
  streakFor,
  weekStart,
  xpFor,
} from '@/lib/progress/xp';
import { parseAvatarChoice, publicAvatar, publicName, validPublicName, type AvatarChoice, type PublicAvatar } from '@/lib/progress/identity';

/**
 * The one cross-user read outside the admin area. Every signed-in user is on the leaderboard
 * under their Google name and picture, unless they typed another name (unique, case-insensitive)
 * or picked an animal avatar in Settings. Email and ids never leave the server.
 */

export class LeaderboardNameError extends Error {}

export interface MyIdentity {
  name: string;
  avatar: PublicAvatar;
  /** The name the user typed, or null when the Google name is shown. */
  customName: string | null;
  googleName: string | null;
  avatarChoice: AvatarChoice;
}

type IdentityRow = { name: string | null; picture: string | null; leaderboard_name: string | null; avatar: string | null };

function identityOf(r: IdentityRow): MyIdentity {
  const name = publicName(r.leaderboard_name, r.name);
  return {
    name,
    avatar: publicAvatar(r.avatar, r.picture),
    customName: r.leaderboard_name && name === r.leaderboard_name ? r.leaderboard_name : null,
    googleName: r.name?.trim() || null,
    avatarChoice: parseAvatarChoice(r.avatar) ?? 'google',
  };
}

export async function getMyIdentity(db: D1DatabaseLike, userId: string): Promise<MyIdentity | null> {
  const row = await db
    .prepare('SELECT name, picture, leaderboard_name, avatar FROM users WHERE id = ?')
    .bind(userId)
    .first<IdentityRow>();
  return row ? identityOf(row) : null;
}

/**
 * Changes the user's public name; an empty name goes back to the Google name.
 * Throws LeaderboardNameError when invalid or taken.
 */
export async function setLeaderboardName(db: D1DatabaseLike, userId: string, raw: unknown): Promise<string | null> {
  if (raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    await db.prepare('UPDATE users SET leaderboard_name = NULL WHERE id = ?').bind(userId).run();
    return null;
  }
  const name = validPublicName(raw);
  if (!name) throw new LeaderboardNameError(tk('Use 2-30 letters, digits or spaces.'));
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

/** Stores the avatar choice: 'google' (NULL) or an animal id. Throws on anything else. */
export async function setAvatarChoice(db: D1DatabaseLike, userId: string, raw: unknown): Promise<AvatarChoice> {
  const choice = parseAvatarChoice(raw);
  if (!choice) throw new LeaderboardNameError(tk('Unknown avatar.'));
  await db.prepare('UPDATE users SET avatar = ? WHERE id = ?').bind(choice === 'google' ? null : choice, userId).run();
  return choice;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatar: PublicAvatar;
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
    avatar: PublicAvatar;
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
    .prepare(`SELECT id, name, picture, leaderboard_name, avatar FROM users WHERE id IN (${PLAYERS})`)
    .bind(userId)
    .all<{ id: string } & IdentityRow>();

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
      name: publicName(u.leaderboard_name, u.name),
      avatar: publicAvatar(u.avatar, u.picture),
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
    avatar: r.avatar,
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
      avatar: mine?.avatar ?? { kind: 'initial' },
      xp: mine?.xp ?? 0,
      weeklyXp: mine?.weeklyXp ?? 0,
      totalXp: mine?.totalXp ?? 0,
      level: mine?.level ?? 1,
      streak: mine?.streak ?? 0,
      rank: myIndex >= 0 ? myIndex + 1 : null,
    },
  };
}
