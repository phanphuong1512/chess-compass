import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guideFor } from '@/lib/endgame/guides';
import { positionById } from '@/lib/endgame/catalog';
import { controlledSquares, planDrawing, threatenedSquares } from '../drawings';

test('the Lucena plan draws the rook to the bridge and the king to its side', () => {
  const { steps } = guideFor(positionById('lucena')!);
  const plan = planDrawing(steps, 0);
  assert.deepEqual(plan.circles, [
    { square: 'b4', color: 'green' },
    { square: 'b5', color: 'blue' },
  ]);
  assert.deepEqual(plan.arrows.filter((a) => a.color === 'green').map((a) => a.from + a.to), ['c1d1', 'd1d4', 'd4b4']);
  assert.deepEqual(planDrawing(steps, 6).arrows.map((a) => a.from + a.to), ['d4b4']);
});

test('a plan stops before a jump and stays short when it is long', () => {
  const steps = guideFor(positionById('bishop-knight-mate')!).steps;
  assert.equal(planDrawing(steps, 0).arrows.length, 4);
  const queen = guideFor(positionById('queen-mate')!).steps;
  assert.equal(planDrawing(queen, 0).arrows.length, 4);
});

test('control and threats of one piece', () => {
  const fen = 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1';
  assert.deepEqual(controlledSquares(fen, 'c7').sort(), ['a6', 'a8', 'b5', 'd5', 'e6', 'e8']);
  assert.deepEqual(threatenedSquares(fen, 'c7').sort(), ['a8', 'e8']);
  assert.deepEqual(controlledSquares(fen, 'd4'), []);
});
