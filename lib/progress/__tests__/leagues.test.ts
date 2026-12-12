import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROMOTE_COUNT, promotedIds, replayLeagues, weekOfDay } from '../leagues';

const week = (entries: Record<string, number>) => new Map(Object.entries(entries));

test('weeks start on Monday', () => {
  const monday = Math.floor(Date.UTC(2026, 11, 7) / 86_400_000);
  assert.equal(weekOfDay(monday), weekOfDay(monday + 6));
  assert.equal(weekOfDay(monday) + 1, weekOfDay(monday + 7));
});

test('top players with XP move up; nobody without XP does', () => {
  const ids = Array.from({ length: 12 }, (_, i) => `u${i}`);
  const xp = Object.fromEntries(ids.map((id, i) => [id, i < 10 ? 100 - i : 0]));
  const up = promotedIds(0, ids.map((id) => ({ id, xp: xp[id] })));
  assert.equal(up.size, PROMOTE_COUNT);
  assert.ok(up.has('u0') && !up.has('u9') && !up.has('u11'));
  assert.equal(promotedIds(5, [{ id: 'a', xp: 50 }]).size, 0, 'no league above the top one');
});

test('replay: promotion, demotion for an idle week, never below the first league', () => {
  const xp = new Map([
    [10, week({ a: 50, b: 0 })],
    [11, week({ a: 0, b: 30 })],
    [12, week({ a: 20 })],
  ]);
  // week 10: a up (1); b stays 0. week 11: a idle -> 0; b up -> 1. week 12: a up -> 1; b idle -> 0.
  assert.deepEqual(Object.fromEntries(replayLeagues(['a', 'b'], xp, 13)), { a: 1, b: 0 });
  assert.deepEqual(Object.fromEntries(replayLeagues(['a', 'b'], xp, 11)), { a: 1, b: 0 });
  assert.deepEqual(Object.fromEntries(replayLeagues(['a', 'b'], xp, 10)), { a: 0, b: 0 }, 'the current week does not count yet');
});
