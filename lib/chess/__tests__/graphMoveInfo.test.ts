import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPv, formatReach, quickClassify } from '../graphMoveInfo';

test('formatPv and formatReach', () => {
  assert.equal(formatPv({ moves: 'e2e4', cp: 21 }), '+0.21');
  assert.equal(formatPv({ moves: 'e2e4', cp: -140 }), '-1.40');
  assert.equal(formatPv({ moves: 'e2e4', mate: -2 }), '#-2');
  assert.equal(formatReach(0.296), '29.6%');
  assert.equal(formatReach(0.0004), '<0.1%');
});

test('quickClassify by the mover lost win chance', () => {
  const before = { moves: 'g1f3 b8c6', cp: 30 };
  assert.equal(quickClassify(before, { moves: '', cp: 10 }, 'g1f3', true), 'best');
  assert.equal(quickClassify(before, { moves: '', cp: 25 }, 'b1c3', true), 'best');
  assert.equal(quickClassify(before, { moves: '', cp: -300 }, 'f2f3', true), 'blunder');
  // Black to move: a higher White score is a loss for Black.
  assert.equal(quickClassify({ moves: 'b8c6', cp: 30 }, { moves: '', cp: 120 }, 'f7f6', false), 'inaccuracy');
});
