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
  const prev = await db
    .prepare('SELECT last_at FROM user_visit_days WHERE user_id = ? AND day = ?')
    .bind(userId, day)
    .first<{ last_at: number }>();
  const add = prev ? secondsToAdd(now - Number(prev.last_at)) : 0;
  await db.batch([
    db.prepare('UPDATE users SET last_seen_at = ? WHERE id = ?').bind(now, userId),
    db
      .prepare(
        `INSERT INTO user_visit_days (user_id, day, first_at, last_at, active_seconds) VALUES (?, ?, ?, ?, 0)
         ON CONFLICT(user_id, day) DO UPDATE SET last_at = excluded.last_at, active_seconds = active_seconds + ?`
      )
      .bind(userId, day, now, now, add),
  ]);
}
