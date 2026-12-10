import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatChessScore, formatPoints } from '../scoreFormat';

describe('scoreFormat', () => {
  it('formats integer and half points cleanly', () => {
    assert.equal(formatPoints(10), '10');
    assert.equal(formatPoints(10.5), '10.5');
    assert.equal(formatPoints(0), '0');
  });

  it('computes concrete points, total games, scorePct, and winPct', () => {
    assert.deepEqual(formatChessScore(10, 1, 7), {
      points: 10.5,
      pointsText: '10.5',
      total: 18,
      scorePct: 58,
      winPct: 56,
    });

    assert.deepEqual(formatChessScore(4, 2, 0), {
      points: 5,
      pointsText: '5',
      total: 6,
      scorePct: 83,
      winPct: 67,
    });
  });

  it('handles 0 games safely', () => {
    assert.deepEqual(formatChessScore(0, 0, 0), {
      points: 0,
      pointsText: '0',
      total: 0,
      scorePct: 0,
      winPct: 0,
    });
  });
});
