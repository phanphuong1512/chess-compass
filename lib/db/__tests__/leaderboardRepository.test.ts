import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../sqliteAdapter';
import type { D1DatabaseLike } from '../d1';
import { getLeaderboard, getMyIdentity, loadBoard, setAvatarChoice, setLeaderboardName, type BoardLoader } from '../leaderboardRepository';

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
  test('every signed-in user is listed under a public name, XP capped and weekly', async () => {
    const db = freshDb();
    await seed(db);
    await setLeaderboardName(db, 'alice', 'Alice_K');
    await setLeaderboardName(db, 'bob', 'bobby');
    await setLeaderboardName(db, 'carol', 'carol99');

    const view = await getLeaderboard(db, 'alice', NOW, 'all');
    assert.deepEqual(
      view.entries.map((e) => [e.name, e.weeklyXp, e.streak]),
      [
        ['carol99', 200, 1],
        ['Alice_K', 50, 2],
        ['bobby', 20, 0],
      ]
    );
    assert.equal(view.me.name, 'Alice_K');
    assert.equal(view.me.rank, 2);
    assert.equal(view.me.totalXp, 60);
    assert.ok(view.entries[1].isMe);
    const json = JSON.stringify(view);
    assert.equal(json.includes('example.com'), false, 'no emails leave the server');
    assert.equal(json.includes('"alice"'), false, 'no user ids leave the server');
  });

  test('without a typed name the Google name and picture are shown; old random names give way', async () => {
    const db = freshDb();
    await seed(db);
    await db.prepare('UPDATE users SET picture = ? WHERE id = ?').bind('https://lh3.googleusercontent.com/a/bob', 'bob').run();
    await db.prepare('UPDATE users SET leaderboard_name = ? WHERE id = ?').bind('QuietKnight000', 'carol').run();
    const view = await getLeaderboard(db, 'bob', NOW, 'all');
    const byName = new Map(view.entries.map((e) => [e.name, e]));
    assert.deepEqual([...byName.keys()].sort(), ['ALICE', 'BOB', 'CAROL']);
    assert.deepEqual(byName.get('BOB')!.avatar, { kind: 'google', url: 'https://lh3.googleusercontent.com/a/bob' });
    assert.deepEqual(byName.get('ALICE')!.avatar, { kind: 'initial' });
    assert.equal(view.me.name, 'BOB');
  });

  test('the week is played in leagues: last week\'s top player moved up', async () => {
    const db = freshDb();
    await seed(db);
    // Only alice had XP last week, so she starts this week one league up, alone.
    const alice = await getLeaderboard(db, 'alice', NOW);
    assert.equal(alice.league, 1);
    assert.deepEqual(alice.entries.map((e) => e.name), ['ALICE']);
    const bob = await getLeaderboard(db, 'bob', NOW);
    assert.equal(bob.league, 0);
    assert.deepEqual(bob.entries.map((e) => [e.name, e.promotes]), [['CAROL', true], ['BOB', true]]);
    assert.equal(bob.weekEndsAt, Date.UTC(2026, 11, 14));
  });

  test('an animal avatar replaces the picture; an empty name goes back to Google', async () => {
    const db = freshDb();
    await seed(db);
    await setLeaderboardName(db, 'alice', 'Phan Phương');
    await setAvatarChoice(db, 'alice', 'rabbit');
    let me = await getMyIdentity(db, 'alice');
    assert.equal(me?.name, 'Phan Phương');
    assert.deepEqual(me?.avatar, { kind: 'animal', id: 'rabbit' });
    await setLeaderboardName(db, 'alice', '');
    await setAvatarChoice(db, 'alice', 'google');
    me = await getMyIdentity(db, 'alice');
    assert.equal(me?.name, 'ALICE');
    assert.equal(me?.customName, null);
    assert.equal(me?.avatarChoice, 'google');
    await assert.rejects(setAvatarChoice(db, 'alice', 'https://evil.example/x.png'), /avatar/);
  });

  test('names are validated and unique regardless of case', async () => {
    const db = freshDb();
    await seed(db);
    await setLeaderboardName(db, 'alice', 'Knight');
    await assert.rejects(setLeaderboardName(db, 'bob', 'knight'), /taken/);
    await assert.rejects(setLeaderboardName(db, 'bob', 'x'), /2-30/);
    await assert.rejects(setLeaderboardName(db, 'bob', '<b>x</b>'), /2-30/);
    assert.equal(await setLeaderboardName(db, 'alice', 'KNIGHT'), 'KNIGHT', 'own name in new case is fine');
  });
});

describe('leaderboard periods', { skip: !DatabaseSync }, () => {
  test('all-time ranks by total XP and month by this month', async () => {
    const db = freshDb();
    await seed(db);
    const all = await getLeaderboard(db, 'alice', NOW, 'all');
    assert.equal(all.period, 'all');
    assert.equal(all.periodStart, 0);
    assert.deepEqual(all.entries.map((e) => e.xp), all.entries.map((e) => e.totalXp));
    assert.ok(all.entries.every((e, i, xs) => i === 0 || xs[i - 1].xp >= e.xp));
    const month = await getLeaderboard(db, 'alice', NOW, 'month');
    assert.equal(month.periodStart, Date.UTC(2026, 11, 1));
    for (const e of month.entries) assert.ok(e.xp >= e.weeklyXp && e.xp <= e.totalXp);
  });

  test('a cached board (through JSON) gives the same view, and the caller\'s own row is always fresh', async () => {
    const db = freshDb();
    await seed(db);
    for (const period of ['week', 'month', 'all'] as const) {
      const snapshot = JSON.parse(JSON.stringify(await loadBoard(db, NOW, period)));
      const fromCache: BoardLoader = async () => snapshot;
      assert.deepEqual(await getLeaderboard(db, 'bob', NOW, period, fromCache), await getLeaderboard(db, 'bob', NOW, period));
    }
    // Bob reviews after the board was cached: he sees his new XP at once; others see the old board.
    const stale = JSON.parse(JSON.stringify(await loadBoard(db, NOW, 'all')));
    const fromCache: BoardLoader = async () => stale;
    for (let i = 0; i < 4; i++) {
      await db
        .prepare('INSERT INTO study_review_logs (user_id, card_id, rating, state, stability, difficulty, reviewed_at) VALUES (?, ?, 3, ?, 1, 5, ?)')
        .bind('bob', `new${i}`, 'review', NOW - 1000)
        .run();
    }
    const bob = await getLeaderboard(db, 'bob', NOW, 'all', fromCache);
    assert.equal(bob.me.weeklyXp, 60);
    const alice = await getLeaderboard(db, 'alice', NOW, 'all', fromCache);
    assert.equal(alice.entries.find((e) => e.name === 'BOB')?.weeklyXp, 20);
  });
});
