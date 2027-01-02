import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '@/lib/db/sqliteAdapter';
import { deleteUserData } from '@/lib/db/accountRepository';
import { loadSignalData } from '@/lib/db/signalRepository';
import { buildImprovement, type SignalData, type UsageRow } from '@/lib/admin/signals';
import { dayKey } from '@/lib/admin/metrics';
import { MAX_EVENTS, parseUsageEvents } from '../events';
import { recordUsage } from '../repository';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite');

const NOW = Date.parse('2027-01-20T05:00:00Z');
const DAY = 86_400_000;

function freshDb() {
  const raw = new DatabaseSync(':memory:');
  const dir = path.join(__dirname, '..', '..', '..', 'migrations');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) raw.exec(readFileSync(path.join(dir, f), 'utf8'));
  return { raw, db: wrapNodeSqlite(raw) };
}

test('only listed names are accepted, each once', () => {
  assert.deepEqual(parseUsageEvents(['seen:pricing-buy', 'seen:pricing-buy', 'page:scout', 'page:/secret', 'seen:toString', 'click:x', 'limit:scout', 'page:scout:extra', 7]), [
    { kind: 'seen', subject: 'pricing-buy' },
    { kind: 'page', subject: 'scout' },
    { kind: 'limit', subject: 'scout' },
  ]);
  assert.deepEqual(parseUsageEvents({ a: 1 }), []);
  assert.equal(parseUsageEvents([...Array(MAX_EVENTS).fill('x'), 'page:scout']).length, 0);
});

test('counts add up per day, signed-out use has no id, and go with the account', async () => {
  const { raw, db } = freshDb();
  raw.prepare(`INSERT INTO users (id, email, name, created_at, last_login) VALUES ('u1', 'a@x', 'A', ?, ?)`).run(NOW, NOW);
  const seen = [{ kind: 'seen' as const, subject: 'pricing-buy' }];
  await recordUsage(db, '', seen, NOW);
  await recordUsage(db, '', seen, NOW);
  await recordUsage(db, 'u1', seen, NOW);
  await recordUsage(db, 'u1', seen, NOW - 20 * DAY);
  const { usage, usageSince } = await loadSignalData(db, NOW);
  assert.equal(usageSince, dayKey(NOW - 20 * DAY));
  const pick = (current: boolean, signedIn: boolean) => usage!.find((r) => r.current === current && r.signedIn === signedIn);
  assert.deepEqual([pick(true, false)?.sessions, pick(true, false)?.people, pick(true, true)?.people, pick(false, true)?.sessions], [2, 0, 1, 1]);
  await deleteUserData(db, 'u1');
  assert.equal((raw.prepare('SELECT COUNT(*) AS n FROM product_events').get() as { n: number }).n, 1);
});

test('checkout, limit and feedback figures come from the stored rows', async () => {
  const { raw, db } = freshDb();
  const user = raw.prepare(`INSERT INTO users (id, email, name, created_at, last_login) VALUES (?, ?, 'N', ?, ?)`);
  const order = raw.prepare(`INSERT INTO payment_orders (user_id, order_code, plan, amount, status, expires_at, created_at, updated_at) VALUES (?, ?, 'p', 1, ?, 0, ?, ?)`);
  for (const id of ['a', 'b', 'c']) user.run(id, `${id}@x`, NOW, NOW);
  order.run('a', '1', 'expired', NOW - DAY, NOW);
  order.run('a', '2', 'paid', NOW - DAY, NOW);
  order.run('b', '3', 'pending', NOW - DAY, NOW);
  const use = raw.prepare(`INSERT INTO usage_events (user_id, kind, period, subject, created_at) VALUES (?, 'scout', '2027-01', ?, 0)`);
  for (let i = 0; i < 5; i++) for (const id of ['b', 'c']) use.run(id, `s${i}`);
  raw.prepare(`INSERT INTO feedback (user_id, category, message, created_at) VALUES ('a', 'bug', 'm', ?)`).run(NOW - 4 * DAY);
  const s = await loadSignalData(db, NOW);
  assert.deepEqual([s.checkout, s.atLimit, s.oldFeedback], [{ opened: 2, paid: 1 }, { people: 2, ordered: 1 }, 1]);
});

const quiet: SignalData = { usage: [], usageSince: null, checkout: { opened: 0, paid: 0 }, atLimit: { people: 0, ordered: 0 }, oldFeedback: 0 };
const data = (funnel: Array<[string, number]>) => ({ funnel: funnel.map(([label, count]) => ({ label, count, pct: 0 })), kpis: {} as never });
const row = (kind: UsageRow['kind'], subject: string, sessions: number, current = true): UsageRow => ({ kind, subject, sessions, current, signedIn: true, people: 1 });

test('the largest problem comes first and small samples are left out', () => {
  const r = buildImprovement(data([['Signed up', 100], ['Created a repertoire', 40], ['Built 10+ moves', 35]]), { users: [], visits: null }, { ...quiet, checkout: { opened: 10, paid: 3 }, atLimit: { people: 4, ordered: 0 } }, NOW);
  assert.deepEqual(r.signals.map((s) => [s.id, s.affected]), [['funnel', 60], ['checkout', 7]]);
});

test('a button seen often and rarely clicked, a drop, a quick exit and errors are listed', () => {
  const usage = [
    row('seen', 'premium-banner', 200), row('click', 'premium-banner', 2),
    row('seen', 'pricing-buy', 50), row('click', 'pricing-buy', 5), row('seen', 'pricing-buy', 50, false), row('click', 'pricing-buy', 10, false),
    row('seen', 'scan-sheet', 10),
    row('page', 'scout', 40), row('quick', 'scout', 20), row('error', 'scout', 3),
  ];
  const r = buildImprovement(data([]), { users: [], visits: null }, { ...quiet, usage }, NOW);
  assert.deepEqual(r.signals.map((s) => s.id), ['cta-premium-banner', 'cta-drop-pricing-buy', 'quick-scout', 'error-scout']);
  assert.deepEqual(r.ctas.map((c) => [c.id, c.rate, c.change]), [['premium-banner', 1, null], ['pricing-buy', 10, -10], ['scan-sheet', null, null]]);
});

test('regular users who stopped are named, and first-week loss is counted', () => {
  const visit = (userId: string, ago: number) => ({ userId, day: dayKey(NOW - ago * DAY), lastAt: 0, activeSeconds: 0 });
  const user = (id: string, ago: number) => ({ id, email: `${id}@x`, name: id.toUpperCase(), createdAt: NOW - ago * DAY, premiumExpiresAt: null, lastSeenAt: null });
  const users = [user('old', 90), ...['n1', 'n2', 'n3', 'n4', 'n5'].map((id) => user(id, 20))];
  const visits = [...[16, 17, 18, 19, 20, 21].map((d) => visit('old', d)), visit('n1', 18), ...['n2', 'n3', 'n4', 'n5'].map((id) => visit(id, 20))];
  const r = buildImprovement(data([]), { users, visits }, quiet, NOW);
  assert.deepEqual(r.signals.map((s) => [s.id, s.affected]), [['first-week', 4], ['regulars', 1]]);
  assert.match(String(r.signals[1].params.who), /OLD/);
});
