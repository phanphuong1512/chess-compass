import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import type { D1DatabaseLike } from '../d1';
import { deleteUserData } from '../accountRepository';
import { LOCK_MS, loginPassword, MAX_TRIES, registerPassword } from '../passwordRepository';
import { parsePasswordRequest, stretchPassword } from '@/lib/auth/password';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite');
const NOW = 1_800_000_000_000;
const KEY = 'a'.repeat(64);
const BAD = 'b'.repeat(64);
const ann = { email: 'ann@example.com', key: KEY, name: 'Ann' };

let raw: InstanceType<typeof DatabaseSync>;
let db: D1DatabaseLike;
beforeEach(() => {
  raw = new DatabaseSync(':memory:');
  const dir = path.join(__dirname, '..', '..', '..', 'migrations');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) raw.exec(readFileSync(path.join(dir, f), 'utf8'));
  db = wrapNodeSqlite(raw);
});

test('register, then sign in to the same account; the key itself is not stored', async () => {
  const user = await registerPassword(db, ann, NOW);
  assert.ok(user?.id.startsWith('pw_'));
  assert.deepEqual(await loginPassword(db, ann, NOW), user);
  assert.equal(await loginPassword(db, { ...ann, key: BAD }, NOW), 'wrong');
  assert.equal(await loginPassword(db, { email: 'no@example.com', key: KEY }, NOW), 'wrong');
  assert.ok(!JSON.stringify(raw.prepare('SELECT * FROM password_accounts').all()).includes(KEY));
});

test('an email with a Google or a password account cannot be registered', async () => {
  raw.prepare(`INSERT INTO users (id, email, name, created_at, last_login) VALUES ('123', 'Ann@Example.com', 'A', 1, 1)`).run();
  assert.equal(await registerPassword(db, ann, NOW), null);
  const bob = { ...ann, email: 'bob@example.com' };
  const both = await Promise.all([registerPassword(db, bob, NOW), registerPassword(db, bob, NOW)]);
  assert.equal(both.filter(Boolean).length, 1);
  assert.equal(raw.prepare(`SELECT COUNT(*) AS n FROM users WHERE email = 'bob@example.com'`).get().n, 1);
});

test('ten misses lock the account for 15 minutes, and a good sign-in clears the count', async () => {
  await registerPassword(db, ann, NOW);
  for (let i = 1; i < MAX_TRIES; i++) assert.equal(await loginPassword(db, { ...ann, key: BAD }, NOW), 'wrong');
  assert.equal(typeof (await loginPassword(db, ann, NOW)), 'object');
  for (let i = 0; i < MAX_TRIES; i++) assert.equal(await loginPassword(db, { ...ann, key: BAD }, NOW), 'wrong');
  assert.equal(await loginPassword(db, ann, NOW), 'locked');
  assert.equal(typeof (await loginPassword(db, ann, NOW + LOCK_MS)), 'object');
});

test('deleting the account frees the email', async () => {
  const user = await registerPassword(db, ann, NOW);
  await deleteUserData(db, user!.id);
  assert.equal(await loginPassword(db, ann, NOW), 'wrong');
  assert.ok(await registerPassword(db, ann, NOW));
});

test('request bodies are checked', () => {
  assert.deepEqual(parsePasswordRequest({ email: ' Ann@Example.com ', key: KEY }), { email: 'ann@example.com', key: KEY, name: null });
  assert.equal(parsePasswordRequest({ email: 'ann@example.com', key: 'plain password' }), null);
  assert.equal(parsePasswordRequest({ email: 'ann', key: KEY }), null);
  assert.equal(parsePasswordRequest({ email: 'ann@example.com', key: KEY, name: '  ' }), null);
  assert.equal(parsePasswordRequest(null), null);
});

test('the stretched key never changes for the same email and password', async () => {
  // A fixed value: a change here would lock every password account out.
  assert.equal(await stretchPassword('ann@example.com', 'correct horse'), '92f5e5723ee997e0ab971a94c203f4e4af08bff7d637cd9b414b9ed07e8017d2');
});
