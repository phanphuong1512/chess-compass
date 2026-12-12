import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { wrapNodeSqlite } from '../../db/sqliteAdapter';
import { recordPresence } from '../../db/presenceRepository';
import { translator } from '../../i18n';
import { formatActiveDuration, planStatus, secondsToAdd, usageLevel } from '../presence';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let DatabaseSync: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch {
  // node:sqlite needs Node >= 22.13
}
const skipSqlite = !DatabaseSync;
const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations');

test('secondsToAdd counts back-to-back heartbeats and drops long gaps', () => {
  assert.equal(secondsToAdd(60_000), 60);
  assert.equal(secondsToAdd(150_000), 150);
  assert.equal(secondsToAdd(151_000), 0);
  assert.equal(secondsToAdd(0), 0);
  assert.equal(secondsToAdd(-5), 0);
});

test('usageLevel splits by visit days in 14 days', () => {
  assert.equal(usageLevel(4), 'regular');
  assert.equal(usageLevel(3), 'occasional');
  assert.equal(usageLevel(0), 'idle');
});

test('planStatus reads the stored expiry', () => {
  const now = 1_000_000;
  const life = 9_000_000;
  assert.equal(planStatus(null, now, life), 'free');
  assert.equal(planStatus(2_000_000, now, life), 'premium');
  assert.equal(planStatus(500_000, now, life), 'expired');
  assert.equal(planStatus(9_500_000, now, life), 'lifetime');
});

test('formatActiveDuration formats empty, under-minute, minutes, and hours', () => {
  const en = translator('en');
  assert.equal(formatActiveDuration(0, en), '—');
  assert.equal(formatActiveDuration(30, en), '<1m');
  assert.equal(formatActiveDuration(90, en), '2m');
  assert.equal(formatActiveDuration(3600, en), '1h');
  assert.equal(formatActiveDuration(4500, en), '1h 15m');
});

test('recordPresence accumulates across return visits and midnight without resetting', { skip: skipSqlite }, async () => {
  const raw = new DatabaseSync(':memory:');
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
  }
  const db = wrapNodeSqlite(raw);
  const start = Date.UTC(2026, 11, 12, 16, 58, 0); // 23:58 UTC+7
  await db
    .prepare('INSERT INTO users (id, email, name, picture, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)')
    .bind('u1', 'u1@example.com', 'User One', '', start, start)
    .run();

  // Visit 1: 23:58 -> 23:59 (+60s) -> 00:00 next day UTC+7 (+60s onto new day)
  await recordPresence(db, 'u1', start);
  await recordPresence(db, 'u1', start + 60_000);
  await recordPresence(db, 'u1', start + 120_000);

  // Return after a 3-hour gap on the same new day: prior total stays, subsequent heartbeat keeps adding.
  const later = start + 120_000 + 3 * 3_600_000;
  await recordPresence(db, 'u1', later);
  await recordPresence(db, 'u1', later + 60_000);

  const rows = (
    await db
      .prepare('SELECT day, active_seconds FROM user_visit_days WHERE user_id = ? ORDER BY day ASC')
      .bind('u1')
      .all<{ day: string; active_seconds: number }>()
  ).results;

  assert.equal(rows.length, 2);
  assert.equal(rows[0].active_seconds, 60);
  assert.equal(rows[1].active_seconds, 120);
});
