import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAchievements } from '../achievements';

const empty = { repertoireCreatedAt: [], reviewedAt: [], deviationCreatedAt: [], cards: 0, cardStability: [], repertoireMoves: 0, games: 0 };

test('nothing unlocked without data', () => {
  assert.ok(computeAchievements(empty).every((a) => !a.unlocked && a.current === 0 && a.unlockedAt === null));
});

test('unlock date is the record that crossed the threshold', () => {
  const reviewedAt = Array.from({ length: 30 }, (_, i) => 1000 + i).reverse();
  const a = computeAchievements({ ...empty, reviewedAt, repertoireCreatedAt: [50, 20] });
  const r25 = a.find((x) => x.id === 'reviews-25')!;
  assert.equal(r25.unlocked, true);
  assert.equal(r25.unlockedAt, 1024);
  assert.equal(a.find((x) => x.id === 'first-repertoire')!.unlockedAt, 20);
  assert.equal(a.find((x) => x.id === 'reviews-250')!.unlocked, false);
});

test('mastered means 21 days of stability', () => {
  const a = computeAchievements({ ...empty, cardStability: [21, 30, 40, 50, 60, 20.9] });
  assert.equal(a.find((x) => x.id === 'mastered-5')!.current, 5);
});
