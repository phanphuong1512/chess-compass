import test from 'node:test';
import assert from 'node:assert/strict';
import { countedReviews, levelFor, randomLeaderboardName, streakFor, utcDay, validLeaderboardName, weekStart } from '../xp';

const D = 86_400_000;

test('weekStart is Monday 00:00 UTC', () => {
  const wed = Date.UTC(2026, 11, 9, 15, 0); // Wednesday 9 Dec 2026
  assert.equal(weekStart(wed), Date.UTC(2026, 11, 7));
  assert.equal(weekStart(Date.UTC(2026, 11, 7)), Date.UTC(2026, 11, 7));
  assert.equal(weekStart(Date.UTC(2026, 11, 13, 23, 59)), Date.UTC(2026, 11, 7));
});

test('a card counts at most 3 times a day', () => {
  const t = Date.UTC(2026, 11, 9, 10);
  const events = [
    ...Array.from({ length: 10 }, (_, i) => ({ cardId: 'a', reviewedAt: t + i * 60_000 })),
    { cardId: 'b', reviewedAt: t },
    { cardId: 'a', reviewedAt: t + D },
  ];
  assert.equal(countedReviews(events), 3 + 1 + 1);
});

test('streak runs back from today, or from yesterday when today has no review yet', () => {
  const now = Date.UTC(2026, 11, 9, 8);
  const today = utcDay(now);
  assert.equal(streakFor([today, today - 1, today - 2, today - 4], now), 3);
  assert.equal(streakFor([today - 1, today - 2], now), 2);
  assert.equal(streakFor([today - 2], now), 0);
});

test('levels', () => {
  assert.equal(levelFor(0), 1);
  assert.equal(levelFor(999), 1);
  assert.equal(levelFor(1000), 2);
});

test('public names', () => {
  assert.equal(validLeaderboardName(' Phuong_99 '), 'Phuong_99');
  assert.equal(validLeaderboardName('ab'), null);
  assert.equal(validLeaderboardName('has space'), null);
  assert.equal(validLeaderboardName(42), null);
  for (let i = 0; i < 200; i++) assert.ok(validLeaderboardName(randomLeaderboardName()));
  assert.equal(randomLeaderboardName(() => 0.999999).length <= 20, true);
});

test('bestStreakFor finds the longest run of days', async () => {
  const { bestStreakFor } = await import('../xp');
  assert.equal(bestStreakFor([]), 0);
  assert.equal(bestStreakFor([5]), 1);
  assert.equal(bestStreakFor([9, 1, 2, 3, 3, 7, 8]), 3);
  assert.equal(bestStreakFor([10, 11, 12, 13, 1, 2]), 4);
});

test('period windows: week, month, all time', async () => {
  const { periodStart, monthStart, parseLeaderboardPeriod } = await import('../xp');
  const t = Date.UTC(2026, 11, 9, 15);
  assert.equal(monthStart(t), Date.UTC(2026, 11, 1));
  assert.equal(periodStart('week', t), Date.UTC(2026, 11, 7));
  assert.equal(periodStart('month', t), Date.UTC(2026, 11, 1));
  assert.equal(periodStart('all', t), 0);
  assert.equal(parseLeaderboardPeriod('month'), 'month');
  assert.equal(parseLeaderboardPeriod('bogus'), 'week');
});
