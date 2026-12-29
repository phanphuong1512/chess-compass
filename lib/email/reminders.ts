import type { D1DatabaseLike } from '@/lib/db/d1';
import type { PlanId } from '@/lib/billing/plans';
import { SITE_URL } from '@/lib/seo/site';
import { unsubscribeToken } from './preference';

/**
 * The daily reminder emails, run by the Worker's cron trigger (worker.mjs). Two kinds, at most one per person a day:
 * an order that was never paid, and reviews that are due while the person is away.
 * Only people who turned reminders on get any.
 * Nothing is selected or sent until RESEND_API_KEY and EMAIL_FROM are set.
 */
export interface ReminderEnv {
  DB?: D1DatabaseLike;
  AUTH_SECRET?: string;
  RESEND_API_KEY?: string;
  /** e.g. "Chess Compass <nhac@chesscompass.app>"; the domain must be verified at Resend. */
  EMAIL_FROM?: string;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Resend takes 100 emails per request and per day on its free plan; the rest wait for the next day. */
const MAX_PER_RUN = 90;
const MIN_DUE = 5;
/** Reviews ignored this many times since the last visit: stop writing. */
const MAX_UNANSWERED = 3;

export type Reminder = { userId: string; email: string; name: string } & ({ kind: 'checkout'; plan: string } | { kind: 'review'; due: number });

export async function selectReminders(db: D1DatabaseLike, now: number): Promise<Reminder[]> {
  const checkout = await db
    .prepare(
      `SELECT u.id AS userId, u.email, u.name, o.plan
       FROM payment_orders o JOIN users u ON u.id = o.user_id
       WHERE o.id = (SELECT id FROM payment_orders WHERE user_id = u.id ORDER BY created_at DESC, id DESC LIMIT 1)
         AND o.status IN ('pending', 'expired') AND o.created_at BETWEEN ? AND ?
         AND COALESCE(u.premium_expires_at, 0) <= ? AND u.email_opt_in_at IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM email_log l WHERE l.user_id = u.id AND l.kind = 'checkout' AND l.sent_at > ?)
       ORDER BY o.created_at DESC LIMIT ?`
    )
    .bind(now - 7 * DAY, now - 3 * HOUR, now, now - 30 * DAY, MAX_PER_RUN)
    .all<{ userId: string; email: string; name: string | null; plan: string }>();
  const review = await db
    .prepare(
      `SELECT u.id AS userId, u.email, u.name, COUNT(*) AS due
       FROM users u JOIN study_cards c ON c.user_id = u.id AND c.state != 'new' AND c.due_date <= ?
       WHERE COALESCE(u.last_seen_at, u.last_login) BETWEEN ? AND ? AND u.email_opt_in_at IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM email_log l WHERE l.user_id = u.id AND l.kind = 'review' AND l.sent_at > ?)
         AND (SELECT COUNT(*) FROM email_log l WHERE l.user_id = u.id AND l.kind = 'review'
              AND l.sent_at > COALESCE(u.last_seen_at, u.last_login)) < ?
       GROUP BY u.id HAVING COUNT(*) >= ?
       ORDER BY COALESCE(u.last_seen_at, u.last_login) DESC LIMIT ?`
    )
    // Slightly under 7 days, so a run that starts a moment earlier than last week's still counts as a week.
    .bind(now, now - 30 * DAY, now - 2 * DAY, now - 7 * DAY + HOUR, MAX_UNANSWERED, MIN_DUE, MAX_PER_RUN)
    .all<{ userId: string; email: string; name: string | null; due: number }>();
  const taken = new Set(checkout.results.map((r) => r.userId));
  return [
    ...checkout.results.map((r) => ({ ...r, name: r.name ?? '', kind: 'checkout' as const })),
    ...review.results.filter((r) => !taken.has(r.userId)).map((r) => ({ ...r, name: r.name ?? '', kind: 'review' as const })),
  ].slice(0, MAX_PER_RUN);
}

const PLAN_VI: Record<PlanId, string> = {
  premium_1m: 'Premium 1 tháng',
  premium_3m: 'Premium 3 tháng',
  premium_6m: 'Premium 6 tháng',
  premium_12m: 'Premium 12 tháng',
  premium_lifetime: 'Premium trọn đời',
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// shortcut: Vietnamese only, since the account does not store a language; store it on users once English buyers matter.
export function renderReminder(r: Reminder, unsubscribeUrl: string): { subject: string; html: string; text: string } {
  const hello = r.name.trim() ? `Chào ${r.name.trim()},` : 'Chào bạn,';
  const mail =
    r.kind === 'checkout'
      ? {
          subject: 'Đơn Premium của bạn chưa thanh toán xong',
          lines: [
            `Bạn đã chọn gói ${PLAN_VI[r.plan as PlanId] ?? 'Premium'} nhưng chúng tôi chưa nhận được thanh toán. Mã QR cũ đã hết hạn, bấm nút dưới đây để lấy mã mới.`,
            'Nếu bạn đã chuyển khoản mà chưa thấy Premium, hãy báo cho chúng tôi bằng nút Góp ý trong ứng dụng. Nếu đổi ý, bạn không cần làm gì cả.',
          ],
          cta: 'Tiếp tục thanh toán',
          url: `${SITE_URL}/pricing?checkout=${encodeURIComponent(r.plan)}`,
        }
      : {
          subject: `${r.due} nước cờ đang chờ bạn ôn`,
          lines: [
            `Kho khai cuộc của bạn có ${r.due} nước đã đến hạn ôn. Ôn vài phút hôm nay sẽ dễ nhớ hơn là học lại từ đầu.`,
          ],
          cta: 'Ôn bài ngay',
          url: `${SITE_URL}/dashboard`,
        };
  const why = 'Bạn nhận email này vì đã bật email nhắc trên Chess Compass.';
  const p = (s: string) => `<p style="margin:0 0 16px">${esc(s)}</p>`;
  return {
    subject: mail.subject,
    text: [hello, ...mail.lines, `${mail.cta}: ${mail.url}`, `${why} Ngừng nhận email nhắc: ${unsubscribeUrl}`].join('\n\n'),
    html: `<!DOCTYPE html><html lang="vi"><body style="margin:0;background:#f4f3ef;color:#262421;font:16px/1.6 -apple-system,'Segoe UI',Roboto,Arial,sans-serif"><div style="max-width:520px;margin:0 auto;padding:32px 20px"><p style="margin:0 0 20px;font-weight:700">Chess Compass</p><div style="background:#ffffff;border:1px solid #dedbd4;border-radius:12px;padding:24px">${p(hello)}${mail.lines.map(p).join('')}<a href="${esc(mail.url)}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#538324;color:#ffffff;font-weight:700;text-decoration:none">${esc(mail.cta)}</a></div><p style="margin:20px 0 0;font-size:13px;color:#57544f">${why} <a href="${esc(unsubscribeUrl)}" style="color:#57544f">Ngừng nhận email nhắc</a></p></div></body></html>`,
  };
}

/** Sends today's reminders. Returns how many went out. */
export async function runReminders(env: ReminderEnv, now = Date.now(), send: typeof fetch = fetch): Promise<number> {
  const { DB: db, AUTH_SECRET: secret, RESEND_API_KEY: key, EMAIL_FROM: from } = env;
  if (!db || !secret || !key || !from) return 0;
  const reminders = await selectReminders(db, now);
  if (!reminders.length) return 0;
  const emails = await Promise.all(
    reminders.map(async (r) => {
      const url = `${SITE_URL}/api/email/unsubscribe?u=${encodeURIComponent(r.userId)}&t=${await unsubscribeToken(r.userId, secret)}`;
      return {
        from,
        to: [r.email],
        ...renderReminder(r, url),
        headers: { 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      };
    })
  );
  // Logged before sending: a crash in between loses a reminder instead of sending it twice.
  await db.batch(reminders.map((r) => db.prepare('INSERT INTO email_log (user_id, kind, sent_at) VALUES (?, ?, ?)').bind(r.userId, r.kind, now)));
  const res = await send('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(emails),
  });
  if (!res.ok) {
    // Refused as a whole, so nobody got one: tomorrow's run tries again.
    await db.prepare('DELETE FROM email_log WHERE sent_at = ?').bind(now).run();
    throw new Error(`Resend refused the reminders: HTTP ${res.status}`);
  }
  return emails.length;
}
