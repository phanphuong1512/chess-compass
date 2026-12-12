import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planStatus, secondsToAdd, usageLevel } from '../presence';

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
