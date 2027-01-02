import { tk } from '@/lib/i18n';
export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;
export const WEEK_MS = 7 * DAY_MS;
export const DEFAULT_TZ_OFFSET_MINUTES = 420; // Asia/Ho_Chi_Minh (UTC+7)
export const ACTIVITY_LOOKBACK_DAYS = 120;

export interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  createdAt: number;
  lastLogin: number;
}

export interface ActivityEvent {
  userId: string;
  at: number;
}

export interface ReviewHourBucket {
  hour: number; // Math.floor(ms / HOUR_MS)
  rating: number;
  count: number;
}

export interface UserTotals {
  repertoires: number;
  moves: number;
  cards: number;
  reviews: number;
  deviations: number;
}

export interface AdminRawData {
  users: AdminUserRow[];
  activity: ActivityEvent[];
  reviewHours: ReviewHourBucket[];
  perUser: Record<string, UserTotals>;
  repertoireColors: Record<string, number>;
  cardStates: Record<string, number>;
  deviationPlatforms: Record<string, number>;
}

export interface DailySeriesPoint {
  key: string;
  label: string;
  value: number;
  highlight?: boolean;
  title?: string;
}

export interface FunnelStep {
  label: string;
  count: number;
  pct: number;
}

export interface RetentionCohort {
  key: string;
  label: string;
  size: number;
  weeks: Array<number | null>;
}

export interface AdminTopUser {
  id: string;
  email: string;
  name: string;
  createdAt: number;
  lastActive: number;
  repertoires: number;
  moves: number;
  reviews: number;
  activeDays30: number;
}

export type AdminUserStatus = 'new' | 'active' | 'at-risk' | 'dormant';

export interface AdminDirectoryUser {
  id: string;
  email: string;
  name: string;
  createdAt: number;
  lastActive: number;
  status: AdminUserStatus;
  activated: boolean;
  repertoires: number;
  moves: number;
  cards: number;
  reviews: number;
  deviations: number;
  activeDays30: number;
}

export interface AdminRecentSignup {
  id: string;
  email: string;
  name: string;
  createdAt: number;
}

export interface AdminDashboardData {
  generatedAt: number;
  tzOffsetMinutes: number;
  headline: string;
  headlineParams: Record<string, string | number>;
  kpis: {
    totalUsers: number;
    newUsers7d: number;
    newUsersPrev7d: number;
    dau: number;
    wau: number;
    mau: number;
    stickinessPct: number;
    activationPct: number;
    totalRepertoires: number;
    totalMoves: number;
    totalCards: number;
    totalReviews: number;
    reviews30d: number;
    reviewsPrev30d: number;
    totalDeviations: number;
    wauPrev: number;
    lapseRatePct: number;
    reviewsPerActiveUser30d: number;
    avgMovesPerActivated: number;
    returnRatePct: number;
  };
  statusCounts: Record<AdminUserStatus, number>;
  /** Reviews in the last 30 days by local weekday (0 = Monday) and hour: [7][24]. */
  reviewHeatmap: number[][];
  userDirectory: AdminDirectoryUser[];
  signupsDaily: DailySeriesPoint[];
  activeDaily: DailySeriesPoint[];
  reviewsDaily: DailySeriesPoint[];
  funnel: FunnelStep[];
  /** The same steps for accounts opened 2 to 16 days ago: old enough to come back, recent enough to show today's app. */
  recentFunnel: FunnelStep[];
  retention: RetentionCohort[];
  repertoireColors: { white: number; black: number };
  cardStates: { new: number; learning: number; review: number; relearning: number };
  ratingMix: { again: number; hard: number; good: number; easy: number };
  deviationPlatforms: { lichess: number; chesscom: number };
  topUsers: AdminTopUser[];
  recentSignups: AdminRecentSignup[];
}

export function dayKey(at: number, tzOffsetMinutes: number = DEFAULT_TZ_OFFSET_MINUTES): string {
  return new Date(at + tzOffsetMinutes * 60_000).toISOString().slice(0, 10);
}

export function startOfLocalDay(
  at: number,
  tzOffsetMinutes: number = DEFAULT_TZ_OFFSET_MINUTES
): number {
  const offsetMs = tzOffsetMinutes * 60_000;
  const shifted = at + offsetMs;
  return Math.floor(shifted / DAY_MS) * DAY_MS - offsetMs;
}

export function startOfLocalWeek(
  at: number,
  tzOffsetMinutes: number = DEFAULT_TZ_OFFSET_MINUTES
): number {
  const dayStart = startOfLocalDay(at, tzOffsetMinutes);
  const offsetMs = tzOffsetMinutes * 60_000;
  const weekday = new Date(dayStart + offsetMs).getUTCDay(); // 0=Sun, 1=Mon, ...
  return dayStart - ((weekday + 6) % 7) * DAY_MS;
}

export function lastNDayStarts(
  now: number,
  n: number,
  tzOffsetMinutes: number = DEFAULT_TZ_OFFSET_MINUTES
): number[] {
  const todayStart = startOfLocalDay(now, tzOffsetMinutes);
  const starts: number[] = [];
  for (let i = n - 1; i >= 0; i--) {
    starts.push(todayStart - i * DAY_MS);
  }
  return starts;
}

const EMPTY_TOTALS: UserTotals = {
  repertoires: 0,
  moves: 0,
  cards: 0,
  reviews: 0,
  deviations: 0,
};

export function buildAdminDashboard(
  raw: AdminRawData,
  options?: {
    now?: number;
    tzOffsetMinutes?: number;
    days?: number;
    cohortWeeks?: number;
  }
): AdminDashboardData {
  const now = options?.now ?? Date.now();
  const tzOffsetMinutes = options?.tzOffsetMinutes ?? DEFAULT_TZ_OFFSET_MINUTES;
  const days = options?.days ?? 30;
  const cohortWeeks = options?.cohortWeeks ?? 8;

  const userIds = new Set(raw.users.map((u) => u.id));
  const userActivity = new Map<string, number[]>();

  for (const user of raw.users) {
    const timestamps: number[] = [];
    if (user.createdAt > 0) timestamps.push(user.createdAt);
    if (user.lastLogin > 0) timestamps.push(user.lastLogin);
    userActivity.set(user.id, timestamps);
  }

  for (const ev of raw.activity) {
    if (!userIds.has(ev.userId) || ev.at <= 0) continue;
    const list = userActivity.get(ev.userId);
    if (list) list.push(ev.at);
  }

  const todayStart = startOfLocalDay(now, tzOffsetMinutes);
  const cutoff7d = now - 7 * DAY_MS;
  const cutoff14d = now - 14 * DAY_MS;
  const cutoff30d = now - 30 * DAY_MS;

  const totalUsers = raw.users.length;
  let newUsers7d = 0;
  let newUsersPrev7d = 0;
  let dau = 0;
  let wau = 0;
  let mau = 0;
  let activatedUsers = 0;

  let totalRepertoires = 0;
  let totalMoves = 0;
  let totalCards = 0;
  let totalReviews = 0;
  let totalDeviations = 0;

  const dayUsersMap = new Map<string, Set<string>>();
  const userActiveDaysAll = new Map<string, Set<string>>();
  const userActiveDays30d = new Map<string, Set<string>>();

  for (const user of raw.users) {
    if (user.createdAt >= cutoff7d) newUsers7d++;
    else if (user.createdAt >= cutoff14d) newUsersPrev7d++;

    const totals = raw.perUser[user.id] ?? EMPTY_TOTALS;
    totalRepertoires += totals.repertoires;
    totalMoves += totals.moves;
    totalCards += totals.cards;
    totalReviews += totals.reviews;
    totalDeviations += totals.deviations;

    if (totals.repertoires > 0) activatedUsers++;

    const timestamps = userActivity.get(user.id) ?? [];
    if (timestamps.some((t) => t >= todayStart)) dau++;
    if (timestamps.some((t) => t >= cutoff7d)) wau++;
    if (timestamps.some((t) => t >= cutoff30d)) mau++;

    const allDays = new Set<string>();
    const days30 = new Set<string>();
    for (const ts of timestamps) {
      const key = dayKey(ts, tzOffsetMinutes);
      allDays.add(key);
      if (ts >= cutoff30d) days30.add(key);
      let usersOnDay = dayUsersMap.get(key);
      if (!usersOnDay) {
        usersOnDay = new Set<string>();
        dayUsersMap.set(key, usersOnDay);
      }
      usersOnDay.add(user.id);
    }
    userActiveDaysAll.set(user.id, allDays);
    userActiveDays30d.set(user.id, days30);
  }

  let wauPrev = 0;
  for (const user of raw.users) {
    const timestamps = userActivity.get(user.id) ?? [];
    if (timestamps.some((t) => t >= cutoff14d && t < cutoff7d)) wauPrev++;
  }

  let reviews30d = 0;
  let reviewsPrev30d = 0;
  const cutoff60d = now - 60 * DAY_MS;
  const reviewHeatmap: number[][] = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const ratingMix = { again: 0, hard: 0, good: 0, easy: 0 };
  const reviewsByDay = new Map<string, number>();

  for (const bucket of raw.reviewHours) {
    const ms = bucket.hour * HOUR_MS;
    const key = dayKey(ms, tzOffsetMinutes);
    reviewsByDay.set(key, (reviewsByDay.get(key) ?? 0) + bucket.count);

    if (ms >= cutoff60d && ms < cutoff30d) reviewsPrev30d += bucket.count;
    if (ms >= cutoff30d) {
      reviews30d += bucket.count;
      const local = new Date(ms + tzOffsetMinutes * 60_000);
      const weekday = (local.getUTCDay() + 6) % 7;
      reviewHeatmap[weekday][local.getUTCHours()] += bucket.count;
      if (bucket.rating === 1) ratingMix.again += bucket.count;
      else if (bucket.rating === 2) ratingMix.hard += bucket.count;
      else if (bucket.rating === 3) ratingMix.good += bucket.count;
      else if (bucket.rating === 4) ratingMix.easy += bucket.count;
    }
  }

  const signupsByDay = new Map<string, number>();
  for (const user of raw.users) {
    if (user.createdAt <= 0) continue;
    const key = dayKey(user.createdAt, tzOffsetMinutes);
    signupsByDay.set(key, (signupsByDay.get(key) ?? 0) + 1);
  }

  const todayKey = dayKey(now, tzOffsetMinutes);
  const dayStarts = lastNDayStarts(now, days, tzOffsetMinutes);

  const buildSeries = (lookup: (key: string) => number): DailySeriesPoint[] =>
    dayStarts.map((start) => {
      const key = dayKey(start, tzOffsetMinutes);
      const localDay = new Date(start + tzOffsetMinutes * 60_000).getUTCDate();
      const value = lookup(key);
      return {
        key,
        label: String(localDay),
        value,
        highlight: key === todayKey,
        title: `${key}: ${value}`,
      };
    });

  const signupsDaily = buildSeries((key) => signupsByDay.get(key) ?? 0);
  const activeDaily = buildSeries((key) => dayUsersMap.get(key)?.size ?? 0);
  const reviewsDaily = buildSeries((key) => reviewsByDay.get(key) ?? 0);

  const funnelOf = (users: typeof raw.users): FunnelStep[] => {
    const totalsOf = (id: string) => raw.perUser[id] ?? EMPTY_TOTALS;
    const step = (label: string, reached: (id: string) => boolean): FunnelStep => {
      const count = users.filter((u) => reached(u.id)).length;
      return { label, count, pct: users.length > 0 ? Math.round((count / users.length) * 100) : 0 };
    };
    return [
      step(tk('Signed up'), () => true),
      step(tk('Created a repertoire'), (id) => totalsOf(id).repertoires > 0),
      step(tk('Built 10+ moves'), (id) => totalsOf(id).moves >= 10),
      step(tk('Reviewed a card'), (id) => totalsOf(id).reviews > 0),
      step(tk('Came back on 2+ days'), (id) => (userActiveDaysAll.get(id)?.size ?? 0) >= 2),
    ];
  };

  const funnel = funnelOf(raw.users);

  const thisWeekStart = startOfLocalWeek(now, tzOffsetMinutes);
  const retention: RetentionCohort[] = [];
  for (let i = 0; i < cohortWeeks; i++) {
    const cohortStart = thisWeekStart - (cohortWeeks - 1 - i) * WEEK_MS;
    const cohortEnd = cohortStart + WEEK_MS;
    const members = raw.users.filter((u) => u.createdAt >= cohortStart && u.createdAt < cohortEnd);
    const weeks: Array<number | null> = [];

    for (let w = 0; w < cohortWeeks; w++) {
      const wStart = cohortStart + w * WEEK_MS;
      const wEnd = wStart + WEEK_MS;
      if (wStart > now || members.length === 0) {
        weeks.push(null);
      } else {
        let retained = 0;
        for (const member of members) {
          const timestamps = userActivity.get(member.id) ?? [];
          if (timestamps.some((t) => t >= wStart && t < wEnd)) {
            retained++;
          }
        }
        weeks.push(Math.round((retained / members.length) * 100));
      }
    }

    const key = dayKey(cohortStart, tzOffsetMinutes);
    retention.push({
      key,
      label: `Week of ${key}`,
      size: members.length,
      weeks,
    });
  }

  const topUsers: AdminTopUser[] = [...raw.users]
    .map((user) => {
      const totals = raw.perUser[user.id] ?? EMPTY_TOTALS;
      const timestamps = userActivity.get(user.id) ?? [];
      const lastActive = timestamps.length > 0 ? Math.max(...timestamps) : user.createdAt;
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        lastActive,
        repertoires: totals.repertoires,
        moves: totals.moves,
        reviews: totals.reviews,
        activeDays30: userActiveDays30d.get(user.id)?.size ?? 0,
      };
    })
    .sort((a, b) => {
      if (b.reviews !== a.reviews) return b.reviews - a.reviews;
      if (b.moves !== a.moves) return b.moves - a.moves;
      return b.lastActive - a.lastActive;
    })
    .slice(0, 10);

  const statusCounts: Record<AdminUserStatus, number> = {
    new: 0,
    active: 0,
    'at-risk': 0,
    dormant: 0,
  };
  const userDirectory: AdminDirectoryUser[] = raw.users
    .map((user) => {
      const totals = raw.perUser[user.id] ?? EMPTY_TOTALS;
      const timestamps = userActivity.get(user.id) ?? [];
      const lastActive = timestamps.length > 0 ? Math.max(...timestamps) : user.createdAt;
      const status: AdminUserStatus =
        user.createdAt >= cutoff7d
          ? 'new'
          : lastActive >= cutoff7d
            ? 'active'
            : lastActive >= cutoff30d
              ? 'at-risk'
              : 'dormant';
      statusCounts[status]++;
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        lastActive,
        status,
        activated: totals.repertoires > 0,
        repertoires: totals.repertoires,
        moves: totals.moves,
        cards: totals.cards,
        reviews: totals.reviews,
        deviations: totals.deviations,
        activeDays30: userActiveDays30d.get(user.id)?.size ?? 0,
      };
    })
    .sort((a, b) => b.lastActive - a.lastActive);

  const recentSignups: AdminRecentSignup[] = [...raw.users]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 8)
    .map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      createdAt: u.createdAt,
    }));

  const delta = newUsers7d - newUsersPrev7d;
  // A translation key and its values; the dashboard shows it with t(headline, headlineParams).
  const headline =
    totalUsers === 0
      ? tk('No users have signed up yet.')
      : tk('{total} users, {fresh} new in the last 7 days ({delta} vs the week before), {wau} active this week.');
  const headlineParams = { total: totalUsers, fresh: newUsers7d, delta: `${delta >= 0 ? '+' : ''}${delta}`, wau };

  return {
    generatedAt: now,
    tzOffsetMinutes,
    headline,
    headlineParams,
    kpis: {
      totalUsers,
      newUsers7d,
      newUsersPrev7d,
      dau,
      wau,
      mau,
      stickinessPct: mau > 0 ? Math.round((dau / mau) * 100) : 0,
      activationPct: totalUsers > 0 ? Math.round((activatedUsers / totalUsers) * 100) : 0,
      totalRepertoires,
      totalMoves,
      totalCards,
      totalReviews,
      reviews30d,
      reviewsPrev30d,
      totalDeviations,
      wauPrev,
      lapseRatePct: reviews30d > 0 ? Math.round((ratingMix.again / reviews30d) * 100) : 0,
      reviewsPerActiveUser30d: mau > 0 ? Math.round((reviews30d / mau) * 10) / 10 : 0,
      avgMovesPerActivated: activatedUsers > 0 ? Math.round(totalMoves / activatedUsers) : 0,
      returnRatePct: funnel[4].pct,
    },
    statusCounts,
    reviewHeatmap,
    userDirectory,
    signupsDaily,
    activeDaily,
    reviewsDaily,
    funnel,
    recentFunnel: funnelOf(raw.users.filter((u) => u.createdAt >= now - 16 * DAY_MS && u.createdAt < now - 2 * DAY_MS)),
    retention,
    repertoireColors: {
      white: raw.repertoireColors.white ?? 0,
      black: raw.repertoireColors.black ?? 0,
    },
    cardStates: {
      new: raw.cardStates.new ?? 0,
      learning: raw.cardStates.learning ?? 0,
      review: raw.cardStates.review ?? 0,
      relearning: raw.cardStates.relearning ?? 0,
    },
    ratingMix,
    deviationPlatforms: {
      lichess: raw.deviationPlatforms.lichess ?? 0,
      chesscom: raw.deviationPlatforms.chesscom ?? 0,
    },
    topUsers,
    recentSignups,
  };
}
