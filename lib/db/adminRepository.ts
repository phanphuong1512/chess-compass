import type { D1DatabaseLike } from './d1';
import type {
  ActivityEvent,
  AdminRawData,
  AdminUserRow,
  ReviewHourBucket,
  UserTotals,
} from '@/lib/admin/metrics';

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

async function countByKey(
  db: D1DatabaseLike,
  sql: string
): Promise<Record<string, number>> {
  const { results } = await db.prepare(sql).bind(LEGACY_OWNER).all<Record<string, unknown>>();
  const map: Record<string, number> = {};
  for (const row of results || []) {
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

  const perUser: Record<string, UserTotals> = {};
  for (const [table, field] of USER_TOTAL_TABLES) {
    const { results } = await db
      .prepare(`SELECT user_id, COUNT(*) AS n FROM ${table} WHERE user_id != ? GROUP BY user_id`)
      .bind(LEGACY_OWNER)
      .all<Record<string, unknown>>();

    for (const row of results || []) {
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
  }

  const [repertoireColors, cardStates, deviationPlatforms] = await Promise.all([
    countByKey(
      db,
      'SELECT color AS k, COUNT(*) AS n FROM study_repertoires WHERE user_id != ? GROUP BY color'
    ),
    countByKey(
      db,
      'SELECT state AS k, COUNT(*) AS n FROM study_cards WHERE user_id != ? GROUP BY state'
    ),
    countByKey(
      db,
      'SELECT platform AS k, COUNT(*) AS n FROM study_deviations WHERE user_id != ? GROUP BY platform'
    ),
  ]);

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
