import type { D1DatabaseLike } from './d1';
import { dayKey } from '@/lib/admin/metrics';
import { clampReportedSeconds } from '@/lib/admin/presence';

/**
 * Records one visit ping: users.last_seen_at and today's visit row (UTC+7), adding the active
 * seconds the browser counted since its last ping. Scoped to the signed-in user; stores no page
 * or content. Two writes, no read.
 */
export async function recordPresence(db: D1DatabaseLike, userId: string, now = Date.now(), reportedSeconds: unknown = 0): Promise<void> {
  if (!userId) throw new Error('userId required');
  const day = dayKey(now);
  const add = clampReportedSeconds(reportedSeconds);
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
