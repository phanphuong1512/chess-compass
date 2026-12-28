import type { D1DatabaseLike } from '@/lib/db/d1';
import type { PaymentConfig } from './config';
import { generateOrderCode, extractOrderCode } from './orderCode';
import { discountedAmount, resolvePromo } from './promoCodes';
import { referralGiftStatements } from './rewards';
import { LAUNCH_SLOTS, LIFETIME_EXPIRES_AT, PLANS, priceFor, isLifetime, isPlanId, isPremiumAt, type PlanId } from './plans';

export type OrderStatus = 'pending' | 'paid' | 'expired' | 'underpaid';

interface OrderRow {
  id: number;
  user_id: string;
  order_code: string;
  plan: string;
  amount: number;
  status: OrderStatus;
  gateway_transaction_id: string | null;
  paid_amount: number | null;
  expires_at: number;
  paid_at: number | null;
  promo_code?: string | null;
  list_amount?: number | null;
  referrer_id?: string | null;
}

export interface UserPlan {
  plan: string;
  premiumExpiresAt: number | null;
  isPremium: boolean;
  isLifetime: boolean;
}

/**
 * Whether the free-plan limits bind this user: never while payments are not open (nothing could be
 * bought, so nothing is capped), and not for Premium. Also never when the plan columns are missing
 * (migration 0004 not applied), so a half-finished deploy cannot block anyone.
 */
export async function limitsApplyTo(db: D1DatabaseLike, userId: string, paymentsOpen: boolean): Promise<boolean> {
  if (!paymentsOpen) return false;
  try {
    return !(await getUserPlan(db, userId)).isPremium;
  } catch {
    return false;
  }
}

export async function getUserPlan(db: D1DatabaseLike, userId: string, now = Date.now()): Promise<UserPlan> {
  const row = await db
    .prepare('SELECT plan, premium_expires_at FROM users WHERE id = ?')
    .bind(userId)
    .first<{ plan: string | null; premium_expires_at: number | null }>();
  const expires = row?.premium_expires_at ?? null;
  const premium = isPremiumAt(expires, now);
  return { plan: premium ? row?.plan ?? 'free' : 'free', premiumExpiresAt: expires, isPremium: premium, isLifetime: isLifetime(expires) };
}

/* ── Orders ─────────────────────────────────────────────────────────────── */

export interface OrderView {
  orderCode: string;
  plan: PlanId;
  amount: number;
  planName: string;
  /** Price before the code, and the code; null without one. */
  listAmount: number | null;
  promoCode: string | null;
  expiresAt: string;
  qrUrl: string;
  bankInfo: { bankName: string; accountNo: string; accountName: string; amount: number; content: string };
}

export function qrUrlFor(config: PaymentConfig, amount: number, orderCode: string): string {
  const q = new URLSearchParams({
    acc: config.accountNo,
    bank: config.bankName,
    amount: String(amount),
    des: orderCode,
    template: 'compact',
  });
  return `https://qr.sepay.vn/img?${q.toString()}`;
}

function toView(row: OrderRow, config: PaymentConfig): OrderView {
  const plan = PLANS[row.plan as PlanId];
  return {
    orderCode: row.order_code,
    plan: row.plan as PlanId,
    amount: row.amount,
    planName: plan?.name ?? row.plan,
    listAmount: row.promo_code ? row.list_amount ?? null : null,
    promoCode: row.promo_code ?? null,
    expiresAt: new Date(row.expires_at).toISOString(),
    qrUrl: qrUrlFor(config, row.amount, row.order_code),
    bankInfo: {
      bankName: config.bankName,
      accountNo: config.accountNo,
      accountName: config.accountName,
      amount: row.amount,
      content: row.order_code,
    },
  };
}

export class InvalidPlanError extends Error {}

/** Launch slots: one per distinct user with a paid order. */
export async function launchSlots(db: D1DatabaseLike): Promise<{ total: number; used: number; left: number }> {
  let used = 0;
  try {
    const row = await db
      .prepare(`SELECT COUNT(DISTINCT user_id) AS n FROM payment_orders WHERE status = 'paid'`)
      .first<{ n: number }>();
    used = Number(row?.n ?? 0);
  } catch {
    used = 0; // table missing (migration not applied): checkout is closed anyway
  }
  return { total: LAUNCH_SLOTS, used, left: Math.max(0, LAUNCH_SLOTS - used) };
}

/**
 * Creates an order for `planInput`, priced from PLANS (launch price while launch slots are left,
 * list price after; a user who already paid once keeps the launch price) (never from the client). Pressing the
 * button again for the same plan returns the open order instead of a new one.
 */
export async function createOrder(
  db: D1DatabaseLike,
  userId: string,
  planInput: unknown,
  config: PaymentConfig,
  now = Date.now(),
  makeCode: (prefix: string) => string = generateOrderCode,
  promoInput?: unknown
): Promise<OrderView> {
  if (!isPlanId(planInput)) throw new InvalidPlanError('invalid_plan');
  const plan = PLANS[planInput];
  // Throws PromoCodeError for a code that cannot be used; checked before any order is touched.
  const promo = promoInput === undefined || promoInput === null || promoInput === '' ? null : await resolvePromo(db, userId, promoInput, now);

  const open = await db
    .prepare(
      `SELECT * FROM payment_orders WHERE user_id = ? AND plan = ? AND status = 'pending' AND expires_at > ?
       ORDER BY created_at DESC LIMIT 1`
    )
    .bind(userId, plan.id, now)
    .first<OrderRow>();
  if (open && (open.promo_code ?? null) === (promo?.code ?? null)) return toView(open, config);
  // Same plan with another code (or none): the old QR must not be paid at the old price.
  if (open) {
    await db.prepare(`UPDATE payment_orders SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'pending'`).bind(now, open.id).run();
  }

  const paidBefore = await db
    .prepare(`SELECT 1 AS x FROM payment_orders WHERE user_id = ? AND status = 'paid' LIMIT 1`)
    .bind(userId)
    .first<{ x: number }>();
  const listAmount = paidBefore ? plan.amount : priceFor(plan, (await launchSlots(db)).left);
  const amount = promo ? discountedAmount(listAmount, promo.percent) : listAmount;

  const expiresAt = now + config.orderTtlMinutes * 60_000;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode(config.orderPrefix);
    try {
      await db
        .prepare(
          promo?.referrerId
            ? `INSERT INTO payment_orders (user_id, order_code, plan, amount, status, expires_at, created_at, updated_at, promo_code, list_amount, referrer_id)
               VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`
            : promo
            ? `INSERT INTO payment_orders (user_id, order_code, plan, amount, status, expires_at, created_at, updated_at, promo_code, list_amount)
               VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)`
            : `INSERT INTO payment_orders (user_id, order_code, plan, amount, status, expires_at, created_at, updated_at)
               VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`
        )
        .bind(...[userId, code, plan.id, amount, expiresAt, now, now, ...(promo ? [promo.code, listAmount] : []), ...(promo?.referrerId ? [promo.referrerId] : [])])
        .run();
    } catch (err) {
      if (/UNIQUE/i.test(String(err))) continue;
      throw err;
    }
    const row = await db.prepare('SELECT * FROM payment_orders WHERE order_code = ?').bind(code).first<OrderRow>();
    if (row) return toView(row, config);
  }
  throw new Error('could not allocate an order code');
}

/** Price of `planInput` for this user with `promoInput` (throws PromoCodeError / InvalidPlanError), for the checkout preview. */
export async function quoteOrder(
  db: D1DatabaseLike,
  userId: string,
  planInput: unknown,
  promoInput: unknown,
  now = Date.now()
): Promise<{ code: string; percent: number; listAmount: number; amount: number }> {
  if (!isPlanId(planInput)) throw new InvalidPlanError('invalid_plan');
  const plan = PLANS[planInput];
  const promo = await resolvePromo(db, userId, promoInput, now);
  const paidBefore = await db
    .prepare(`SELECT 1 AS x FROM payment_orders WHERE user_id = ? AND status = 'paid' LIMIT 1`)
    .bind(userId)
    .first<{ x: number }>();
  const listAmount = paidBefore ? plan.amount : priceFor(plan, (await launchSlots(db)).left);
  // Never the referrer's id: it is another user's account id.
  return { code: promo.code, percent: promo.percent, listAmount, amount: discountedAmount(listAmount, promo.percent) };
}

/** The order's status for its owner only (null for anyone else); a stale pending order becomes expired. */
export async function getOrderStatus(
  db: D1DatabaseLike,
  userId: string,
  orderCode: string,
  now = Date.now()
): Promise<{ status: OrderStatus; plan: string; amount: number; paidAt: string | null; expiresAt: string } | null> {
  if (typeof orderCode !== 'string' || orderCode.length > 32) return null;
  await db
    .prepare(`UPDATE payment_orders SET status = 'expired', updated_at = ? WHERE order_code = ? AND user_id = ? AND status = 'pending' AND expires_at <= ?`)
    .bind(now, orderCode, userId, now)
    .run();
  const row = await db
    .prepare('SELECT * FROM payment_orders WHERE order_code = ? AND user_id = ?')
    .bind(orderCode, userId)
    .first<OrderRow>();
  if (!row) return null;
  return {
    status: row.status,
    plan: row.plan,
    amount: row.amount,
    paidAt: row.paid_at ? new Date(row.paid_at).toISOString() : null,
    expiresAt: new Date(row.expires_at).toISOString(),
  };
}

/* ── Premium grants ─────────────────────────────────────────────────────── */

/**
 * SQL that extends users.premium_expires_at by a plan, atomically and in the same rules as
 * extendPremium(): on top of time left, lifetime stays lifetime. Binds: plan, durationMs (or
 * null for lifetime), now, userId.
 */
const EXTEND_SQL = `UPDATE users SET
    plan = CASE WHEN premium_expires_at >= ${LIFETIME_EXPIRES_AT} THEN plan ELSE ?1 END,
    premium_expires_at = CASE
      WHEN premium_expires_at >= ${LIFETIME_EXPIRES_AT} OR ?2 IS NULL THEN ${LIFETIME_EXPIRES_AT}
      ELSE MIN(MAX(COALESCE(premium_expires_at, 0), ?3) + ?2, ${LIFETIME_EXPIRES_AT})
    END
  WHERE id = ?4`;

/** Owner tool: give a user Premium by hand (refunds, support). days = null means lifetime. */
export async function grantPremium(db: D1DatabaseLike, userId: string, days: number | null, now = Date.now()): Promise<UserPlan> {
  const plan = days === null ? 'premium_lifetime' : 'premium_manual';
  await db.prepare(EXTEND_SQL).bind(plan, days === null ? null : days * 86_400_000, now, userId).run();
  return getUserPlan(db, userId, now);
}

export type AdminPlanUpdate =
  | { mode: 'free' }
  | { mode: 'lifetime' }
  | { mode: 'days'; days: number }
  | { mode: 'date'; expiresAt: number };

/**
 * Owner tool: directly set a user's current plan (free, timed premium, or lifetime).
 * Unlike grantPremium(), this overwrites the current plan and expiry rather than extending.
 */
export async function setUserPlan(
  db: D1DatabaseLike,
  userId: string,
  update: AdminPlanUpdate,
  now = Date.now(),
): Promise<UserPlan | null> {
  const existing = await db.prepare('SELECT id FROM users WHERE id = ?').bind(userId).first<{ id: string }>();
  if (!existing) return null;

  let plan: string;
  let expiresAt: number | null;
  if (update.mode === 'free') {
    plan = 'free';
    expiresAt = null;
  } else if (update.mode === 'lifetime') {
    plan = 'premium_lifetime';
    expiresAt = LIFETIME_EXPIRES_AT;
  } else if (update.mode === 'days') {
    plan = 'premium_manual';
    expiresAt = Math.min(now + Math.round(update.days * 86_400_000), LIFETIME_EXPIRES_AT);
  } else {
    plan = 'premium_manual';
    expiresAt = Math.min(Math.round(update.expiresAt), LIFETIME_EXPIRES_AT);
  }

  await db.prepare('UPDATE users SET plan = ?, premium_expires_at = ? WHERE id = ?').bind(plan, expiresAt, userId).run();
  return getUserPlan(db, userId, now);
}

/* ── SePay webhook ──────────────────────────────────────────────────────── */

export interface SepayPayload {
  id?: unknown;
  gateway?: unknown;
  transactionDate?: unknown;
  accountNumber?: unknown;
  code?: unknown;
  content?: unknown;
  transferType?: unknown;
  transferAmount?: unknown;
  referenceCode?: unknown;
  description?: unknown;
}

export interface WebhookResult {
  status: number;
  body: { success: boolean; error?: string };
  /** One short line for the server log; never contains the Authorization header. */
  log: string;
}

/** Compares two strings in time that depends only on their lengths. */
export function constantTimeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  const n = Math.max(ea.length, eb.length);
  for (let i = 0; i < n; i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

export interface SepayHmacInput {
  signature: string | null;
  timestamp: string | null;
  rawBody: string;
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifySepayHmac(
  secret: string,
  hmac: SepayHmacInput,
  now = Date.now(),
  maxSkewSeconds = 300
): Promise<boolean> {
  const rawSig = hmac.signature?.trim() ?? '';
  if (!rawSig) return false;
  // SePay always sends X-SePay-Timestamp and signs `{timestamp}.{raw_body}`; without it there is
  // no replay window, so a signature alone is refused.
  const rawTs = hmac.timestamp?.trim() ?? '';
  if (!/^\d{1,12}$/.test(rawTs)) return false;
  if (Math.abs(Math.floor(now / 1000) - Number(rawTs)) > maxSkewSeconds) return false;
  const message = `${rawTs}.${hmac.rawBody}`;
  const expectedHex = await hmacSha256Hex(secret, message);
  const normalizedSig = rawSig.toLowerCase();
  return (
    constantTimeEqual(normalizedSig, `sha256=${expectedHex}`) ||
    constantTimeEqual(normalizedSig, expectedHex)
  );
}

const str = (v: unknown): string | null => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : null);

/**
 * Handles one SePay webhook call. Every authenticated call answers 200 {success: true}, also
 * when it is ignored, so SePay does not retry forever; only a bad key/signature (401), missing
 * config (503) or a real failure (thrown, 500) make SePay send it again, and a retry is harmless
 * because a transaction id is never processed twice.
 */
export async function handleSepayWebhook(
  db: D1DatabaseLike,
  config: PaymentConfig | null,
  authorization: string | null,
  payload: SepayPayload,
  now = Date.now(),
  hmac?: SepayHmacInput
): Promise<WebhookResult> {
  const ok = (log: string): WebhookResult => ({ status: 200, body: { success: true }, log });
  if (!config || !config.webhookApiKey) {
    return { status: 503, body: { success: false, error: 'payments_not_configured' }, log: 'sepay: not configured' };
  }
  if (hmac?.signature) {
    const valid = await verifySepayHmac(config.webhookApiKey, hmac, now);
    if (!valid) {
      return { status: 401, body: { success: false, error: 'unauthorized' }, log: 'sepay: bad hmac signature' };
    }
  } else if (!authorization || !constantTimeEqual(authorization.trim(), `Apikey ${config.webhookApiKey}`)) {
    return { status: 401, body: { success: false, error: 'unauthorized' }, log: 'sepay: bad api key' };
  }

  const txId = str(payload.id);
  const amount = typeof payload.transferAmount === 'number' ? payload.transferAmount : Number(payload.transferAmount);
  if (payload.transferType !== 'in') return ok(`sepay tx=${txId}: ignored (not incoming)`);
  const account = str(payload.accountNumber);
  if (account && account !== config.accountNo) return ok(`sepay tx=${txId}: ignored (other account)`);

  const orderCode = extractOrderCode(config.orderPrefix, str(payload.code), str(payload.content), str(payload.description));
  // No code of ours: another project on the shared account, or an ordinary transfer. Store nothing.
  if (!orderCode) return ok(`sepay tx=${txId}: ignored (no ${config.orderPrefix} code)`);
  if (!txId || !Number.isFinite(amount) || amount <= 0) {
    return { status: 400, body: { success: false, error: 'invalid_payload' }, log: `sepay ${orderCode}: invalid payload` };
  }
  const paidAmount = Math.round(amount);
  const raw = JSON.stringify(payload);

  const seen = await db
    .prepare(
      `SELECT 1 AS x FROM payment_orders WHERE gateway_transaction_id = ?1
       UNION ALL SELECT 1 FROM payment_unmatched WHERE gateway_transaction_id = ?1 LIMIT 1`
    )
    .bind(txId)
    .first<{ x: number }>();
  if (seen) return ok(`sepay tx=${txId} ${orderCode}: duplicate, skipped`);

  const unmatched = async (reason: string) => {
    await db
      .prepare(
        `INSERT OR IGNORE INTO payment_unmatched (gateway_transaction_id, order_code, amount, reason, raw_webhook, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(txId, orderCode, paidAmount, reason, raw, now)
      .run();
    return ok(`sepay tx=${txId} ${orderCode} ${paidAmount}: unmatched (${reason})`);
  };

  const order = await db.prepare('SELECT * FROM payment_orders WHERE order_code = ?').bind(orderCode).first<OrderRow>();
  if (!order) return unmatched('no_such_order');
  if (order.status === 'paid') return unmatched('already_paid');
  if (order.status === 'underpaid') return unmatched('order_underpaid');

  if (paidAmount < order.amount) {
    await db
      .prepare(
        `UPDATE payment_orders SET status = 'underpaid', paid_amount = ?, gateway_transaction_id = ?, raw_webhook = ?, updated_at = ?
         WHERE id = ? AND status IN ('pending', 'expired')`
      )
      .bind(paidAmount, txId, raw, now, order.id)
      .run();
    return ok(`sepay tx=${txId} ${orderCode} ${paidAmount}/${order.amount}: underpaid`);
  }

  // Paid in full. Late payments (expired order) are honoured: the money is real.
  const late = order.status === 'expired' || order.expires_at <= now;
  const plan = PLANS[order.plan as PlanId];
  const durationMs = plan ? (plan.durationDays === null ? null : plan.durationDays * 86_400_000) : null;
  await db.batch([
    db
      .prepare(
        `UPDATE payment_orders SET status = 'paid', paid_at = ?, paid_amount = ?, gateway_transaction_id = ?, raw_webhook = ?, updated_at = ?
         WHERE id = ? AND status IN ('pending', 'expired')`
      )
      .bind(now, paidAmount, txId, raw, now, order.id),
    // Runs only if the update above claimed the order for this transaction.
    db
      .prepare(`${EXTEND_SQL} AND EXISTS (SELECT 1 FROM payment_orders WHERE id = ?5 AND gateway_transaction_id = ?6 AND status = 'paid')`)
      .bind(order.plan, durationMs, now, order.user_id, order.id, txId),
    ...(order.referrer_id ? referralGiftStatements(db, order.id, txId, now) : []),
  ]);
  const after = await db
    .prepare('SELECT gateway_transaction_id FROM payment_orders WHERE id = ?')
    .bind(order.id)
    .first<{ gateway_transaction_id: string | null }>();
  if (after?.gateway_transaction_id !== txId) return unmatched('already_paid');
  return ok(`sepay tx=${txId} ${orderCode} ${paidAmount}: paid${late ? ' (late, honoured)' : ''}`);
}
