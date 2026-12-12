import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nearestBadge, splitArrowBadge, spreadBadges } from '../arrowBadgeLayout';

test('splitArrowBadge keeps the value short and the name apart', () => {
  assert.deepEqual(splitArrowBadge('Caro-Kann Defense: Exchange Variation · 20%'), {
    name: 'Caro-Kann Defense: Exchange Variation',
    short: '20%',
  });
  assert.deepEqual(splitArrowBadge('64%'), { name: null, short: '64%' });
});

test('spreadBadges separates labels that sit on top of each other', () => {
  const [a, b] = spreadBadges([{ x: 40, y: 50 }, { x: 41, y: 50.5 }]);
  assert.ok(Math.hypot((b.x - a.x) / 2, b.y - a.y) >= 6.9);
  const [c, d] = spreadBadges([{ x: 50, y: 50 }, { x: 50, y: 50 }]);
  assert.ok(Math.abs(d.y - c.y) >= 6.9);
});

test('spreadBadges leaves distant labels alone', () => {
  const pts = [{ x: 20, y: 20 }, { x: 70, y: 70 }];
  assert.deepEqual(spreadBadges(pts), pts);
});

test('nearestBadge picks the closest label within the radius', () => {
  const pts = [{ x: 20, y: 20 }, { x: 60, y: 60 }];
  assert.equal(nearestBadge(pts, { x: 58, y: 63 }), 1);
  assert.equal(nearestBadge(pts, { x: 40, y: 40 }), null);
});
