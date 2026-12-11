import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import type { D1DatabaseLike } from '../d1';
import {
  FEEDBACK_RATE_LIMIT,
  FEEDBACK_RATE_WINDOW_MS,
  FeedbackRateLimitError,
  insertFeedback,
  listFeedbackForAdmin,
  setFeedbackResolved,
} from '../feedbackRepository';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let DatabaseSync: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch {
  // node:sqlite needs Node >= 22.13
}

async function freshDb(): Promise<D1DatabaseLike> {
  const raw = new DatabaseSync(':memory:');
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  const db = wrapNodeSqlite(raw);
  await db
    .prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)')
    .bind('alice', 'alice@example.com', 'Alice', '', 0, 0)
    .run();
  return db;
}

const NOW = Date.UTC(2026, 11, 11, 12);

describe('feedbackRepository', { skip: !DatabaseSync && 'node:sqlite unavailable' }, () => {
  test('stores messages and lists them newest first with the sender', async () => {
    const db = await freshDb();
    await insertFeedback(db, 'alice', { category: 'bug', message: 'first', page: '/repertoire' }, NOW - 1000);
    await insertFeedback(db, 'alice', { category: 'idea', message: 'second', page: null }, NOW);
    const items = await listFeedbackForAdmin(db);
    assert.equal(items.length, 2);
    assert.equal(items[0].message, 'second');
    assert.equal(items[0].email, 'alice@example.com');
    assert.equal(items[0].name, 'Alice');
    assert.equal(items[1].page, '/repertoire');
    assert.equal(items[1].resolvedAt, null);
  });

  test('refuses the message past the rate limit, allows it after the window', async () => {
    const db = await freshDb();
    for (let i = 0; i < FEEDBACK_RATE_LIMIT; i++) {
      await insertFeedback(db, 'alice', { category: 'other', message: `m${i}`, page: null }, NOW + i);
    }
    await assert.rejects(
      insertFeedback(db, 'alice', { category: 'other', message: 'too many', page: null }, NOW + 10),
      FeedbackRateLimitError
    );
    assert.equal((await listFeedbackForAdmin(db)).length, FEEDBACK_RATE_LIMIT);
    await insertFeedback(db, 'alice', { category: 'other', message: 'later', page: null }, NOW + FEEDBACK_RATE_WINDOW_MS + 10);
    assert.equal((await listFeedbackForAdmin(db)).length, FEEDBACK_RATE_LIMIT + 1);
  });

  test('resolves and reopens; unknown id returns false', async () => {
    const db = await freshDb();
    await insertFeedback(db, 'alice', { category: 'bug', message: 'x', page: null }, NOW);
    const [item] = await listFeedbackForAdmin(db);
    assert.equal(await setFeedbackResolved(db, item.id, true, NOW + 5), true);
    assert.equal((await listFeedbackForAdmin(db))[0].resolvedAt, NOW + 5);
    assert.equal(await setFeedbackResolved(db, item.id, false), true);
    assert.equal((await listFeedbackForAdmin(db))[0].resolvedAt, null);
    assert.equal(await setFeedbackResolved(db, 9999, true), false);
  });
});
