import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessSampleReliability,
  SMALL_SAMPLE_THRESHOLD,
  STALE_DAYS_THRESHOLD,
} from '../sampleReliability';

const DAY_MS = 86_400_000;
const NOW = Date.UTC(2026, 11, 11, 12, 0, 0);

function daysAgoIso(days: number): string {
  return new Date(NOW - days * DAY_MS).toISOString();
}

test('assessSampleReliability returns null kind for reliable recent sample', () => {
  const res = assessSampleReliability(20, daysAgoIso(14), NOW);
  assert.deepEqual(res, {
    kind: null,
    isSmall: false,
    isStale: false,
    daysSinceLast: 14,
  });
});

test('assessSampleReliability flags small sample only', () => {
  const res = assessSampleReliability(3, daysAgoIso(10), NOW);
  assert.deepEqual(res, {
    kind: 'small',
    isSmall: true,
    isStale: false,
    daysSinceLast: 10,
  });
});

test('assessSampleReliability flags stale sample only', () => {
  const res = assessSampleReliability(18, daysAgoIso(220), NOW);
  assert.deepEqual(res, {
    kind: 'stale',
    isSmall: false,
    isStale: true,
    daysSinceLast: 220,
  });
});

test('assessSampleReliability flags both small and stale sample', () => {
  const res = assessSampleReliability(4, daysAgoIso(400), NOW);
  assert.deepEqual(res, {
    kind: 'small-and-stale',
    isSmall: true,
    isStale: true,
    daysSinceLast: 400,
  });
});

test('assessSampleReliability handles boundary and invalid inputs cleanly', () => {
  // Exact thresholds: games === 10 is not small; daysSinceLast === 180 is stale.
  const exactGames = assessSampleReliability(SMALL_SAMPLE_THRESHOLD, daysAgoIso(STALE_DAYS_THRESHOLD - 1), NOW);
  assert.equal(exactGames.isSmall, false);
  assert.equal(exactGames.isStale, false);
  assert.equal(exactGames.kind, null);

  const exactStale = assessSampleReliability(SMALL_SAMPLE_THRESHOLD, daysAgoIso(STALE_DAYS_THRESHOLD), NOW);
  assert.equal(exactStale.isSmall, false);
  assert.equal(exactStale.isStale, true);
  assert.equal(exactStale.kind, 'stale');

  // Null / invalid lastIso never flags stale.
  const nullDate = assessSampleReliability(5, null, NOW);
  assert.deepEqual(nullDate, {
    kind: 'small',
    isSmall: true,
    isStale: false,
    daysSinceLast: null,
  });

  const badDate = assessSampleReliability(15, 'not-a-date', NOW);
  assert.deepEqual(badDate, {
    kind: null,
    isSmall: false,
    isStale: false,
    daysSinceLast: null,
  });

  // Zero games is not flagged as small.
  const zeroGames = assessSampleReliability(0, daysAgoIso(5), NOW);
  assert.equal(zeroGames.isSmall, false);
  assert.equal(zeroGames.kind, null);
});
