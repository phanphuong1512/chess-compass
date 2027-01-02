import type { D1DatabaseLike } from './d1';
import { DAY_MS, dayKey } from '@/lib/admin/metrics';
import { SIGNAL_DAYS, type SignalData, type UsageRow } from '@/lib/admin/signals';
import { FREE_LIMITS } from '@/lib/billing/plans';
import type { UsageKind } from '@/lib/usage/events';

/** Admin-only cross-user reads for "What to improve". Import only from app/admin after isAdminUser(). */
export async function loadSignalData(db: D1DatabaseLike, now: number): Promise<SignalData> {
  const num = (v: unknown) => Number(v ?? 0);
  const since30 = now - 30 * DAY_MS;
  const month = new Date(now).toISOString().slice(0, 7);
  const [checkout, limit, feedback] = await Promise.all([
    db
      .prepare(`SELECT COUNT(*) AS opened, SUM(paid) AS paid FROM (SELECT MAX(status = 'paid') AS paid FROM payment_orders WHERE created_at >= ? GROUP BY user_id)`)
      .bind(since30)
      .first<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT COUNT(*) AS people, SUM(EXISTS (SELECT 1 FROM payment_orders o WHERE o.user_id = x.user_id AND o.created_at >= ?)) AS ordered
         FROM (SELECT DISTINCT e.user_id FROM usage_events e JOIN users u ON u.id = e.user_id
               WHERE e.period = ? AND COALESCE(u.premium_expires_at, 0) <= ?
               GROUP BY e.user_id, e.kind HAVING COUNT(*) >= CASE e.kind WHEN 'scout' THEN ? ELSE ? END) x`
      )
      .bind(since30, month, now, FREE_LIMITS.scoutPerMonth, FREE_LIMITS.gameReviewPerMonth)
      .first<Record<string, unknown>>(),
    db.prepare('SELECT COUNT(*) AS n FROM feedback WHERE resolved_at IS NULL AND created_at < ?').bind(now - 3 * DAY_MS).first<Record<string, unknown>>(),
  ]);

  let usage: UsageRow[] | null = null;
  let usageSince: string | null = null;
  try {
    const current = dayKey(now - (SIGNAL_DAYS - 1) * DAY_MS);
    const { results } = await db
      .prepare(
        `SELECT kind, subject, day >= ?1 AS cur, user_id != '' AS member, SUM(n) AS n, COUNT(DISTINCT NULLIF(user_id, '')) AS people
         FROM product_events WHERE day >= ?2 GROUP BY kind, subject, cur, member`
      )
      .bind(current, dayKey(now - (2 * SIGNAL_DAYS - 1) * DAY_MS))
      .all<Record<string, unknown>>();
    usage = (results ?? []).map((r) => ({ kind: String(r.kind) as UsageKind, subject: String(r.subject), current: num(r.cur) === 1, signedIn: num(r.member) === 1, sessions: num(r.n), people: num(r.people) }));
    usageSince = (await db.prepare('SELECT MIN(day) AS day FROM product_events').first<{ day: string | null }>())?.day ?? null;
  } catch {
    /* migration 0015 not applied yet */
  }

  return {
    usage,
    usageSince,
    checkout: { opened: num(checkout?.opened), paid: num(checkout?.paid) },
    atLimit: { people: num(limit?.people), ordered: num(limit?.ordered) },
    oldFeedback: num(feedback?.n),
  };
}
