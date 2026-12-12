import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import type { D1DatabaseLike } from '../d1';
import { isOnboarded, listLinkedAccounts, markOnboarded, replaceLinkedAccounts } from '../linkedAccountsRepository';
import { deleteUserData } from '../accountRepository';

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

/** Applies migrations up to (not including) `stopBefore`, adds users, then applies the rest. */
function freshDb(stopBefore = '0008'): D1DatabaseLike {
  const raw = new DatabaseSync(':memory:');
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  const run = (f: string) => raw.exec(readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8'));
  files.filter((f) => f < stopBefore).forEach(run);
  // "old" signed up before migration 0008 ran.
  raw.prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)').run('old', 'old@x.test', 'Old', '', 1000, 1000);
  files.filter((f) => f >= stopBefore).forEach(run);
  for (const id of ['alice', 'bob']) {
    raw.prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)').run(id, `${id}@x.test`, id, '', 2000, 2000);
  }
  return wrapNodeSqlite(raw);
}

test('accounts are stored per user, in order, validated', { skip }, async () => {
  const db = freshDb();
  const stored = await replaceLinkedAccounts(db, 'alice', [
    { platform: 'lichess', username: ' Alice_L ' },
    { platform: 'chesscom', username: 'alice-c' },
    { platform: 'lichess', username: 'alice_l' }, // duplicate (case)
    { platform: 'chess24', username: 'x' }, // unknown platform
    { platform: 'lichess', username: 'bad name!' }, // invalid username
  ]);
  assert.deepEqual(stored, [
    { platform: 'lichess', username: 'Alice_L' },
    { platform: 'chesscom', username: 'alice-c' },
  ]);
  assert.deepEqual(await listLinkedAccounts(db, 'alice'), stored);
  assert.deepEqual(await listLinkedAccounts(db, 'bob'), []);
});

test('replacing the list removes accounts no longer in it', { skip }, async () => {
  const db = freshDb();
  await replaceLinkedAccounts(db, 'alice', [{ platform: 'lichess', username: 'a1' }, { platform: 'lichess', username: 'a2' }]);
  await replaceLinkedAccounts(db, 'alice', [{ platform: 'lichess', username: 'a2' }]);
  assert.deepEqual(await listLinkedAccounts(db, 'alice'), [{ platform: 'lichess', username: 'a2' }]);
});

test('at most 10 accounts are kept', { skip }, async () => {
  const db = freshDb();
  const many = Array.from({ length: 14 }, (_, i) => ({ platform: 'lichess', username: `p${i}` }));
  assert.equal((await replaceLinkedAccounts(db, 'alice', many)).length, 10);
});

test('new users are not onboarded; users from before the migration are', { skip }, async () => {
  const db = freshDb();
  assert.equal(await isOnboarded(db, 'old'), true);
  assert.equal(await isOnboarded(db, 'alice'), false);
  await markOnboarded(db, 'alice', 5000);
  assert.equal(await isOnboarded(db, 'alice'), true);
  assert.equal(await isOnboarded(db, 'bob'), false);
});

test('deleting an account deletes its linked accounts only', { skip }, async () => {
  const db = freshDb();
  await replaceLinkedAccounts(db, 'alice', [{ platform: 'lichess', username: 'a1' }]);
  await replaceLinkedAccounts(db, 'bob', [{ platform: 'chesscom', username: 'b1' }]);
  await deleteUserData(db, 'alice');
  assert.deepEqual(await listLinkedAccounts(db, 'alice'), []);
  assert.deepEqual(await listLinkedAccounts(db, 'bob'), [{ platform: 'chesscom', username: 'b1' }]);
});
