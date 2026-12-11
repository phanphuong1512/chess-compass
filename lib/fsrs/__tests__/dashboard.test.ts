import test from 'node:test';
import assert from 'node:assert/strict';
import type { FSRSCard } from '../../../types/chess';
import { cardMix, dueForecast, lastReviewedAt } from '../dashboard';
import { createCard } from '../scheduler';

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

test('only the repertoire side\'s positions are drilled', async () => {
  const { drillTargets, drillCards, drillTotal } = await import('../dashboard');
  const W = 'w KQkq - 0 1';
  const B = 'b KQkq - 0 1';
  const targets = drillTargets(
    [{ id: 'r', color: 'white' }],
    [
      { repertoireId: 'r', fromNodeId: `start ${W}`, toNodeId: 'after-e4' },
      { repertoireId: 'r', fromNodeId: `after-e4 ${B}`, toNodeId: 'after-e5' },
      { repertoireId: 'other', fromNodeId: `x ${W}`, toNodeId: 'y' },
    ]
  );
  assert.equal(drillTotal(targets), 1);
  const mk = (nodeId: string, repertoireId?: string) => ({ ...createCard(nodeId, repertoireId) });
  const kept = drillCards([mk('after-e4', 'r'), mk('after-e5', 'r'), mk('after-e4', 'other'), mk('after-e4')], targets);
  assert.deepEqual(kept.map((c) => `${c.nodeId}/${c.repertoireId ?? ''}`), ['after-e4/r', 'after-e4/']);
});

test('levelMix puts each studied card on one level by its interval', async () => {
  const { levelMix } = await import('../dashboard');
  const cards = [
    card({ state: 'learning', scheduledDays: 0 }),
    card({ state: 'relearning', scheduledDays: 0, lapses: 1 }),
    card({ scheduledDays: 1 }),
    card({ scheduledDays: 3 }),
    card({ scheduledDays: 10 }),
    card({ scheduledDays: 14 }),
    card({ scheduledDays: 45 }),
    card({ reps: 0, state: 'new' }),
  ];
  assert.deepEqual(levelMix(cards, 10), { unseen: 3, levels: [3, 1, 1, 1, 1], total: 10 });
});
