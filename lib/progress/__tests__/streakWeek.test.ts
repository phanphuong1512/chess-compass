import { test } from 'node:test';
import assert from 'node:assert/strict';
import { streakCardFor, streakState } from '../streakWeek';

const DAY = 86_400_000;
// 2026-12-12 is a Saturday.
const now = Date.UTC(2026, 11, 12, 10);
const today = Math.floor(now / DAY);

test('week ends today, marks review days, and counts the streak', () => {
  const s = streakState([now - 2 * DAY, now - DAY, now - 3600_000], now);
  assert.equal(s.week.length, 7);
  assert.equal(s.week[6].isToday, true);
  assert.equal(s.week[6].weekday, 6);
  assert.deepEqual(s.week.map((d) => d.active), [false, false, false, false, true, true, true]);
  assert.equal(s.streak, 3);
  assert.equal(s.best, 3);
  assert.equal(s.reviewedToday, true);
});

test('future-dated logs do not count', () => {
  assert.equal(streakState([now + 2 * DAY], now).streak, 0);
});

test('card: extended once a day after the first review', () => {
  const s = streakState([now], now);
  assert.equal(streakCardFor(s, {}, today, 9), 'extended');
  assert.equal(streakCardFor(s, { extended: today }, today, 9), null);
});

test('card: at risk only in the evening, with a streak to lose', () => {
  const s = streakState([now - DAY], now);
  assert.equal(streakCardFor(s, {}, today, 12), null);
  assert.equal(streakCardFor(s, {}, today, 19), 'at-risk');
  assert.equal(streakCardFor(s, { atRisk: today }, today, 19), null);
  assert.equal(streakCardFor(streakState([], now), {}, today, 20), null);
});
