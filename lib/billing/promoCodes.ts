import type { D1DatabaseLike } from '@/lib/db/d1';
import { REFERRAL_PERCENT } from './rewardRules';
import { findReferrer } from './rewards';

export const PROMO_MIN_PERCENT = 1;
export const PROMO_MAX_PERCENT = 95;
/** Smallest amount a discounted order can ask for: bank transfers below this are not worth a QR. */
export const PROMO_MIN_AMOUNT = 2_000;

export class PromoCodeError extends Error {
  constructor(public readonly reason: 'invalid' | 'not_found' | 'inactive' | 'expired' | 'used_up' | 'already_used' | 'own_code' | 'first_purchase_only') {
    super(reason);
  }
}

/** Upper-case letters and digits, 3–24 long; anything else is not a code. */
export function normalizeCode(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const code = input.trim().toUpperCase();
  return /^[A-Z0-9]{3,24}$/.test(code) ? code : null;
}

/** Price after `percent` off, rounded to the nearest 1,000 VND, never below PROMO_MIN_AMOUNT (nor above the price). */
export function discountedAmount(amount: number, percent: number): number {
  const raw = Math.round((amount * (100 - percent)) / 100 / 1000) * 1000;
  return Math.min(amount, Math.max(PROMO_MIN_AMOUNT, raw));
}

export interface PromoCodeRow {
  code: string;
  percent: number;
  max_uses: number | null;
  expires_at: number | null;
  active: number;
  note: string | null;
  created_at: number;
}

export interface PromoCodeView {
  code: string;
  percent: number;
  maxUses: number | null;
  expiresAt: string | null;
  active: boolean;
  note: string | null;
  applied: number;
  uniqueUsers: number;
  uses: number;
  revenue: number;
  discountGiven: number;
  lastAppliedAt: string | null;
  createdAt: string;
}

export interface PromoCodeBreakdownItem {
  code: string;
  percent: number;
  applied: number;
  uniqueUsers: number;
  uses: number;
  sharePct: number;
  revenue: number;
  note: string | null;
}

export interface PromoCodesSummary {
  totalCodes: number;
  activeCodes: number;
  totalApplied: number;
  totalPaid: number;
  conversionPct: number;
  totalRevenue: number;
  totalDiscountGiven: number;
  breakdown: PromoCodeBreakdownItem[];
}

async function paidUses(db: D1DatabaseLike, code: string): Promise<number> {
  const row = await db
    .prepare(`SELECT COUNT(*) AS n FROM payment_orders WHERE promo_code = ? AND status = 'paid'`)
    .bind(code)
    .first<{ n: number }>();
  return Number(row?.n ?? 0);
}

/**
 * The code's percent for this user, or a PromoCodeError: unknown, switched off, past its date,
 * out of uses, or already used by this user on a paid order. A code that is no discount code may be
 * another user's invite code, which is for a first purchase only and also names the referrer.
 */
export async function resolvePromo(db: D1DatabaseLike, userId: string, input: unknown, now = Date.now()): Promise<{ code: string; percent: number; referrerId?: string }> {
  const code = normalizeCode(input);
  if (!code) throw new PromoCodeError('invalid');
  let row: PromoCodeRow | null;
  try {
    row = await db.prepare('SELECT * FROM promo_codes WHERE code = ?').bind(code).first<PromoCodeRow>();
  } catch {
    row = null; // migration 0005 not applied yet: no code exists
  }
  if (!row) {
    const referrerId = await findReferrer(db, code);
    if (!referrerId) throw new PromoCodeError('not_found');
    if (referrerId === userId) throw new PromoCodeError('own_code');
    const paid = await db.prepare(`SELECT 1 AS x FROM payment_orders WHERE user_id = ? AND status = 'paid' LIMIT 1`).bind(userId).first<{ x: number }>();
    if (paid) throw new PromoCodeError('first_purchase_only');
    return { code, percent: REFERRAL_PERCENT, referrerId };
  }
  if (!row.active) throw new PromoCodeError('inactive');
  if (row.expires_at !== null && row.expires_at <= now) throw new PromoCodeError('expired');
  if (row.max_uses !== null && (await paidUses(db, code)) >= row.max_uses) throw new PromoCodeError('used_up');
  const mine = await db
    .prepare(`SELECT 1 AS x FROM payment_orders WHERE promo_code = ? AND user_id = ? AND status = 'paid' LIMIT 1`)
    .bind(code, userId)
    .first<{ x: number }>();
  if (mine) throw new PromoCodeError('already_used');
  return { code, percent: row.percent };
}

/* ── Admin ──────────────────────────────────────────────────────────────── */

export interface NewPromoInput {
  code: unknown;
  percent: unknown;
  maxUses?: unknown;
  expiresAt?: unknown;
  note?: unknown;
}

export class PromoInputError extends Error {}

export function parseNewPromo(input: NewPromoInput): { code: string; percent: number; maxUses: number | null; expiresAt: number | null; note: string | null } {
  const code = normalizeCode(input.code);
  if (!code) throw new PromoInputError('code');
  const percent = input.percent;
  if (typeof percent !== 'number' || !Number.isInteger(percent) || percent < PROMO_MIN_PERCENT || percent > PROMO_MAX_PERCENT) {
    throw new PromoInputError('percent');
  }
  let maxUses: number | null = null;
  if (input.maxUses !== undefined && input.maxUses !== null && input.maxUses !== '') {
    if (typeof input.maxUses !== 'number' || !Number.isInteger(input.maxUses) || input.maxUses < 1 || input.maxUses > 1_000_000) {
      throw new PromoInputError('maxUses');
    }
    maxUses = input.maxUses;
  }
  let expiresAt: number | null = null;
  if (input.expiresAt !== undefined && input.expiresAt !== null && input.expiresAt !== '') {
    const t = typeof input.expiresAt === 'string' ? Date.parse(input.expiresAt) : NaN;
    if (!Number.isFinite(t)) throw new PromoInputError('expiresAt');
    expiresAt = t;
  }
  let note: string | null = null;
  if (typeof input.note === 'string' && input.note.trim()) note = input.note.trim().slice(0, 200);
  return { code, percent, maxUses, expiresAt, note };
}

export async function createPromoCode(db: D1DatabaseLike, input: NewPromoInput, now = Date.now()): Promise<PromoCodeView> {
  const p = parseNewPromo(input);
  try {
    await db
      .prepare(
        `INSERT INTO promo_codes (code, percent, max_uses, expires_at, active, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?)`
      )
      .bind(p.code, p.percent, p.maxUses, p.expiresAt, p.note, now, now)
      .run();
  } catch (err) {
    if (/UNIQUE|PRIMARY/i.test(String(err))) throw new PromoInputError('duplicate');
    throw err;
  }
  const list = await listPromoCodes(db);
  return list.find((c) => c.code === p.code)!;
}

export async function updatePromoCode(
  db: D1DatabaseLike,
  originalCodeInput: unknown,
  input: NewPromoInput,
  now = Date.now()
): Promise<PromoCodeView | null> {
  const originalCode = normalizeCode(originalCodeInput);
  if (!originalCode) throw new PromoInputError('code');
  const p = parseNewPromo(input);
  const found = await db.prepare('SELECT 1 AS x FROM promo_codes WHERE code = ?').bind(originalCode).first<{ x: number }>();
  if (!found) return null;
  try {
    await db
      .prepare(
        `UPDATE promo_codes
         SET code = ?, percent = ?, max_uses = ?, expires_at = ?, note = ?, updated_at = ?
         WHERE code = ?`
      )
      .bind(p.code, p.percent, p.maxUses, p.expiresAt, p.note, now, originalCode)
      .run();
  } catch (err) {
    if (/UNIQUE|PRIMARY/i.test(String(err))) throw new PromoInputError('duplicate');
    throw err;
  }
  const list = await listPromoCodes(db);
  return list.find((c) => c.code === p.code) ?? null;
}

export async function setPromoActive(db: D1DatabaseLike, codeInput: unknown, active: boolean, now = Date.now()): Promise<boolean> {
  const code = normalizeCode(codeInput);
  if (!code) return false;
  const found = await db.prepare('SELECT 1 AS x FROM promo_codes WHERE code = ?').bind(code).first<{ x: number }>();
  if (!found) return false;
  await db.prepare('UPDATE promo_codes SET active = ?, updated_at = ? WHERE code = ?').bind(active ? 1 : 0, now, code).run();
  return true;
}

interface PromoStatsRow extends PromoCodeRow {
  applied: number;
  unique_users: number;
  uses: number;
  revenue: number;
  discount_given: number;
  last_applied_at: number | null;
}

export async function listPromoCodes(db: D1DatabaseLike): Promise<PromoCodeView[]> {
  const res = await db
    .prepare(
      `SELECT
         p.*,
         COALESCE(s.applied, 0) AS applied,
         COALESCE(s.unique_users, 0) AS unique_users,
         COALESCE(s.uses, 0) AS uses,
         COALESCE(s.revenue, 0) AS revenue,
         COALESCE(s.discount_given, 0) AS discount_given,
         s.last_applied_at AS last_applied_at
       FROM promo_codes p
       LEFT JOIN (
         SELECT
           promo_code,
           COUNT(*) AS applied,
           COUNT(DISTINCT user_id) AS unique_users,
           SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS uses,
           SUM(CASE WHEN status = 'paid' THEN COALESCE(paid_amount, amount) ELSE 0 END) AS revenue,
           SUM(CASE WHEN status = 'paid' AND list_amount IS NOT NULL AND list_amount > amount THEN list_amount - amount ELSE 0 END) AS discount_given,
           MAX(created_at) AS last_applied_at
         FROM payment_orders
         WHERE promo_code IS NOT NULL
         GROUP BY promo_code
       ) s ON s.promo_code = p.code
       ORDER BY p.created_at DESC`
    )
    .all<PromoStatsRow>();
  return (res.results ?? []).map((r) => ({
    code: r.code,
    percent: r.percent,
    maxUses: r.max_uses,
    expiresAt: r.expires_at === null ? null : new Date(r.expires_at).toISOString(),
    active: !!r.active,
    note: r.note,
    applied: Number(r.applied ?? 0),
    uniqueUsers: Number(r.unique_users ?? 0),
    uses: Number(r.uses ?? 0),
    revenue: Number(r.revenue ?? 0),
    discountGiven: Number(r.discount_given ?? 0),
    lastAppliedAt: r.last_applied_at === null ? null : new Date(r.last_applied_at).toISOString(),
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

/** Roll up promo code applications, paid conversions, revenue, and per-code share for the admin dashboard. */
export function summarizePromoCodes(items: PromoCodeView[], now = Date.now()): PromoCodesSummary {
  let activeCodes = 0;
  let totalApplied = 0;
  let totalPaid = 0;
  let totalRevenue = 0;
  let totalDiscountGiven = 0;

  for (const item of items) {
    const expired = item.expiresAt !== null && Date.parse(item.expiresAt) <= now;
    if (item.active && !expired) activeCodes += 1;
    totalApplied += item.applied;
    totalPaid += item.uses;
    totalRevenue += item.revenue;
    totalDiscountGiven += item.discountGiven;
  }

  const breakdown = items
    .filter((item) => item.applied > 0)
    .sort((a, b) => b.applied - a.applied || b.uses - a.uses || a.code.localeCompare(b.code))
    .map((item) => ({
      code: item.code,
      percent: item.percent,
      applied: item.applied,
      uniqueUsers: item.uniqueUsers,
      uses: item.uses,
      sharePct: totalApplied > 0 ? Math.round((item.applied / totalApplied) * 100) : 0,
      revenue: item.revenue,
      note: item.note,
    }));

  return {
    totalCodes: items.length,
    activeCodes,
    totalApplied,
    totalPaid,
    conversionPct: totalApplied > 0 ? Math.round((totalPaid / totalApplied) * 100) : 0,
    totalRevenue,
    totalDiscountGiven,
    breakdown,
  };
}
