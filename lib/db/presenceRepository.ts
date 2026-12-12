import type { D1DatabaseLike } from './d1';
import { dayKey } from '@/lib/admin/metrics';
import { secondsToAdd } from '@/lib/admin/presence';

/**
 * Records one heartbeat from an open tab: users.last_seen_at and today's visit row (UTC+7).
 * Scoped to the signed-in user; stores no page or content.
 */
export async function recordPresence(db: D1DatabaseLike, userId: string, now = Date.now()): Promise<void> {
  if (!userId) throw new Error('userId required');
  const day = dayKey(now);
  const row = await db
    .prepare(
      `SELECT u.last_seen_at AS user_last_seen, v.last_at AS day_last_at
       FROM users u
       LEFT JOIN user_visit_days v ON v.user_id = u.id AND v.day = ?
       WHERE u.id = ?`
    )
    .bind(day, userId)
    .first<{ user_last_seen: number | null; day_last_at: number | null }>();
  const prevAt = Math.max(Number(row?.day_last_at ?? 0), Number(row?.user_last_seen ?? 0));
  const add = prevAt > 0 ? secondsToAdd(now - prevAt) : 0;
  await db.batch([
    db.prepare('UPDATE users SET last_seen_at = ? WHERE id = ?').bind(now, userId),
    db
      .prepare(
        `INSERT INTO user_visit_days (user_id, day, first_at, last_at, active_seconds) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, day) DO UPDATE SET last_at = excluded.last_at, active_seconds = active_seconds + excluded.active_seconds`
      )
      .bind(userId, day, now, now, add),
  ]);
}
