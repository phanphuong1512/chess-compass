import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../../db/sqliteAdapter';
import type { D1DatabaseLike } from '../../db/d1';
import type { PaymentConfig } from '../config';
import { createOrder, launchSlots, getOrderStatus, getUserPlan, grantPremium, setUserPlan, handleSepayWebhook, hmacSha256Hex, InvalidPlanError } from '../paymentRepository';
import { recordUsage } from '../usageRepository';
import { PremiumRequiredError } from '../errors';
import { recordMoves, upsertRepertoire } from '../../db/studyRepository';
import { LAUNCH_SLOTS, LIFETIME_EXPIRES_AT, PLANS } from '../plans';
import { Chess } from 'chess.js';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let DatabaseSync: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch {
  // node:sqlite needs Node >= 22.13
}
const skip = !DatabaseSync;

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 11, 10, 0, 0);
const KEY = 'test-key-123';
const CONFIG: PaymentConfig = {
  bankName: 'MBBank',
  accountNo: '0001112223',
  accountName: 'NGUYEN VAN A',
  webhookApiKey: KEY,
  orderPrefix: 'CO',
  orderTtlMinutes: 30,
};
const AUTH = `Apikey ${KEY}`;

async function freshDb(): Promise<D1DatabaseLike> {
  const raw = new DatabaseSync(':memory:');
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  const db = wrapNodeSqlite(raw);
  for (const id of ['alice', 'bob']) {
    await db
      .prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, `${id}@example.com`, id, '', NOW, NOW)
      .run();
  }
  return db;
}

let codeSeq = 0;
const fixedCode = () => `CO${['7K3QF9XA', 'ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ', '23456789'][codeSeq++ % 5]}`;

function hook(content: string, amount: number, id: number | string = 999001, extra: Record<string, unknown> = {}) {
  return {
    id,
    gateway: 'MBBank',
    transactionDate: '2026-12-11 10:00:00',
    accountNumber: CONFIG.accountNo,
    code: null,
    content,
    transferType: 'in',
    transferAmount: amount,
    referenceCode: 'TEST1',
    description: content,
    ...extra,
  };
}

async function count(db: D1DatabaseLike, sql: string): Promise<number> {
  return Number((await db.prepare(sql).first<{ n: number }>())?.n ?? 0);
}

test('1. price comes from the server; a bad plan is refused', { skip }, async () => {
  const db = await freshDb();
  const order = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW);
  assert.equal(order.amount, 29_000);
  assert.match(order.orderCode, /^CO[A-HJ-NP-Z2-9]{8}$/);
  assert.ok(order.qrUrl.startsWith('https://qr.sepay.vn/img?'));
  assert.ok(order.qrUrl.includes(`des=${order.orderCode}`) && order.qrUrl.includes('amount=29000'));
  assert.equal(order.bankInfo.content, order.orderCode);
  await assert.rejects(() => createOrder(db, 'alice', 'premium_free_forever', CONFIG, NOW), InvalidPlanError);
  await assert.rejects(() => createOrder(db, 'alice', { plan: 'premium_1m', amount: 1 }, CONFIG, NOW), InvalidPlanError);
});

test('2. buying twice for the same plan returns the same open order', { skip }, async () => {
  const db = await freshDb();
  const a = await createOrder(db, 'alice', 'premium_6m', CONFIG, NOW);
  const b = await createOrder(db, 'alice', 'premium_6m', CONFIG, NOW + 60_000);
  assert.equal(a.orderCode, b.orderCode);
  const c = await createOrder(db, 'alice', 'premium_12m', CONFIG, NOW);
  assert.notEqual(a.orderCode, c.orderCode);
  const late = await createOrder(db, 'alice', 'premium_6m', CONFIG, NOW + 31 * 60_000);
  assert.notEqual(a.orderCode, late.orderCode);
});

test('only the owner sees an order; a stale order turns expired', { skip }, async () => {
  const db = await freshDb();
  const o = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW);
  assert.equal(await getOrderStatus(db, 'bob', o.orderCode, NOW), null);
  assert.equal((await getOrderStatus(db, 'alice', o.orderCode, NOW))?.status, 'pending');
  assert.equal((await getOrderStatus(db, 'alice', o.orderCode, NOW + 31 * 60_000))?.status, 'expired');
});

test('3. webhook key: wrong or missing → 401, not configured → 503', { skip }, async () => {
  const db = await freshDb();
  assert.equal((await handleSepayWebhook(db, CONFIG, null, hook('x', 1), NOW)).status, 401);
  assert.equal((await handleSepayWebhook(db, CONFIG, 'Apikey nope', hook('x', 1), NOW)).status, 401);
  assert.equal((await handleSepayWebhook(db, CONFIG, KEY, hook('x', 1), NOW)).status, 401);
  assert.equal((await handleSepayWebhook(db, null, AUTH, hook('x', 1), NOW)).status, 503);
  assert.equal((await handleSepayWebhook(db, { ...CONFIG, webhookApiKey: '' }, 'Apikey ', hook('x', 1), NOW)).status, 503);
});

test('4–6. paid in full grants Premium once, however often SePay calls', { skip }, async () => {
  const db = await freshDb();
  const o = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW, fixedCode);
  const r = await handleSepayWebhook(db, CONFIG, AUTH, hook(o.orderCode, 29_000, 1), NOW + 60_000);
  assert.deepEqual([r.status, r.body], [200, { success: true }]);
  assert.equal((await getOrderStatus(db, 'alice', o.orderCode, NOW))?.status, 'paid');
  const plan = await getUserPlan(db, 'alice', NOW + 60_000);
  assert.ok(plan.isPremium);
  assert.equal(plan.premiumExpiresAt, NOW + 60_000 + 30 * DAY);

  // 5. the same webhook again
  await handleSepayWebhook(db, CONFIG, AUTH, hook(o.orderCode, 29_000, 1), NOW + 120_000);
  // 6. another transaction id for the same order
  await handleSepayWebhook(db, CONFIG, AUTH, hook(o.orderCode, 29_000, 2), NOW + 180_000);
  assert.equal((await getUserPlan(db, 'alice', NOW)).premiumExpiresAt, NOW + 60_000 + 30 * DAY);
  // the second payment is kept for a refund
  assert.equal(await count(db, "SELECT COUNT(*) AS n FROM payment_unmatched WHERE reason = 'already_paid'"), 1);
});

test('7. underpaid: no Premium', { skip }, async () => {
  const db = await freshDb();
  const o = await createOrder(db, 'alice', 'premium_6m', CONFIG, NOW, fixedCode);
  await handleSepayWebhook(db, CONFIG, AUTH, hook(o.orderCode, 98_000, 7), NOW);
  assert.equal((await getOrderStatus(db, 'alice', o.orderCode, NOW))?.status, 'underpaid');
  assert.equal((await getUserPlan(db, 'alice', NOW)).isPremium, false);
});

test("8–9. another project's transfer and outgoing money are ignored and not stored", { skip }, async () => {
  const db = await freshDb();
  const r = await handleSepayWebhook(db, CONFIG, AUTH, hook('ITV12P34567', 29_000, 8), NOW);
  assert.deepEqual([r.status, r.body], [200, { success: true }]);
  const out = await handleSepayWebhook(db, CONFIG, AUTH, hook('CO7K3QF9XA', 29_000, 9, { transferType: 'out' }), NOW);
  assert.equal(out.status, 200);
  const other = await handleSepayWebhook(db, CONFIG, AUTH, hook('CO7K3QF9XA', 29_000, 10, { accountNumber: '999' }), NOW);
  assert.equal(other.status, 200);
  assert.equal(await count(db, 'SELECT COUNT(*) AS n FROM payment_unmatched'), 0);
  assert.equal(await count(db, "SELECT COUNT(*) AS n FROM payment_orders WHERE status != 'pending'"), 0);
});

test('10. code inside bank text or in lower case still matches', { skip }, async () => {
  const db = await freshDb();
  const o = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW, () => 'CO7K3QF9XA');
  await handleSepayWebhook(db, CONFIG, AUTH, hook(`MBVCB.123456.${o.orderCode.toLowerCase()}.CT tu 0123 NGUYEN VAN A`, 29_000, 11), NOW);
  assert.equal((await getOrderStatus(db, 'alice', o.orderCode, NOW))?.status, 'paid');
});

test('11. 10 days left + 30-day plan = 40 days', { skip }, async () => {
  const db = await freshDb();
  await db.prepare("UPDATE users SET plan = 'premium_1m', premium_expires_at = ? WHERE id = 'alice'").bind(NOW + 10 * DAY).run();
  const o = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW, fixedCode);
  await handleSepayWebhook(db, CONFIG, AUTH, hook(o.orderCode, 29_000, 12), NOW);
  assert.equal((await getUserPlan(db, 'alice', NOW)).premiumExpiresAt, NOW + 40 * DAY);
});

test('late payment in full is honoured; unknown code is logged', { skip }, async () => {
  const db = await freshDb();
  const o = await createOrder(db, 'alice', 'premium_lifetime', CONFIG, NOW, fixedCode);
  await getOrderStatus(db, 'alice', o.orderCode, NOW + 3600_000); // expires
  await handleSepayWebhook(db, CONFIG, AUTH, hook(o.orderCode, 599_000, 13), NOW + 3600_000);
  const plan = await getUserPlan(db, 'alice', NOW);
  assert.ok(plan.isLifetime && plan.premiumExpiresAt === LIFETIME_EXPIRES_AT);
  await handleSepayWebhook(db, CONFIG, AUTH, hook('COZZZZZZZZ', 29_000, 14), NOW);
  assert.equal(await count(db, "SELECT COUNT(*) AS n FROM payment_unmatched WHERE reason = 'no_such_order'"), 1);
});

test('grantPremium adds days by hand', { skip }, async () => {
  const db = await freshDb();
  const p = await grantPremium(db, 'bob', 7, NOW);
  assert.equal(p.premiumExpiresAt, NOW + 7 * DAY);
});

test('setUserPlan overwrites user plan between free, timed, and lifetime', { skip }, async () => {
  const db = await freshDb();
  const timed = await setUserPlan(db, 'bob', { mode: 'days', days: 14 }, NOW);
  assert.ok(timed && timed.isPremium && !timed.isLifetime);
  assert.equal(timed.premiumExpiresAt, NOW + 14 * DAY);

  const life = await setUserPlan(db, 'bob', { mode: 'lifetime' }, NOW);
  assert.ok(life && life.isPremium && life.isLifetime);
  assert.equal(life.premiumExpiresAt, LIFETIME_EXPIRES_AT);

  const free = await setUserPlan(db, 'bob', { mode: 'free' }, NOW);
  assert.ok(free && !free.isPremium && !free.isLifetime);
  assert.equal(free.premiumExpiresAt, null);

  const missing = await setUserPlan(db, 'nonexistent', { mode: 'free' }, NOW);
  assert.equal(missing, null);
});

test('12. free limits: usage past the cap needs Premium; Premium and expiry', { skip }, async () => {
  const db = await freshDb();
  for (let i = 0; i < 5; i++) await recordUsage(db, 'alice', 'scout', `player${i}`, false, NOW);
  await recordUsage(db, 'alice', 'scout', 'player0', false, NOW); // same player again is free
  await assert.rejects(() => recordUsage(db, 'alice', 'scout', 'player5', false, NOW), PremiumRequiredError);
  const ok = await recordUsage(db, 'alice', 'scout', 'player5', true, NOW);
  assert.equal(ok.limit, null);
  // next month starts again
  await recordUsage(db, 'alice', 'scout', 'player6', false, Date.UTC(2027, 0, 2));

  await db.prepare("UPDATE users SET premium_expires_at = ? WHERE id = 'bob'").bind(NOW - 1).run();
  assert.equal((await getUserPlan(db, 'bob', NOW)).isPremium, false);
});

test('12. line cap is enforced on the server for free users', { skip }, async () => {
  const db = await freshDb();
  await upsertRepertoire(db, 'alice', { id: 'r1', name: 'Rep', color: 'white' });
  const after = (fen: string, san: string) => {
    const c = new Chess(fen);
    c.move(san);
    return c.fen();
  };
  const start = new Chess().fen();
  const e4 = after(start, 'e4');
  const d4 = after(start, 'd4');
  const c4 = after(start, 'c4');
  await recordMoves(db, 'alice', 'r1', [{ fromFen: start, san: 'e4', toFen: e4 }, { fromFen: start, san: 'd4', toFen: d4 }], { lineLimit: 2 });
  await assert.rejects(
    () => recordMoves(db, 'alice', 'r1', [{ fromFen: start, san: 'c4', toFen: c4 }], { lineLimit: 2 }),
    PremiumRequiredError
  );
  // extending a line at the cap is fine
  const e4e5 = after(e4, 'e5');
  await recordMoves(db, 'alice', 'r1', [{ fromFen: e4, san: 'e5', toFen: e4e5 }], { lineLimit: 2 });
  // Premium (no limit)
  await recordMoves(db, 'alice', 'r1', [{ fromFen: start, san: 'c4', toFen: c4 }], { lineLimit: null });
});

test('13. SePay HMAC-SHA256 signature verification (valid, tampered, expired)', { skip }, async () => {
  const db = await freshDb();
  const o = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW, fixedCode);
  const bodyObj = hook(o.orderCode, 29_000, 999100);
  const rawBody = JSON.stringify(bodyObj);
  const ts = String(Math.floor(NOW / 1000));
  const sigHex = await hmacSha256Hex(KEY, `${ts}.${rawBody}`);

  // Tampered body -> 401
  const tampered = await handleSepayWebhook(db, CONFIG, null, bodyObj, NOW, {
    signature: `sha256=${sigHex}`,
    timestamp: ts,
    rawBody: rawBody.replace('29000', '99999'),
  });
  assert.equal(tampered.status, 401);

  // Expired timestamp (> 300s skew) -> 401
  const expired = await handleSepayWebhook(db, CONFIG, null, bodyObj, NOW + 301_000, {
    signature: `sha256=${sigHex}`,
    timestamp: ts,
    rawBody,
  });
  assert.equal(expired.status, 401);

  // Signature without a timestamp -> 401 (no replay window)
  const noTs = await handleSepayWebhook(db, CONFIG, null, bodyObj, NOW, { signature: `sha256=${sigHex}`, timestamp: null, rawBody });
  assert.equal(noTs.status, 401);

  // Valid HMAC -> 200 and grants Premium
  const ok = await handleSepayWebhook(db, CONFIG, null, bodyObj, NOW + 5_000, {
    signature: `sha256=${sigHex}`,
    timestamp: ts,
    rawBody,
  });
  assert.equal(ok.status, 200);
  const plan = await getUserPlan(db, 'alice', NOW + 5_000);
  assert.equal(plan.isPremium, true);
  assert.equal(plan.plan, 'premium_1m');
});

test('launch price holds for the first LAUNCH_SLOTS paying users, then the list price applies', { skip }, async () => {
  const db = await freshDb();
  const insertPaid = async (userId: string, i: number) => {
    await db
      .prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(userId, `${userId}@example.com`, userId, '', NOW, NOW)
      .run();
    await db
      .prepare(
        `INSERT INTO payment_orders (user_id, order_code, plan, amount, status, paid_at, expires_at, created_at, updated_at)
         VALUES (?, ?, 'premium_1m', 20000, 'paid', ?, ?, ?, ?)`
      )
      .bind(userId, `COPAID${String(i).padStart(4, '0')}`, NOW, NOW, NOW, NOW)
      .run();
  };
  for (let i = 0; i < LAUNCH_SLOTS - 1; i++) await insertPaid(`u${i}`, i);
  assert.deepEqual(await launchSlots(db), { total: LAUNCH_SLOTS, used: LAUNCH_SLOTS - 1, left: 1 });
  assert.equal((await createOrder(db, 'alice', 'premium_12m', CONFIG, NOW)).amount, PLANS.premium_12m.amount);

  await insertPaid('u-last', 999);
  assert.equal((await launchSlots(db)).left, 0);
  // Alice's open order keeps the price it was made with; a new plan is priced at list.
  assert.equal((await createOrder(db, 'alice', 'premium_12m', CONFIG, NOW + 1)).amount, PLANS.premium_12m.amount);
  assert.equal((await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW)).amount, PLANS.premium_1m.listAmount);
  // Someone who already paid during the launch keeps the launch price.
  assert.equal((await createOrder(db, 'u0', 'premium_6m', CONFIG, NOW)).amount, PLANS.premium_6m.amount);
});

/* ── Promo codes ─────────────────────────────────────────────────────────── */

test('promo: discountedAmount rounds to 1,000 and keeps a floor', async () => {
  const { discountedAmount, normalizeCode } = await import('../promoCodes');
  assert.equal(discountedAmount(19_000, 50), 10_000);
  assert.equal(discountedAmount(199_000, 10), 179_000);
  assert.equal(discountedAmount(3_000, 95), 2_000);
  assert.equal(normalizeCode(' giam50 '), 'GIAM50');
  assert.equal(normalizeCode('a b'), null);
});

test('promo: order priced on the server from the code; used codes and bad codes refused', { skip }, async () => {
  const { createPromoCode, listPromoCodes, setPromoActive, PromoCodeError, PromoInputError } = await import('../promoCodes');
  const db = await freshDb();
  await createPromoCode(db, { code: 'half', percent: 50, maxUses: 1 }, NOW);
  await assert.rejects(() => createPromoCode(db, { code: 'HALF', percent: 50 }, NOW), PromoInputError);
  await assert.rejects(() => createPromoCode(db, { code: 'BIG', percent: 100 }, NOW), PromoInputError);

  const plain = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW, fixedCode);
  assert.equal(plain.promoCode, null);
  const o = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW + 1000, fixedCode, 'half');
  assert.equal(o.promoCode, 'HALF');
  assert.equal(o.listAmount, plain.amount);
  assert.equal(o.amount, Math.max(2000, Math.round(plain.amount / 2 / 1000) * 1000));
  // The plain QR for the same plan is no longer payable.
  assert.equal((await getOrderStatus(db, 'alice', plain.orderCode, NOW + 2000))!.status, 'expired');

  await assert.rejects(() => createOrder(db, 'alice', 'premium_1m', CONFIG, NOW, fixedCode, 'NOPE'), PromoCodeError);
  const r = await handleSepayWebhook(db, CONFIG, AUTH, hook(`pay ${o.orderCode}`, o.amount, 555001), NOW + 5000);
  assert.equal(r.status, 200);
  assert.equal((await listPromoCodes(db))[0].uses, 1);
  // max_uses reached for everyone.
  await assert.rejects(() => createOrder(db, 'bob', 'premium_1m', CONFIG, NOW, fixedCode, 'HALF'), (e: unknown) => e instanceof PromoCodeError && e.reason === 'used_up');
  await createPromoCode(db, { code: 'OFF', percent: 10 }, NOW);
  await setPromoActive(db, 'off', false, NOW);
  await assert.rejects(() => createOrder(db, 'bob', 'premium_1m', CONFIG, NOW, fixedCode, 'OFF'), (e: unknown) => e instanceof PromoCodeError && e.reason === 'inactive');
});

test('promo: admin stats count applications, unique users, paid uses, revenue, and per-code shares', { skip }, async () => {
  const { createPromoCode, listPromoCodes, summarizePromoCodes } = await import('../promoCodes');
  const db = await freshDb();

  await createPromoCode(db, { code: 'DT1501', percent: 20, note: 'Friend campaign' }, NOW);
  await createPromoCode(db, { code: 'OPEN10', percent: 10 }, NOW + 10);
  await createPromoCode(db, { code: 'OLD5', percent: 5, expiresAt: new Date(NOW - 1_000).toISOString() }, NOW + 20);

  // Alice applies DT1501 twice (first expired/re-created, second paid), Bob applies DT1501 (pending).
  const a1 = await createOrder(db, 'alice', 'premium_1m', CONFIG, NOW + 100, undefined, 'DT1501');
  const a2 = await createOrder(db, 'alice', 'premium_lifetime', CONFIG, NOW + 200, undefined, 'DT1501');
  await createOrder(db, 'bob', 'premium_6m', CONFIG, NOW + 300, undefined, 'DT1501');

  // Bob also applies OPEN10 and pays for it.
  const b1 = await createOrder(db, 'bob', 'premium_1m', CONFIG, NOW + 400, undefined, 'OPEN10');

  // Pay a2 (DT1501) and b1 (OPEN10)
  const r1 = await handleSepayWebhook(db, CONFIG, AUTH, hook(`pay ${a2.orderCode}`, a2.amount, 888001), NOW + 500);
  const r2 = await handleSepayWebhook(db, CONFIG, AUTH, hook(`pay ${b1.orderCode}`, b1.amount, 888002), NOW + 600);
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);

  const list = await listPromoCodes(db);
  const dt = list.find((c) => c.code === 'DT1501')!;
  const open = list.find((c) => c.code === 'OPEN10')!;
  const old = list.find((c) => c.code === 'OLD5')!;

  assert.equal(a1.promoCode, 'DT1501');
  assert.equal(dt.applied, 3);
  assert.equal(dt.uniqueUsers, 2);
  assert.equal(dt.uses, 1);
  assert.equal(dt.revenue, a2.amount);
  assert.equal(dt.discountGiven, (a2.listAmount ?? 0) - a2.amount);
  assert.equal(dt.lastAppliedAt, new Date(NOW + 300).toISOString());

  assert.equal(open.applied, 1);
  assert.equal(open.uniqueUsers, 1);
  assert.equal(open.uses, 1);
  assert.equal(open.revenue, b1.amount);
  assert.equal(open.discountGiven, (b1.listAmount ?? 0) - b1.amount);

  assert.equal(old.applied, 0);
  assert.equal(old.uniqueUsers, 0);
  assert.equal(old.uses, 0);
  assert.equal(old.revenue, 0);
  assert.equal(old.lastAppliedAt, null);

  const summary = summarizePromoCodes(list, NOW + 1_000);
  assert.equal(summary.totalCodes, 3);
  assert.equal(summary.activeCodes, 2);
  assert.equal(summary.totalApplied, 4);
  assert.equal(summary.totalPaid, 2);
  assert.equal(summary.conversionPct, 50);
  assert.equal(summary.totalRevenue, a2.amount + b1.amount);
  assert.equal(summary.totalDiscountGiven, ((a2.listAmount ?? 0) - a2.amount) + ((b1.listAmount ?? 0) - b1.amount));

  assert.deepEqual(
    summary.breakdown.map((b) => ({ code: b.code, applied: b.applied, sharePct: b.sharePct, uses: b.uses })),
    [
      { code: 'DT1501', applied: 3, sharePct: 75, uses: 1 },
      { code: 'OPEN10', applied: 1, sharePct: 25, uses: 1 },
    ]
  );
});
