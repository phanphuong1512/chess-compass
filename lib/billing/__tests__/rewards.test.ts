import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../../db/sqliteAdapter';
import type { D1DatabaseLike } from '../../db/d1';
import { deleteUserData } from '../../db/accountRepository';
import type { PaymentConfig } from '../config';
import { createOrder, getUserPlan, grantPremium, handleSepayWebhook, quoteOrder } from '../paymentRepository';
import { PromoCodeError } from '../promoCodes';
import { ensureReferralCode, getRewards, grantFeedbackGift } from '../rewards';
import { parseReferralCode, renewNoticeDays } from '../rewardRules';
import { LIFETIME_EXPIRES_AT } from '../plans';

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
const NOW = Date.UTC(2026, 11, 28, 10, 0, 0);
const CONFIG: PaymentConfig = { bankName: 'MBBank', accountNo: '0001112223', accountName: 'A', webhookApiKey: 'k', orderPrefix: 'CO', orderTtlMinutes: 30 };

async function freshDb(): Promise<D1DatabaseLike> {
  const raw = new DatabaseSync(':memory:');
  for (const f of readdirSync(MIGRATIONS_DIR).filter((x) => x.endsWith('.sql')).sort()) raw.exec(readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8'));
  const db = wrapNodeSqlite(raw);
  for (const id of ['alice', 'bob', 'carol']) {
    await db.prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)').bind(id, `${id}@example.com`, id, '', NOW, NOW).run();
  }
  return db;
}

const pay = (db: D1DatabaseLike, o: { orderCode: string; amount: number }, id: number, amount = o.amount) =>
  handleSepayWebhook(db, CONFIG, 'Apikey k', { id, accountNumber: CONFIG.accountNo, content: o.orderCode, transferType: 'in', transferAmount: amount }, NOW);
const refused = (reason: string) => (e: unknown) => e instanceof PromoCodeError && e.reason === reason;

test('invite code: stable per user, 10% off a first purchase, referrer id never returned', { skip }, async () => {
  const db = await freshDb();
  const code = await ensureReferralCode(db, 'alice', NOW);
  assert.equal(await ensureReferralCode(db, 'alice', NOW), code);
  assert.equal(parseReferralCode(code.toLowerCase()), code);
  const quote = await quoteOrder(db, 'bob', 'premium_12m', code, NOW);
  assert.deepEqual(quote, { code, percent: 10, listAmount: 69_000, amount: 62_000 });
  const o = await createOrder(db, 'bob', 'premium_12m', CONFIG, NOW, undefined, code);
  assert.equal(o.amount, 62_000);
  assert.ok(!JSON.stringify(o).includes('alice'));
  await assert.rejects(() => createOrder(db, 'alice', 'premium_1m', CONFIG, NOW, undefined, code), refused('own_code'));
});

test('a paid referral gives the referrer 30 days once; retries and later purchases give nothing more', { skip }, async () => {
  const db = await freshDb();
  const code = await ensureReferralCode(db, 'alice', NOW);
  // Two open orders with the code, both paid: only the first purchase counts.
  const a = await createOrder(db, 'bob', 'premium_1m', CONFIG, NOW, undefined, code);
  const b = await createOrder(db, 'bob', 'premium_3m', CONFIG, NOW, undefined, code);
  assert.equal((await getUserPlan(db, 'alice', NOW)).isPremium, false, 'nothing before the payment');
  await pay(db, a, 1);
  await pay(db, a, 1);
  await pay(db, b, 2);
  assert.equal((await getUserPlan(db, 'alice', NOW)).premiumExpiresAt, NOW + 30 * DAY);
  assert.equal((await getUserPlan(db, 'bob', NOW)).premiumExpiresAt, NOW + 120 * DAY);
  assert.equal((await getRewards(db, 'alice', NOW)).friendsPaid, 1);
  await assert.rejects(() => createOrder(db, 'bob', 'premium_1m', CONFIG, NOW, undefined, code), refused('first_purchase_only'));

  // A second friend adds on top; an underpaid order adds nothing.
  const c = await createOrder(db, 'carol', 'premium_1m', CONFIG, NOW, undefined, code);
  await pay(db, c, 3, c.amount - 1000);
  assert.equal((await getRewards(db, 'alice', NOW)).friendsPaid, 1);
  const c2 = await createOrder(db, 'carol', 'premium_1m', CONFIG, NOW, undefined, code);
  await pay(db, c2, 4);
  assert.equal((await getUserPlan(db, 'alice', NOW)).premiumExpiresAt, NOW + 60 * DAY);
});

test('a referrer who deleted their account does not block the payment', { skip }, async () => {
  const db = await freshDb();
  const code = await ensureReferralCode(db, 'alice', NOW);
  const o = await createOrder(db, 'bob', 'premium_1m', CONFIG, NOW, undefined, code);
  await deleteUserData(db, 'alice');
  assert.equal((await pay(db, o, 1)).status, 200);
  assert.ok((await getUserPlan(db, 'bob', NOW)).isPremium);
  await assert.rejects(() => createOrder(db, 'carol', 'premium_1m', CONFIG, NOW, undefined, code), refused('not_found'));
});

test('first feedback gives 30 days once, keeps the bought plan, and survives account deletion', { skip }, async () => {
  const db = await freshDb();
  assert.equal((await getRewards(db, 'alice', NOW)).feedbackGift, true);
  assert.equal(await grantFeedbackGift(db, 'alice', NOW), true);
  assert.equal(await grantFeedbackGift(db, 'alice', NOW), false);
  assert.equal((await getUserPlan(db, 'alice', NOW)).premiumExpiresAt, NOW + 30 * DAY);
  assert.equal((await getRewards(db, 'alice', NOW)).feedbackGift, false);

  await pay(db, await createOrder(db, 'bob', 'premium_12m', CONFIG, NOW), 9);
  await grantFeedbackGift(db, 'bob', NOW);
  const bob = await getUserPlan(db, 'bob', NOW);
  assert.deepEqual([bob.plan, bob.premiumExpiresAt], ['premium_12m', NOW + 395 * DAY]);

  await grantPremium(db, 'carol', null, NOW);
  assert.equal((await getRewards(db, 'carol', NOW)).feedbackGift, false);
  assert.equal(await grantFeedbackGift(db, 'carol', NOW), false);
  assert.equal((await getUserPlan(db, 'carol', NOW)).premiumExpiresAt, LIFETIME_EXPIRES_AT);

  await deleteUserData(db, 'alice');
  await db.prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)').bind('alice', 'a@example.com', 'a', '', NOW, NOW).run();
  assert.equal(await grantFeedbackGift(db, 'alice', NOW), false);
});

test('link codes and the renewal notice', () => {
  assert.equal(parseReferralCode('<script>'), null);
  assert.equal(parseReferralCode(null), null);
  const end = new Date(NOW + 3 * DAY).toISOString();
  assert.equal(renewNoticeDays(end, null, NOW), 3);
  assert.equal(renewNoticeDays(end, end, NOW), null, 'said once per end date');
  assert.equal(renewNoticeDays(new Date(NOW + 8 * DAY).toISOString(), null, NOW), null);
  assert.equal(renewNoticeDays(new Date(NOW - 1).toISOString(), null, NOW), null);
  assert.equal(renewNoticeDays(null, null, NOW), null);
});
