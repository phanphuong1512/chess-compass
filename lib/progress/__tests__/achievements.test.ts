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

test('sessions split on a 30-minute gap; flawless needs 5 good answers', async () => {
  const { sessionsOf } = await import('../achievements');
  const M = 60_000;
  const r = (t: number, rating = 3) => ({ cardId: `c${t}`, reviewedAt: t * M, rating });
  const s = sessionsOf([r(0), r(10), r(20), r(31), r(32), r(100, 1), r(101)]);
  assert.equal(s.length, 2);
  assert.deepEqual(s.map((x) => x.reviews), [5, 2]);
  assert.equal(s[0].flawless, true);
  assert.equal(s[1].flawless, false);
  const a = computeAchievements({ ...empty, reviews: [r(0), r(10), r(20), r(31), r(32)] });
  assert.equal(a.find((x) => x.id === 'sessions-1')!.unlocked, true);
  assert.equal(a.find((x) => x.id === 'flawless')!.unlocked, true);
  assert.equal(a.find((x) => x.id === 'xp-1000')!.current, 50);
});

test('streak and xp achievements read the review days', () => {
  const DAY = 86_400_000;
  const reviews = Array.from({ length: 7 }, (_, i) => ({ cardId: 'a', reviewedAt: i * DAY + 1000, rating: 3 }));
  const a = computeAchievements({ ...empty, reviews });
  const w = a.find((x) => x.id === 'streak-7')!;
  assert.equal(w.unlocked, true);
  assert.equal(w.unlockedAt, 6 * DAY);
});

test('prep runs count consecutive games that stayed in the repertoire', async () => {
  const { prepGamesFrom } = await import('../achievements');
  const games = ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04', '2026-01-05'].map((date, i) => ({
    id: `g${i}`, date, result: '1-0', whiteRating: 1500, blackRating: i === 4 ? 1700 : 1400,
  }));
  const dev = (gameId: string, ok: boolean) => ({ gameId, playerColor: 'white' as const, isOpponentDeviation: ok, eventType: ok ? undefined : ('deviation' as const) });
  const prep = prepGamesFrom(games, [dev('g0', true), dev('g1', false), dev('g2', true), dev('g3', true), dev('g4', true)]);
  const a = computeAchievements({ ...empty, prepGames: prep });
  assert.equal(a.find((x) => x.id === 'prep-3')!.current, 3);
  assert.equal(a.find((x) => x.id === 'prep-3')!.unlockedAt, Date.parse('2026-01-05'));
  assert.equal(a.find((x) => x.id === 'giant-slayer')!.unlocked, true);
});
