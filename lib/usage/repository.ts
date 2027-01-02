import type { D1DatabaseLike } from '@/lib/db/d1';
import { dayKey } from '@/lib/admin/metrics';
import type { UsageEvent } from './events';

/** Adds one tab session's events to today's counts (UTC+7). userId is '' for signed-out visitors. */
export async function recordUsage(db: D1DatabaseLike, userId: string, events: UsageEvent[], now = Date.now()): Promise<void> {
  if (!events.length) return;
  const day = dayKey(now);
  await db.batch(
    events.map((e) =>
      db
        .prepare(
          `INSERT INTO product_events (day, user_id, kind, subject, n) VALUES (?, ?, ?, ?, 1)
           ON CONFLICT(day, kind, subject, user_id) DO UPDATE SET n = n + 1`
        )
        .bind(day, userId, e.kind, e.subject)
    )
  );
}
