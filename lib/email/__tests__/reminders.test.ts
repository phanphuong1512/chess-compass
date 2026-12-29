import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../../db/sqliteAdapter';
import type { D1DatabaseLike } from '../../db/d1';
import { unpaidOrderValue, unpaidPlan } from '../../billing/unpaidOrder';
import { emailRemindersOn, isUnsubscribeToken, setEmailReminders, unsubscribeToken } from '../preference';
import { renderReminder, runReminders, selectReminders } from '../reminders';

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
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 11, 29, 12, 7, 0);

async function freshDb(): Promise<D1DatabaseLike> {
  const raw = new DatabaseSync(':memory:');
  for (const f of readdirSync(MIGRATIONS_DIR).filter((x) => x.endsWith('.sql')).sort()) raw.exec(readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8'));
  return wrapNodeSqlite(raw);
}

/** A user last seen `away` ms ago with `due` reviews due. */
async function user(db: D1DatabaseLike, id: string, away: number, due = 0) {
  await db.prepare('INSERT INTO users (id, email, name, picture, created_at, last_login, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, `${id}@example.com`, id, '', 0, 0, NOW - away).run();
  await setEmailReminders(db, id, true);
  if (!due) return;
  await db.prepare('INSERT INTO study_repertoires (user_id, id, name, color, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, 'r', 'R', 'white', '', 0, 0).run();
  for (let i = 0; i < due; i++) {
    await db.prepare("INSERT OR IGNORE INTO study_nodes (id, fen, created_at) VALUES (?, ?, 0)").bind(`n${i}`, `fen${i}`).run();
    await db.prepare("INSERT INTO study_cards (user_id, id, node_id, repertoire_id, state, due_date) VALUES (?, ?, ?, 'r', 'review', ?)").bind(id, `c${i}`, `n${i}`, NOW - HOUR).run();
  }
}
const order = (db: D1DatabaseLike, id: string, age: number, status = 'expired') =>
  db.prepare('INSERT INTO payment_orders (user_id, order_code, plan, amount, status, expires_at, created_at, updated_at) VALUES (?, ?, ?, 1, ?, 0, ?, 0)').bind(id, `${id}${age}`, 'premium_12m', status, NOW - age).run();
const names = async (db: D1DatabaseLike, now = NOW) => (await selectReminders(db, now)).map((r) => `${r.userId}:${r.kind}`).sort();

test('review reminder: due moves, away 2 to 30 days, only when turned on', { skip }, async () => {
  const db = await freshDb();
  await user(db, 'away', 3 * DAY, 6);
  await user(db, 'active', 1 * DAY, 6);
  await user(db, 'gone', 40 * DAY, 6);
  await user(db, 'few', 3 * DAY, 4);
  await user(db, 'out', 3 * DAY, 6);
  await setEmailReminders(db, 'out', false);
  assert.equal(await emailRemindersOn(db, 'out'), false);
  assert.equal(await emailRemindersOn(db, 'away'), true);
  // Never asked: off.
  await db.prepare("INSERT INTO users (id, email, created_at, last_login) VALUES ('new', 'n@example.com', 0, 0)").run();
  assert.equal(await emailRemindersOn(db, 'new'), false);
  assert.deepEqual(await names(db), ['away:review']);
});

test('checkout reminder: the latest order unpaid, 3 hours to 7 days old, no Premium; it wins over the review one', { skip }, async () => {
  const db = await freshDb();
  await user(db, 'left', 3 * DAY, 6);
  await order(db, 'left', DAY);
  await user(db, 'just', HOUR);
  await order(db, 'just', HOUR);
  await user(db, 'old', DAY);
  await order(db, 'old', 8 * DAY);
  await user(db, 'paid', DAY);
  await order(db, 'paid', 2 * DAY);
  await order(db, 'paid', DAY, 'paid');
  await user(db, 'member', DAY);
  await order(db, 'member', DAY);
  await db.prepare("UPDATE users SET premium_expires_at = ? WHERE id = 'member'").bind(NOW + DAY).run();
  assert.deepEqual(await names(db), ['left:checkout']);
});

test('runReminders: off without a key, once a week, stops after three unanswered, retries after a refusal', { skip }, async () => {
  const db = await freshDb();
  await user(db, 'away', 3 * DAY, 6);
  const calls: Array<{ to: string[]; headers: Record<string, string> }[]> = [];
  let status = 200;
  const send = (async (_url: string, init: RequestInit) => {
    calls.push(JSON.parse(String(init.body)));
    return new Response('{}', { status });
  }) as unknown as typeof fetch;
  const env = { DB: db, AUTH_SECRET: 's', RESEND_API_KEY: 'k', EMAIL_FROM: 'a@b.c' };
  assert.equal(await runReminders({ ...env, RESEND_API_KEY: '' }, NOW, send), 0);
  assert.equal(calls.length, 0);
  status = 500;
  await assert.rejects(() => runReminders(env, NOW, send), /HTTP 500/);
  status = 200;
  assert.equal(await runReminders(env, NOW, send), 1);
  assert.deepEqual(calls[1][0].to, ['away@example.com']);
  assert.match(calls[1][0].headers['List-Unsubscribe'], /^<https:\/\/chesscompass\.app\/api\/email\/unsubscribe\?u=away&t=[0-9a-f]{64}>$/);
  assert.equal(await runReminders(env, NOW + DAY, send), 0);
  assert.equal(await runReminders(env, NOW + 7 * DAY, send), 1);
  assert.equal(await runReminders(env, NOW + 14 * DAY, send), 1);
  assert.equal(await runReminders(env, NOW + 21 * DAY, send), 0);
});

test('unsubscribe token belongs to one user and one secret; names are escaped in the email', async () => {
  const token = await unsubscribeToken('a', 's');
  assert.equal(await isUnsubscribeToken('a', token, 's'), true);
  assert.equal(await isUnsubscribeToken('b', token, 's'), false);
  assert.equal(await isUnsubscribeToken('a', token, 'other'), false);
  assert.equal(await isUnsubscribeToken('a', '', ''), false);
  const mail = renderReminder({ userId: 'a', email: 'a@b.c', name: '<b>x', kind: 'review', due: 7 }, 'https://x/?a=1&b=2');
  assert.ok(mail.html.includes('&lt;b&gt;x') && !mail.html.includes('<b>x'));
  assert.match(mail.subject, /^7 /);
});

test('unpaidPlan: same user, after 10 minutes, within a week, valid plan', () => {
  const v = unpaidOrderValue('a', 'premium_12m', NOW);
  assert.equal(unpaidPlan(v, 'a', NOW + 11 * 60_000), 'premium_12m');
  assert.equal(unpaidPlan(v, 'a', NOW + 60_000), null);
  assert.equal(unpaidPlan(v, 'a', NOW + 8 * DAY), null);
  assert.equal(unpaidPlan(v, 'b', NOW + HOUR), null);
  assert.equal(unpaidPlan('{"userId":"a","plan":"x","at":1}', 'a', NOW), null);
  assert.equal(unpaidPlan('nope', 'a', NOW), null);
});
