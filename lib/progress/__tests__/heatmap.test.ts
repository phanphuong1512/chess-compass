import test from 'node:test';
import assert from 'node:assert/strict';
import { heatLevel, reviewHeatmap } from '../heatmap';

test('heatLevel uses fixed thresholds', () => {
  assert.deepEqual([0, 1, 9, 10, 29, 30, 59, 60, 500].map(heatLevel), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
});

test('reviewHeatmap counts reviews per local day in Monday-first week columns', () => {
  const now = new Date(2026, 11, 10, 15).getTime(); // Thursday
  const today = new Date(2026, 11, 10, 9).getTime();
  const yesterday = new Date(2026, 11, 9, 23, 30).getTime();
  const old = new Date(2024, 0, 1).getTime();
  const map = reviewHeatmap([today, today, yesterday, old, NaN], now);

  assert.equal(map.weeks.length, 53);
  assert.ok(map.weeks.every((w) => w.length === 7));
  assert.equal(new Date(map.weeks[0][0].date).getDay(), 1, 'columns start on Monday');
  assert.equal(map.total, 3);
  assert.equal(map.activeDays, 2);

  const last = map.weeks[52];
  assert.equal(last[3].count, 2); // Thursday
  assert.equal(last[2].count, 1); // Wednesday
  assert.equal(last[3].future, false);
  assert.equal(last[4].future, true);
});
