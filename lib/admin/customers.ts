import { PLANS, isPlanId, LIFETIME_EXPIRES_AT } from '@/lib/billing/plans';
import { DAY_MS, dayKey, lastNDayStarts, DEFAULT_TZ_OFFSET_MINUTES, type DailySeriesPoint } from './metrics';
import { ONLINE_WINDOW_MS, planStatus, usageLevel, type AdminPlanStatus, type UsageLevel } from './presence';

/**
 * Customer view of the admin dashboard (plans, revenue, presence), SaaS-style. Pure: the
 * repository loads the rows, this turns them into figures.
 */

export interface CustomerUserRow {
  id: string;
  email: string;
  name: string;
  createdAt: number;
  premiumExpiresAt: number | null;
  /** null when migration 0006 is missing or the user never sent a heartbeat. */
  lastSeenAt: number | null;
}

export interface VisitDayRow {
  userId: string;
  day: string;
  lastAt: number;
  activeSeconds: number;
}

export interface PaidOrderRow {
  userId: string;
  orderCode: string;
  plan: string;
  amount: number;
  paidAt: number;
}

/** One paid order with its buyer; name and email are empty when the account was deleted. */
export interface AdminPurchase extends PaidOrderRow {
  name: string;
  email: string;
}

export interface CustomerRawData {
  users: CustomerUserRow[];
  /** null when the visit table is missing (migration 0006 not applied). */
  visits: VisitDayRow[] | null;
  /** All-time per-user totals from user_visit_days when available. */
  visitTotals?: Record<string, { days: number; seconds: number }> | null;
  orders: PaidOrderRow[];
}

export interface AdminCustomer {
  id: string;
  plan: AdminPlanStatus;
  premiumExpiresAt: number | null;
  lastSeenAt: number | null;
  online: boolean;
  paidTotal: number;
  paidOrders: number;
  visitDays14: number;
  visitDays30: number;
  activeMinutes30: number;
  totalVisitDays: number;
  totalActiveSeconds: number;
  totalActiveMinutes: number;
  usage: UsageLevel;
}

export interface AdminOnlineUser {
  id: string;
  name: string;
  email: string;
  lastSeenAt: number;
  plan: AdminPlanStatus;
  totalActiveSeconds: number;
}

export interface CustomerMetrics {
  presenceTracked: boolean;
  online: AdminOnlineUser[];
  visitorsToday: number;
  visitors7d: number;
  regularUsers: number;
  avgMinutesPerVisitor30d: number;
  planCounts: Record<AdminPlanStatus, number>;
  payingNow: number;
  everPaid: number;
  conversionPct: number;
  revenueTotal: number;
  revenue30d: number;
  revenuePrev30d: number;
  orders30d: number;
  /** Paid amounts spread over their months, for plans still running (lifetime left out). */
  mrr: number;
  revenueByPlan: Array<{ plan: string; orders: number; amount: number }>;
  /** Every paid order, newest first. */
  purchases: AdminPurchase[];
  revenueDaily: DailySeriesPoint[];
  visitorsDaily: DailySeriesPoint[];
  customers: Record<string, AdminCustomer>;
}

export function buildCustomerMetrics(
  raw: CustomerRawData,
  options: { now: number; tzOffsetMinutes?: number; days?: number }
): CustomerMetrics {
  const { now } = options;
  const tz = options.tzOffsetMinutes ?? DEFAULT_TZ_OFFSET_MINUTES;
  const days = options.days ?? 30;
  const today = dayKey(now, tz);
  const day7 = dayKey(now - 6 * DAY_MS, tz);
  const day14 = dayKey(now - 13 * DAY_MS, tz);
  const day30 = dayKey(now - 29 * DAY_MS, tz);
  const cutoff30 = now - 30 * DAY_MS;
  const cutoff60 = now - 60 * DAY_MS;

  const visitsByUser = new Map<string, VisitDayRow[]>();
  const visitorsByDay = new Map<string, Set<string>>();
  for (const v of raw.visits ?? []) {
    const list = visitsByUser.get(v.userId) ?? [];
    list.push(v);
    visitsByUser.set(v.userId, list);
    const set = visitorsByDay.get(v.day) ?? new Set<string>();
    set.add(v.userId);
    visitorsByDay.set(v.day, set);
  }

  const ordersByUser = new Map<string, PaidOrderRow[]>();
  for (const o of raw.orders) {
    const list = ordersByUser.get(o.userId) ?? [];
    list.push(o);
    ordersByUser.set(o.userId, list);
  }

  const planCounts: Record<AdminPlanStatus, number> = { premium: 0, lifetime: 0, expired: 0, free: 0 };
  const customers: Record<string, AdminCustomer> = {};
  const online: AdminOnlineUser[] = [];
  let regularUsers = 0;
  let everPaid = 0;
  const visitors7 = new Set<string>();
  let seconds30 = 0;
  const visitors30 = new Set<string>();

  for (const u of raw.users) {
    const plan = planStatus(u.premiumExpiresAt, now, LIFETIME_EXPIRES_AT);
    planCounts[plan]++;
    const visits = visitsByUser.get(u.id) ?? [];
    let d14 = 0;
    let d30 = 0;
    let s30 = 0;
    let totalSecondsLoaded = 0;
    for (const v of visits) {
      totalSecondsLoaded += v.activeSeconds;
      if (v.day >= day14) d14++;
      if (v.day >= day30) {
        d30++;
        s30 += v.activeSeconds;
        visitors30.add(u.id);
      }
      if (v.day >= day7) visitors7.add(u.id);
    }
    const allTime = raw.visitTotals?.[u.id];
    const totalActiveSeconds = Math.max(totalSecondsLoaded, allTime?.seconds ?? 0);
    const totalVisitDays = Math.max(visits.length, allTime?.days ?? 0);
    const totalActiveMinutes = Math.round(totalActiveSeconds / 60);
    seconds30 += s30;
    const usage = usageLevel(d14);
    if (usage === 'regular') regularUsers++;
    const orders = ordersByUser.get(u.id) ?? [];
    if (orders.length > 0) everPaid++;
    const isOnline = u.lastSeenAt !== null && now - u.lastSeenAt <= ONLINE_WINDOW_MS;
    if (isOnline) {
      online.push({
        id: u.id,
        name: u.name,
        email: u.email,
        lastSeenAt: u.lastSeenAt as number,
        plan,
        totalActiveSeconds,
      });
    }
    customers[u.id] = {
      id: u.id,
      plan,
      premiumExpiresAt: u.premiumExpiresAt,
      lastSeenAt: u.lastSeenAt,
      online: isOnline,
      paidTotal: orders.reduce((s, o) => s + o.amount, 0),
      paidOrders: orders.length,
      visitDays14: d14,
      visitDays30: d30,
      activeMinutes30: Math.round(s30 / 60),
      totalVisitDays,
      totalActiveSeconds,
      totalActiveMinutes,
      usage,
    };
  }
  online.sort((a, b) => b.lastSeenAt - a.lastSeenAt);

  let revenueTotal = 0;
  let revenue30d = 0;
  let revenuePrev30d = 0;
  let orders30d = 0;
  let mrr = 0;
  const byPlan = new Map<string, { orders: number; amount: number }>();
  const revenueByDay = new Map<string, number>();
  for (const o of raw.orders) {
    revenueTotal += o.amount;
    if (o.paidAt >= cutoff30) {
      revenue30d += o.amount;
      orders30d++;
    } else if (o.paidAt >= cutoff60) revenuePrev30d += o.amount;
    const row = byPlan.get(o.plan) ?? { orders: 0, amount: 0 };
    row.orders++;
    row.amount += o.amount;
    byPlan.set(o.plan, row);
    const k = dayKey(o.paidAt, tz);
    revenueByDay.set(k, (revenueByDay.get(k) ?? 0) + o.amount);
    if (isPlanId(o.plan)) {
      const p = PLANS[o.plan];
      if (p.durationDays && p.months && o.paidAt + p.durationDays * DAY_MS > now) mrr += o.amount / p.months;
    }
  }

  const series = (value: (key: string) => number): DailySeriesPoint[] =>
    lastNDayStarts(now, days, tz).map((start) => {
      const key = dayKey(start, tz);
      const v = value(key);
      return {
        key,
        label: String(new Date(start + tz * 60_000).getUTCDate()),
        value: v,
        highlight: key === today,
        title: `${key}: ${v}`,
      };
    });

  const totalUsers = raw.users.length;
  const userById = new Map(raw.users.map((u) => [u.id, u]));
  return {
    presenceTracked: raw.visits !== null,
    online,
    visitorsToday: visitorsByDay.get(today)?.size ?? 0,
    visitors7d: visitors7.size,
    regularUsers,
    avgMinutesPerVisitor30d: visitors30.size > 0 ? Math.round(seconds30 / 60 / visitors30.size) : 0,
    planCounts,
    payingNow: planCounts.premium + planCounts.lifetime,
    everPaid,
    conversionPct: totalUsers > 0 ? Math.round((everPaid / totalUsers) * 100) : 0,
    revenueTotal,
    revenue30d,
    revenuePrev30d,
    orders30d,
    mrr: Math.round(mrr),
    revenueByPlan: [...byPlan.entries()]
      .map(([plan, r]) => ({ plan, ...r }))
      .sort((a, b) => b.amount - a.amount),
    purchases: raw.orders
      .map((o) => ({ ...o, name: userById.get(o.userId)?.name ?? '', email: userById.get(o.userId)?.email ?? '' }))
      .sort((a, b) => b.paidAt - a.paidAt),
    revenueDaily: series((k) => revenueByDay.get(k) ?? 0),
    visitorsDaily: series((k) => visitorsByDay.get(k)?.size ?? 0),
    customers,
  };
}
