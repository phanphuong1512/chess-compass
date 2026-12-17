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
import { PROMOTE_COUNT, TOP_LEAGUE, replayLeagues, weekOfDay } from '@/lib/progress/leagues';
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
  /** League index (0 = first) this week. */
  league: number;
  /** Week view only: inside the top places that move up at the end of the week. */
  promotes: boolean;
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
  /** Week view: the league shown (the caller's); entries are that league's players only. */
  league: number;
  promoteCount: number;
  /** End of this week (next Monday 00:00 UTC). */
  weekEndsAt: number;
  me: {
    name: string;
    avatar: PublicAvatar;
    league: number;
    xp: number;
    weeklyXp: number;
    totalXp: number;
    level: number;
    streak: number;
    rank: number | null;
  };
}

const DAY_MS = 86_400_000;
const MAX_ENTRIES = 1000;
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

/** Capped XP per user per week (weeks from weekOfDay), for the league replay. */
async function weeklyXpByUser(db: D1DatabaseLike, me: string, to: number): Promise<Map<number, Map<string, number>>> {
  const { results } = await db
    .prepare(
      `SELECT user_id, CAST((day + 3) / 7 AS INTEGER) AS week, SUM(MIN(n, ${MAX_COUNTED_PER_CARD_DAY})) AS counted FROM (
         SELECT user_id, card_id, CAST(reviewed_at / ${DAY_MS} AS INTEGER) AS day, COUNT(*) AS n
         FROM study_review_logs
         WHERE user_id IN (${PLAYERS}) AND reviewed_at >= 0 AND reviewed_at <= ?
         GROUP BY user_id, card_id, day
       ) GROUP BY user_id, week`
    )
    .bind(me, to)
    .all<{ user_id: string; week: number; counted: number }>();
  const out = new Map<number, Map<string, number>>();
  for (const r of results) {
    const w = Number(r.week);
    if (!out.has(w)) out.set(w, new Map());
    out.get(w)!.set(r.user_id, xpFor(Number(r.counted) || 0));
  }
  return out;
}

/**
 * Everything on the board that is the same for every viewer. These queries scan every player's
 * review logs, so the route serves them from a short cache (lib/server/sharedCache); the caller's
 * own numbers are read fresh on top (getLeaderboard). Plain arrays so the value survives JSON.
 */
export interface BoardData {
  users: Array<{ id: string } & IdentityRow>;
  pastWeeks: Array<[week: number, xp: Array<[userId: string, xp: number]>]>;
  weekly: Array<[string, number]>;
  allTime: Array<[string, number]>;
  inPeriod: Array<[string, number]> | null;
  days: Array<[string, number[]]>;
}

export type BoardLoader = (db: D1DatabaseLike, now: number, period: LeaderboardPeriod) => Promise<BoardData>;

export const loadBoard: BoardLoader = async (db, now, period) => {
  const start = weekStart(now);
  const from = periodStart(period, now);
  const to = now + CLOCK_SLACK_MS;
  // PLAYERS binds a non-null placeholder; any string works.
  const any = '-';
  const { results: users } = await db
    .prepare(`SELECT id, name, picture, leaderboard_name, avatar FROM users WHERE id IN (${PLAYERS})`)
    .bind(any)
    .all<{ id: string } & IdentityRow>();
  const [pastWeeks, weekly, allTime, inPeriod] = await Promise.all([
    weeklyXpByUser(db, any, start - 1),
    countedByUser(db, any, start, to),
    countedByUser(db, any, 0, to),
    period === 'week' || period === 'all' ? null : countedByUser(db, any, from, to),
  ]);
  const { results: dayRows } = await db
    .prepare(
      `SELECT DISTINCT user_id, CAST(reviewed_at / ${DAY_MS} AS INTEGER) AS day
       FROM study_review_logs
       WHERE user_id IN (${PLAYERS}) AND reviewed_at >= ? AND reviewed_at <= ?`
    )
    .bind(any, now - 400 * DAY_MS, to)
    .all<{ user_id: string; day: number }>();
  const days = new Map<string, number[]>();
  for (const r of dayRows) {
    let list = days.get(r.user_id);
    if (!list) {
      list = [];
      days.set(r.user_id, list);
    }
    list.push(Number(r.day));
  }
  return {
    users,
    pastWeeks: [...pastWeeks].map(([w, m]) => [w, [...m]]),
    weekly: [...weekly],
    allTime: [...allTime],
    inPeriod: inPeriod ? [...inPeriod] : null,
    days: [...days],
  };
};

export async function getLeaderboard(
  db: D1DatabaseLike,
  userId: string,
  now: number,
  period: LeaderboardPeriod = 'week',
  loader: BoardLoader = loadBoard
): Promise<LeaderboardData> {
  const start = weekStart(now);
  const from = periodStart(period, now);
  const to = now + CLOCK_SLACK_MS;

  const board = await loader(db, now, period);
  // The caller's own row is always fresh, so a review shows up at once for them.
  // Batched into 1 D1 roundtrip to minimize subrequests and latency.
  const countedStmt = (windowFrom: number) =>
    db
      .prepare(
        `SELECT SUM(MIN(n, ${MAX_COUNTED_PER_CARD_DAY})) AS counted FROM (
           SELECT card_id, CAST(reviewed_at / ${DAY_MS} AS INTEGER) AS day, COUNT(*) AS n
           FROM study_review_logs
           WHERE user_id = ? AND reviewed_at >= ? AND reviewed_at <= ?
           GROUP BY card_id, day
         )`
      )
      .bind(userId, windowFrom, to);

  const stmts = [
    db
      .prepare(`SELECT id, name, picture, leaderboard_name, avatar FROM users WHERE id = ? AND id != '__legacy__'`)
      .bind(userId),
    countedStmt(start),
    countedStmt(0),
    db
      .prepare(
        `SELECT DISTINCT CAST(reviewed_at / ${DAY_MS} AS INTEGER) AS day FROM study_review_logs
         WHERE user_id = ? AND reviewed_at >= ? AND reviewed_at <= ?`
      )
      .bind(userId, now - 400 * DAY_MS, to),
  ];
  const needCustomPeriod = period !== 'week' && period !== 'all';
  if (needCustomPeriod) stmts.push(countedStmt(from));

  const batchRes = (await db.batch(stmts)) as Array<{ results?: Array<Record<string, unknown>> }>;
  const meRow = (batchRes[0]?.results?.[0] as ({ id: string } & IdentityRow) | undefined) ?? null;
  const myWeekly = Number(batchRes[1]?.results?.[0]?.counted) || 0;
  const myAllTime = Number(batchRes[2]?.results?.[0]?.counted) || 0;
  const myDays = { results: (batchRes[3]?.results ?? []) as Array<{ day: number }> };
  const myPeriod = needCustomPeriod ? Number(batchRes[4]?.results?.[0]?.counted) || 0 : 0;

  const users = board.users.filter((u) => u.id !== userId);
  if (meRow) users.push(meRow);
  const weekly = new Map(board.weekly);
  const allTime = new Map(board.allTime);
  const days = new Map(board.days);
  if (meRow) {
    weekly.set(userId, myWeekly);
    allTime.set(userId, myAllTime);
    days.set(userId, myDays.results.map((r) => Number(r.day)));
  }
  let inPeriod: Map<string, number> | null = null;
  if (board.inPeriod) {
    inPeriod = new Map(board.inPeriod);
    if (meRow) inPeriod.set(userId, myPeriod);
  }

  const currentWeek = weekOfDay(Math.floor(now / DAY_MS));
  const pastWeeks = new Map(board.pastWeeks.map(([w, xp]) => [w, new Map(xp)]));
  const leagues = replayLeagues(users.map((u) => u.id), pastWeeks, currentWeek);
  const myLeague = leagues.get(userId) ?? 0;
  const periodCounts = period === 'week' ? weekly : period === 'all' ? allTime : inPeriod!;

  const rows = users.map((u) => {
    const totalXp = xpFor(allTime.get(u.id) ?? 0);
    return {
      id: u.id,
      name: publicName(u.leaderboard_name, u.name),
      avatar: publicAvatar(u.avatar, u.picture),
      league: leagues.get(u.id) ?? 0,
      xp: xpFor(periodCounts.get(u.id) ?? 0),
      weeklyXp: xpFor(weekly.get(u.id) ?? 0),
      totalXp,
      level: levelFor(totalXp),
      streak: streakFor(days.get(u.id) ?? [], now),
    };
  });

  // The week is played inside leagues: only the caller's league is ranked and shown.
  const pool = period === 'week' ? rows.filter((r) => r.league === myLeague) : rows;
  const ranked = [...pool].sort((a, b) => b.xp - a.xp || b.totalXp - a.totalXp || a.name.localeCompare(b.name));

  const entries: LeaderboardEntry[] = ranked.slice(0, MAX_ENTRIES).map((r, i) => ({
    rank: i + 1,
    name: r.name,
    avatar: r.avatar,
    league: r.league,
    promotes: period === 'week' && myLeague < TOP_LEAGUE && r.xp > 0 && i < PROMOTE_COUNT,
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
    league: myLeague,
    promoteCount: PROMOTE_COUNT,
    weekEndsAt: start + 7 * DAY_MS,
    me: {
      name: mine?.name ?? 'Player',
      avatar: mine?.avatar ?? { kind: 'initial' },
      league: myLeague,
      xp: mine?.xp ?? 0,
      weeklyXp: mine?.weeklyXp ?? 0,
      totalXp: mine?.totalXp ?? 0,
      level: mine?.level ?? 1,
      streak: mine?.streak ?? 0,
      rank: myIndex >= 0 ? myIndex + 1 : null,
    },
  };
}
