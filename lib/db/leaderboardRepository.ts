import { tk } from '@/lib/i18n';
import type { D1DatabaseLike } from './d1';
import {
  levelFor,
  periodStart,
  type LeaderboardPeriod,
  streakFor,
  utcDay,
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
/** Days of history read for the streak. */
const STREAK_DAYS = 400;

type XpDay = [day: number, counted: number];

/** Per-user sums over study_xp_days rows (capped review counts per UTC day, see migration 0010). */
interface XpSums {
  weekly: number;
  month: number;
  allTime: number;
  days: number[];
}

function sumXpDays(rows: Iterable<XpDay>, now: number): XpSums {
  const weekDay = utcDay(weekStart(now));
  const monthDay = utcDay(periodStart('month', now));
  const streakFrom = utcDay(now - STREAK_DAYS * DAY_MS);
  const out: XpSums = { weekly: 0, month: 0, allTime: 0, days: [] };
  for (const [day, counted] of rows) {
    out.allTime += counted;
    if (day >= weekDay) out.weekly += counted;
    if (day >= monthDay) out.month += counted;
    if (day >= streakFrom) out.days.push(day);
  }
  return out;
}

/**
 * Everything on the board that is the same for every viewer, built from study_xp_days (one row
 * per user per active day) and cached by the route (lib/server/sharedCache) for every period at
 * once; the caller's own numbers are read fresh on top (getLeaderboard). Plain arrays so the
 * value survives JSON.
 */
export interface BoardData {
  users: Array<{ id: string } & IdentityRow>;
  pastWeeks: Array<[week: number, xp: Array<[userId: string, xp: number]>]>;
  weekly: Array<[string, number]>;
  month: Array<[string, number]>;
  allTime: Array<[string, number]>;
  days: Array<[string, number[]]>;
}

export type BoardLoader = (db: D1DatabaseLike, now: number, period: LeaderboardPeriod) => Promise<BoardData>;

export const loadBoard: BoardLoader = async (db, now) => {
  const toDay = utcDay(now + CLOCK_SLACK_MS);
  const currentWeek = weekOfDay(utcDay(weekStart(now)));
  const [usersRes, xpRes] = (await db.batch([
    db.prepare(`SELECT id, name, picture, leaderboard_name, avatar FROM users WHERE id != '__legacy__'`),
    db.prepare('SELECT user_id, day, counted FROM study_xp_days WHERE day <= ?').bind(toDay),
  ])) as [{ results?: Array<{ id: string } & IdentityRow> }, { results?: Array<{ user_id: string; day: number; counted: number }> }];
  const users = usersRes.results ?? [];
  const known = new Set(users.map((u) => u.id));

  const byUser = new Map<string, XpDay[]>();
  const pastWeeks = new Map<number, Map<string, number>>();
  for (const r of xpRes.results ?? []) {
    if (!known.has(r.user_id)) continue;
    const day = Number(r.day);
    const counted = Number(r.counted) || 0;
    let list = byUser.get(r.user_id);
    if (!list) byUser.set(r.user_id, (list = []));
    list.push([day, counted]);
    const week = weekOfDay(day);
    if (week < currentWeek) {
      let m = pastWeeks.get(week);
      if (!m) pastWeeks.set(week, (m = new Map()));
      m.set(r.user_id, (m.get(r.user_id) ?? 0) + counted);
    }
  }

  const weekly: Array<[string, number]> = [];
  const month: Array<[string, number]> = [];
  const allTime: Array<[string, number]> = [];
  const days: Array<[string, number[]]> = [];
  for (const [id, rows] of byUser) {
    const s = sumXpDays(rows, now);
    weekly.push([id, s.weekly]);
    month.push([id, s.month]);
    allTime.push([id, s.allTime]);
    days.push([id, s.days]);
  }
  return {
    users,
    pastWeeks: [...pastWeeks].map(([w, m]) => [w, [...m].map(([id, counted]) => [id, xpFor(counted)] as [string, number])]),
    weekly,
    month,
    allTime,
    days,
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
  // The caller's own row is always fresh, so a review shows up at once for them (1 D1 roundtrip).
  const [meRes, myXpRes] = (await db.batch([
    db
      .prepare(`SELECT id, name, picture, leaderboard_name, avatar FROM users WHERE id = ? AND id != '__legacy__'`)
      .bind(userId),
    db
      .prepare('SELECT day, counted FROM study_xp_days WHERE user_id = ? AND day <= ?')
      .bind(userId, utcDay(to)),
  ])) as [{ results?: Array<{ id: string } & IdentityRow> }, { results?: Array<{ day: number; counted: number }> }];
  const meRow = meRes.results?.[0] ?? null;
  const mine = sumXpDays((myXpRes.results ?? []).map((r) => [Number(r.day), Number(r.counted) || 0] as XpDay), now);

  const users = board.users.filter((u) => u.id !== userId);
  if (meRow) users.push(meRow);
  const weekly = new Map(board.weekly);
  const month = new Map(board.month);
  const allTime = new Map(board.allTime);
  const days = new Map(board.days);
  if (meRow) {
    weekly.set(userId, mine.weekly);
    month.set(userId, mine.month);
    allTime.set(userId, mine.allTime);
    days.set(userId, mine.days);
  }

  const currentWeek = weekOfDay(Math.floor(now / DAY_MS));
  const pastWeeks = new Map(board.pastWeeks.map(([w, xp]) => [w, new Map(xp)]));
  const leagues = replayLeagues(users.map((u) => u.id), pastWeeks, currentWeek);
  const myLeague = leagues.get(userId) ?? 0;
  const periodCounts = period === 'week' ? weekly : period === 'all' ? allTime : month;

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

  const myRow = rows.find((r) => r.id === userId);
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
      name: myRow?.name ?? 'Player',
      avatar: myRow?.avatar ?? { kind: 'initial' },
      league: myLeague,
      xp: myRow?.xp ?? 0,
      weeklyXp: myRow?.weeklyXp ?? 0,
      totalXp: myRow?.totalXp ?? 0,
      level: myRow?.level ?? 1,
      streak: myRow?.streak ?? 0,
      rank: myIndex >= 0 ? myIndex + 1 : null,
    },
  };
}
