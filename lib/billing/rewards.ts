import type { D1DatabaseLike, D1PreparedStatement } from '@/lib/db/d1';
import { generateOrderCode } from './orderCode';
import { LIFETIME_EXPIRES_AT } from './plans';
import { GIFT_DAYS, REFERRAL_PERCENT } from './rewardRules';

const DAY_MS = 86_400_000;

/** The user's own invite code, created the first time it is asked for. */
export async function ensureReferralCode(db: D1DatabaseLike, userId: string, now = Date.now()): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await db.prepare('SELECT code FROM referral_codes WHERE user_id = ?').bind(userId).first<{ code: string }>();
    if (row) return row.code;
    // OR IGNORE: a taken code or a second tab that was faster; the next read settles it.
    await db.prepare('INSERT OR IGNORE INTO referral_codes (user_id, code, created_at) VALUES (?, ?, ?)').bind(userId, generateOrderCode('MOI'), now).run();
  }
  throw new Error('could not allocate a referral code');
}

/** Who owns an invite code, or null (also while migration 0011 is not applied). */
export async function findReferrer(db: D1DatabaseLike, code: string): Promise<string | null> {
  try {
    const row = await db.prepare('SELECT user_id FROM referral_codes WHERE code = ?').bind(code).first<{ user_id: string }>();
    return row?.user_id ?? null;
  } catch {
    return null;
  }
}

/** Adds the gift's days for the grant `grantId`, only if that grant was really inserted. Lifetime stays lifetime. */
function extendForGrant(db: D1DatabaseLike, grantId: string, now: number): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE users SET
         plan = CASE WHEN premium_expires_at > ?2 THEN plan ELSE 'premium_manual' END,
         premium_expires_at = MIN(
           MAX(COALESCE(premium_expires_at, 0), ?2) + (SELECT days FROM premium_grants WHERE id = ?1) * ${DAY_MS},
           ${LIFETIME_EXPIRES_AT})
       WHERE id = (SELECT user_id FROM premium_grants WHERE id = ?1)`
    )
    .bind(grantId, now);
}

/**
 * Statements for the payment batch: the referrer's gift for `orderId`, if transaction `txId` claimed that
 * order and it is the buyer's first paid one. A buyer earns their referrer one gift, ever.
 */
export function referralGiftStatements(db: D1DatabaseLike, orderId: number, txId: string, now: number): D1PreparedStatement[] {
  const grantId = crypto.randomUUID();
  return [
    db
      .prepare(
        `INSERT OR IGNORE INTO premium_grants (id, user_id, kind, source_key, days, created_at)
         SELECT ?1, o.referrer_id, 'referral', o.user_id, ${GIFT_DAYS}, ?2 FROM payment_orders o
         WHERE o.id = ?3 AND o.gateway_transaction_id = ?4 AND o.status = 'paid'
           AND o.referrer_id IS NOT NULL AND o.referrer_id <> o.user_id
           AND NOT EXISTS (SELECT 1 FROM payment_orders p WHERE p.user_id = o.user_id AND p.status = 'paid' AND p.id <> o.id)`
      )
      .bind(grantId, now, orderId, txId),
    extendForGrant(db, grantId, now),
  ];
}

/** The gift for a user's first feedback. True when it was given now, false when it already was (or for lifetime). */
export async function grantFeedbackGift(db: D1DatabaseLike, userId: string, now = Date.now()): Promise<boolean> {
  const grantId = crypto.randomUUID();
  await db.batch([
    db
      .prepare(
        `INSERT OR IGNORE INTO premium_grants (id, user_id, kind, source_key, days, created_at)
         SELECT ?1, id, 'feedback', id, ${GIFT_DAYS}, ?2 FROM users
         WHERE id = ?3 AND COALESCE(premium_expires_at, 0) < ${LIFETIME_EXPIRES_AT}`
      )
      .bind(grantId, now, userId),
    extendForGrant(db, grantId, now),
  ]);
  return (await db.prepare('SELECT 1 AS x FROM premium_grants WHERE id = ?').bind(grantId).first<{ x: number }>()) !== null;
}

export interface RewardsView {
  code: string;
  percent: number;
  giftDays: number;
  /** Friends whose first payment used this user's code. */
  friendsPaid: number;
  /** The first-feedback gift is still there to earn. */
  feedbackGift: boolean;
}

export async function getRewards(db: D1DatabaseLike, userId: string, now = Date.now()): Promise<RewardsView> {
  const code = await ensureReferralCode(db, userId, now);
  const row = await db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM premium_grants WHERE user_id = ?1 AND kind = 'referral') AS friends,
         EXISTS (SELECT 1 FROM premium_grants WHERE kind = 'feedback' AND source_key = ?1) AS gifted,
         EXISTS (SELECT 1 FROM users WHERE id = ?1 AND premium_expires_at >= ${LIFETIME_EXPIRES_AT}) AS lifetime`
    )
    .bind(userId)
    .first<{ friends: number; gifted: number; lifetime: number }>();
  return {
    code,
    percent: REFERRAL_PERCENT,
    giftDays: GIFT_DAYS,
    friendsPaid: Number(row?.friends ?? 0),
    feedbackGift: !row?.gifted && !row?.lifetime,
  };
}
