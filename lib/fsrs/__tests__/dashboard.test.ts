import test from 'node:test';
import assert from 'node:assert/strict';
import type { FSRSCard } from '../../../types/chess';
import { cardMix, dueForecast, lastReviewedAt } from '../dashboard';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date(2026, 5, 10, 12, 0, 0).getTime();

function card(over: Partial<FSRSCard>): FSRSCard {
  return {
    id: Math.random().toString(36),
    nodeId: 'n',
    state: 'review',
    stability: 10,
    difficulty: 5,
    elapsedDays: 0,
    scheduledDays: 5,
    reps: 3,
    lapses: 0,
    lastReview: now - DAY,
    dueDate: now + 3 * DAY,
    ...over,
  };
}

test('dueForecast puts overdue cards on day 0 and future cards on their day', () => {
  const cards = [
    card({ dueDate: now - 2 * DAY }),
    card({ dueDate: now + 1 * DAY }),
    card({ dueDate: now + 1 * DAY + 3600_000 }),
    card({ dueDate: now + 20 * DAY }),
    card({ reps: 0, state: 'new' }),
  ];
  const f = dueForecast(cards, now, 7);
  assert.equal(f.length, 7);
  assert.equal(f[0].count, 1);
  assert.equal(f[1].count, 2);
  assert.equal(f.reduce((s, d) => s + d.count, 0), 3);
});

test('cardMix buckets each card once and counts unseen positions', () => {
  const cards = [
    card({ state: 'learning' }),
    card({ dueDate: now - DAY }),
    card({}),
    card({ reps: 0, state: 'new' }),
  ];
  const mix = cardMix(cards, 10, now);
  assert.deepEqual(mix, { unseen: 7, learning: 1, due: 1, solid: 1, total: 10 });
});

test('lastReviewedAt ignores unstudied cards', () => {
  assert.equal(lastReviewedAt([card({ reps: 0, lastReview: now })]), null);
  assert.equal(lastReviewedAt([card({ lastReview: now - DAY }), card({ lastReview: now - 2 * DAY })]), now - DAY);
});
