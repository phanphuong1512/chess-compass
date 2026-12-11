import type { D1DatabaseLike } from '@/lib/db/d1';

export const PROMO_MIN_PERCENT = 1;
export const PROMO_MAX_PERCENT = 95;
/** Smallest amount a discounted order can ask for: bank transfers below this are not worth a QR. */
export const PROMO_MIN_AMOUNT = 2_000;

export class PromoCodeError extends Error {
  constructor(public readonly reason: 'invalid' | 'not_found' | 'inactive' | 'expired' | 'used_up' | 'already_used') {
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
  uses: number;
  createdAt: string;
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
 * out of uses, or already used by this user on a paid order.
 */
export async function resolvePromo(db: D1DatabaseLike, userId: string, input: unknown, now = Date.now()): Promise<{ code: string; percent: number }> {
  const code = normalizeCode(input);
  if (!code) throw new PromoCodeError('invalid');
  let row: PromoCodeRow | null;
  try {
    row = await db.prepare('SELECT * FROM promo_codes WHERE code = ?').bind(code).first<PromoCodeRow>();
  } catch {
    row = null; // migration 0005 not applied yet: no code exists
  }
  if (!row) throw new PromoCodeError('not_found');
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

export async function setPromoActive(db: D1DatabaseLike, codeInput: unknown, active: boolean, now = Date.now()): Promise<boolean> {
  const code = normalizeCode(codeInput);
  if (!code) return false;
  const found = await db.prepare('SELECT 1 AS x FROM promo_codes WHERE code = ?').bind(code).first<{ x: number }>();
  if (!found) return false;
  await db.prepare('UPDATE promo_codes SET active = ?, updated_at = ? WHERE code = ?').bind(active ? 1 : 0, now, code).run();
  return true;
}

export async function listPromoCodes(db: D1DatabaseLike): Promise<PromoCodeView[]> {
  const res = await db
    .prepare(
      `SELECT p.*, (SELECT COUNT(*) FROM payment_orders o WHERE o.promo_code = p.code AND o.status = 'paid') AS uses
       FROM promo_codes p ORDER BY p.created_at DESC`
    )
    .all<PromoCodeRow & { uses: number }>();
  return (res.results ?? []).map((r) => ({
    code: r.code,
    percent: r.percent,
    maxUses: r.max_uses,
    expiresAt: r.expires_at === null ? null : new Date(r.expires_at).toISOString(),
    active: !!r.active,
    note: r.note,
    uses: Number(r.uses ?? 0),
    createdAt: new Date(r.created_at).toISOString(),
  }));
}
