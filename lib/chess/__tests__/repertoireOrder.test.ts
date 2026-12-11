import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { applyOrder, moveBefore, moveBy, repertoireThumbnail } from '../repertoireOrder';
import { fenToNodeId } from '../dag';

test('applyOrder puts saved order first, new items after in incoming order', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  assert.deepEqual(applyOrder(items, ['c', 'a', 'gone']).map((x) => x.id), ['c', 'a', 'b', 'd']);
});

test('moveBefore and moveBy', () => {
  assert.deepEqual(moveBefore(['a', 'b', 'c'], 'c', 'a'), ['c', 'a', 'b']);
  assert.deepEqual(moveBefore(['a', 'b', 'c'], 'a', 'c'), ['b', 'c', 'a']);
  assert.deepEqual(moveBy(['a', 'b', 'c'], 'b', -1), ['b', 'a', 'c']);
  assert.deepEqual(moveBy(['a', 'b', 'c'], 'c', 1), ['a', 'b', 'c']);
});

test('repertoireThumbnail follows the trunk and stops at the first branch', () => {
  const chess = new Chess();
  const edges: Array<{ fromNodeId: string; toNodeId: string; uci: string; sortOrder: number }> = [];
  const play = (sans: string[]) => {
    chess.reset();
    for (const san of sans) {
      const from = fenToNodeId(chess.fen());
      const m = chess.move(san);
      const to = fenToNodeId(chess.fen());
      if (!edges.some((e) => e.fromNodeId === from && e.toNodeId === to)) edges.push({ fromNodeId: from, toNodeId: to, uci: m.from + m.to, sortOrder: edges.length });
    }
  };
  play(['e4', 'c6', 'd4', 'd5', 'e5']);
  play(['e4', 'c6', 'd4', 'd5', 'exd5']);
  const thumb = repertoireThumbnail(edges);
  chess.reset();
  for (const san of ['e4', 'c6', 'd4', 'd5']) chess.move(san);
  assert.equal(thumb.fen, fenToNodeId(chess.fen()));
  assert.deepEqual(thumb.lastMove, ['d7', 'd5']);
  assert.equal(repertoireThumbnail([]).lastMove, undefined);
});
