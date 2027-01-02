import type { D1DatabaseLike } from './d1';
import type {
  ActivityEvent,
  AdminRawData,
  AdminUserRow,
  ReviewHourBucket,
  UserTotals,
} from '@/lib/admin/metrics';
import type { CustomerRawData, CustomerUserRow, PaidOrderRow, VisitDayRow } from '@/lib/admin/customers';

/**
 * Admin-only cross-user reads. Import only from app/admin after isAdminUser().
 * Never use from /api/study/* or user-scoped study routes.
 */

const LEGACY_OWNER = '__legacy__';

const USER_TOTAL_TABLES: ReadonlyArray<readonly [table: string, field: keyof UserTotals]> = [
  ['study_repertoires', 'repertoires'],
  ['study_edges', 'moves'],
  ['study_cards', 'cards'],
  ['study_review_logs', 'reviews'],
  ['study_deviations', 'deviations'],
];

function rowsToCountMap(rows: Record<string, unknown>[] | undefined): Record<string, number> {
  const map: Record<string, number> = {};
  for (const row of rows || []) {
    const key = String(row.k ?? '');
    if (key) map[key] = Number(row.n ?? 0);
  }
  return map;
}

export async function loadAdminRawData(
  db: D1DatabaseLike,
  since: number
): Promise<AdminRawData> {
  const usersRes = await db
    .prepare('SELECT id, email, name, created_at, last_login FROM users')
    .all<Record<string, unknown>>();

  const users: AdminUserRow[] = (usersRes.results || []).map((row) => ({
    id: String(row.id ?? ''),
    email: String(row.email ?? ''),
    name: String(row.name ?? ''),
    createdAt: Number(row.created_at ?? 0),
    lastLogin: Number(row.last_login ?? 0),
  }));

  const activityRes = await db
    .prepare(
      `SELECT user_id, MIN(reviewed_at) AS at FROM study_review_logs WHERE reviewed_at >= ? AND user_id != ? GROUP BY user_id, reviewed_at / 3600000
       UNION ALL SELECT user_id, MIN(created_at) AS at FROM study_edges WHERE created_at >= ? AND user_id != ? GROUP BY user_id, created_at / 3600000
       UNION ALL SELECT user_id, MIN(updated_at) AS at FROM study_repertoires WHERE updated_at >= ? AND user_id != ? GROUP BY user_id, updated_at / 3600000
       UNION ALL SELECT user_id, MIN(created_at) AS at FROM study_deviations WHERE created_at >= ? AND user_id != ? GROUP BY user_id, created_at / 3600000`
    )
    .bind(
      since,
      LEGACY_OWNER,
      since,
      LEGACY_OWNER,
      since,
      LEGACY_OWNER,
      since,
      LEGACY_OWNER
    )
    .all<Record<string, unknown>>();

  const activity: ActivityEvent[] = (activityRes.results || []).map((row) => ({
    userId: String(row.user_id ?? ''),
    at: Number(row.at ?? 0),
  }));
  // An open tab counts as activity too (migration 0006); skipped when the table is missing.
  try {
    const { results } = await db
      .prepare('SELECT user_id, first_at, last_at FROM user_visit_days WHERE last_at >= ?')
      .bind(since)
      .all<Record<string, unknown>>();
    for (const r of results || []) {
      activity.push({ userId: String(r.user_id ?? ''), at: Number(r.first_at ?? 0) });
      activity.push({ userId: String(r.user_id ?? ''), at: Number(r.last_at ?? 0) });
    }
  } catch {
    /* presence not migrated yet */
  }

  const reviewHoursRes = await db
    .prepare(
      'SELECT reviewed_at / 3600000 AS hour, rating, COUNT(*) AS n FROM study_review_logs WHERE reviewed_at >= ? AND user_id != ? GROUP BY hour, rating'
    )
    .bind(since, LEGACY_OWNER)
    .all<Record<string, unknown>>();

  const reviewHours: ReviewHourBucket[] = (reviewHoursRes.results || []).map((row) => ({
    hour: Number(row.hour ?? 0),
    rating: Number(row.rating ?? 0),
    count: Number(row.n ?? 0),
  }));

  // Batch all 5 per-user total scans + 3 breakdown scans into 1 D1 roundtrip (1 subrequest instead of 8).
  const aggStmts = [
    ...USER_TOTAL_TABLES.map(([table]) =>
      db.prepare(`SELECT user_id, COUNT(*) AS n FROM ${table} WHERE user_id != ? GROUP BY user_id`).bind(LEGACY_OWNER)
    ),
    db.prepare('SELECT color AS k, COUNT(*) AS n FROM study_repertoires WHERE user_id != ? GROUP BY color').bind(LEGACY_OWNER),
    db.prepare('SELECT state AS k, COUNT(*) AS n FROM study_cards WHERE user_id != ? GROUP BY state').bind(LEGACY_OWNER),
    db.prepare('SELECT platform AS k, COUNT(*) AS n FROM study_deviations WHERE user_id != ? GROUP BY platform').bind(LEGACY_OWNER),
  ];
  const aggResults = (await db.batch(aggStmts)) as Array<{ results?: Record<string, unknown>[] }>;

  const perUser: Record<string, UserTotals> = {};
  USER_TOTAL_TABLES.forEach(([, field], idx) => {
    for (const row of aggResults[idx]?.results || []) {
      const uid = String(row.user_id ?? '');
      if (!uid) continue;
      if (!perUser[uid]) {
        perUser[uid] = {
          repertoires: 0,
          moves: 0,
          cards: 0,
          reviews: 0,
          deviations: 0,
        };
      }
      perUser[uid][field] = Number(row.n ?? 0);
    }
  });

  const repertoireColors = rowsToCountMap(aggResults[USER_TOTAL_TABLES.length]?.results);
  const cardStates = rowsToCountMap(aggResults[USER_TOTAL_TABLES.length + 1]?.results);
  const deviationPlatforms = rowsToCountMap(aggResults[USER_TOTAL_TABLES.length + 2]?.results);

  return {
    users,
    activity,
    reviewHours,
    perUser,
    repertoireColors,
    cardStates,
    deviationPlatforms,
  };
}

/**
 * Plans, payments and presence for the customer view. Missing presence (migration 0006 not
 * applied) gives visits: null and lastSeenAt: null instead of an error.
 */
export async function loadCustomerRawData(db: D1DatabaseLike, sinceDay: string): Promise<CustomerRawData> {
  let usersRes;
  let presence = true;
  try {
    usersRes = await db
      .prepare('SELECT id, email, name, created_at, premium_expires_at, last_seen_at FROM users')
      .all<Record<string, unknown>>();
  } catch {
    presence = false;
    usersRes = await db
      .prepare('SELECT id, email, name, created_at, premium_expires_at FROM users')
      .all<Record<string, unknown>>();
  }
  const users: CustomerUserRow[] = (usersRes.results || []).map((row) => ({
    id: String(row.id ?? ''),
    email: String(row.email ?? ''),
    name: String(row.name ?? ''),
    createdAt: Number(row.created_at ?? 0),
    premiumExpiresAt: row.premium_expires_at == null ? null : Number(row.premium_expires_at),
    lastSeenAt: row.last_seen_at == null ? null : Number(row.last_seen_at),
  }));

  let visits: VisitDayRow[] | null = null;
  let visitTotals: Record<string, { days: number; seconds: number }> | null = null;
  if (presence) {
    try {
      const [{ results }, { results: totalRows }] = await Promise.all([
        db
          .prepare('SELECT user_id, day, last_at, active_seconds FROM user_visit_days WHERE day >= ?')
          .bind(sinceDay)
          .all<Record<string, unknown>>(),
        db
          .prepare(
            `SELECT user_id, COUNT(*) AS total_days, COALESCE(SUM(active_seconds), 0) AS total_seconds
             FROM user_visit_days
             GROUP BY user_id`
          )
          .all<Record<string, unknown>>(),
      ]);
      visits = (results || []).map((r) => ({
        userId: String(r.user_id ?? ''),
        day: String(r.day ?? ''),
        lastAt: Number(r.last_at ?? 0),
        activeSeconds: Number(r.active_seconds ?? 0),
      }));
      visitTotals = {};
      for (const row of totalRows || []) {
        const uid = String(row.user_id ?? '');
        if (!uid) continue;
        visitTotals[uid] = {
          days: Number(row.total_days ?? 0),
          seconds: Number(row.total_seconds ?? 0),
        };
      }
    } catch {
      visits = null;
      visitTotals = null;
    }
  }

  const { results: orderRows } = await db
    .prepare(
      `SELECT user_id, order_code, plan, COALESCE(paid_amount, amount) AS amount, COALESCE(paid_at, updated_at) AS paid_at
       FROM payment_orders WHERE status = 'paid'`
    )
    .all<Record<string, unknown>>();
  const orders: PaidOrderRow[] = (orderRows || []).map((r) => ({
    userId: String(r.user_id ?? ''),
    orderCode: String(r.order_code ?? ''),
    plan: String(r.plan ?? ''),
    amount: Number(r.amount ?? 0),
    paidAt: Number(r.paid_at ?? 0),
  }));

  return { users, visits, visitTotals, orders };
}
