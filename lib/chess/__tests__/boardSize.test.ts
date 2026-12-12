import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardSize, dragBoardSize, parseStoredSize, snapBoard } from '../boardSize';

test('sizes land on chessground grid so the frame has no gap', () => {
  assert.equal(snapBoard(78, 1), 72);
  assert.equal(snapBoard(641, 1), 640);
  assert.equal(snapBoard(641, 2), 640);
  assert.equal(snapBoard(643, 2), 640);
  assert.equal(snapBoard(644, 2), 644);
  for (const dpr of [1, 1.25, 1.5, 2, 3]) {
    const s = snapBoard(517.3, dpr);
    assert.equal(Math.round((s * dpr) % 8), 0, `dpr ${dpr}`);
  }
});

test('the chosen size is kept within the room available', () => {
  assert.equal(boardSize({ available: 900, chosen: null }), 640);
  assert.equal(boardSize({ available: 500, chosen: null }), 496);
  assert.equal(boardSize({ available: 900, chosen: 800 }), 800);
  assert.equal(boardSize({ available: 600, chosen: 800 }), 600);
  assert.equal(boardSize({ available: 900, chosen: 50 }), 160);
  assert.equal(boardSize({ available: 100, chosen: 300 }), 96);
});

test('stored sizes are only trusted when sensible', () => {
  assert.equal(parseStoredSize(null), null);
  assert.equal(parseStoredSize('abc'), null);
  assert.equal(parseStoredSize('12'), null);
  assert.equal(parseStoredSize('480.4'), 480);
});

test('dragBoardSize grows, shrinks on the dominant axis, and stays at BOARD_MIN or above', () => {
  assert.equal(dragBoardSize(400, 80, 20), 480);
  assert.equal(dragBoardSize(400, -120, 5), 280);
  assert.equal(dragBoardSize(400, 10, -90), 310);
  assert.equal(dragBoardSize(200, -100, -100), 160);
});
