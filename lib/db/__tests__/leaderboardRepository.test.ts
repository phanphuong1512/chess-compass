import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import type { D1DatabaseLike } from '../d1';
import { displayName, getLeaderboard } from '../leaderboardRepository';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let DatabaseSync: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch {
  // node:sqlite needs Node >= 22.13
}

function freshDb(): D1DatabaseLike {
  const raw = new DatabaseSync(':memory:');
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  // Review logs here stand alone; the cards they point to are not needed for XP.
  raw.exec('PRAGMA foreign_keys = OFF;');
  return wrapNodeSqlite(raw);
}

const NOW = Date.UTC(2026, 11, 9, 12); // Wednesday
const D = 86_400_000;

async function seed(db: D1DatabaseLike) {
  for (const id of ['alice', 'bob', 'carol']) {
    await db
      .prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, `${id}@example.com`, id.toUpperCase(), '', NOW - 30 * D, NOW)
      .run();
    await db
      .prepare('INSERT INTO study_repertoires (user_id, id, name, color, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, 'r', 'R', 'white', '', NOW, NOW)
      .run();
  }
  const log = (user: string, card: string, at: number) =>
    db
      .prepare('INSERT INTO study_review_logs (user_id, card_id, rating, state, stability, difficulty, reviewed_at) VALUES (?, ?, 3, ?, 1, 5, ?)')
      .bind(user, card, 'review', at)
      .run();
  // alice: 5 reviews of one card today (3 count), 2 cards yesterday (Tuesday, this week), 1 last week
  for (let i = 0; i < 5; i++) await log('alice', 'c1', NOW - i * 60_000);
  await log('alice', 'c2', NOW - D);
  await log('alice', 'c3', NOW - D);
  await log('alice', 'c4', NOW - 7 * D);
  // bob: 2 this week, one log dated in the future (ignored)
  await log('bob', 'c1', NOW - 2 * D);
  await log('bob', 'c2', NOW - 2 * D);
  await log('bob', 'c3', NOW + 3 * D);
  for (let i = 0; i < 20; i++) await log('carol', `c${i}`, NOW);
}

describe('leaderboard repository', { skip: !DatabaseSync && 'node:sqlite unavailable' }, () => {
  test('every signed-in user is listed under their Google name, XP capped and weekly', async () => {
    const db = freshDb();
    await seed(db);

    const view = await getLeaderboard(db, 'alice', NOW);
    assert.deepEqual(
      view.entries.map((e) => [e.name, e.weeklyXp, e.streak]),
      [
        ['CAROL', 200, 1],
        ['ALICE', 50, 2],
        ['BOB', 20, 0],
      ]
    );
    assert.equal(view.me.name, 'ALICE');
    assert.equal(view.me.rank, 2);
    assert.equal(view.me.totalXp, 60);
    assert.ok(view.entries[1].isMe);
    const json = JSON.stringify(view);
    assert.equal(json.includes('example.com'), false, 'no emails leave the server');
    assert.equal(json.includes('"alice"'), false, 'no user ids leave the server');
  });

  test('legacy rows are not players', async () => {
    const db = freshDb();
    await seed(db);
    const names = (await getLeaderboard(db, 'bob', NOW)).entries.map((e) => e.name);
    assert.equal(names.includes('Player'), false);
  });
});

test('display name falls back to "Player"', () => {
  assert.equal(displayName('  Phan   Phuong '), 'Phan Phuong');
  assert.equal(displayName(null), 'Player');
  assert.equal(displayName(''), 'Player');
});
