import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardToPlacement, castlingAllowed, epCandidates, fenToPosition, placementToBoard, positionProblem, positionToFen, squareIndex, squareName } from '../fenEditor';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

test('placement round-trips and squares map to FEN order', () => {
  const p = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R';
  assert.equal(boardToPlacement(placementToBoard(p)!), p);
  assert.equal(squareName(0), 'a8');
  assert.equal(squareName(63), 'h1');
  assert.equal(squareIndex('e4'), 36);
  assert.equal(placementToBoard('8/8/8'), null);
});

test('positionToFen drops castling rights the pieces do not allow and bad en passant squares', () => {
  const pos = fenToPosition(START)!;
  assert.equal(positionToFen(pos), START);
  pos.board[squareIndex('h1')] = null;
  assert.equal(castlingAllowed(pos.board).K, false);
  assert.match(positionToFen({ ...pos, ep: 'e3' }), / w Qkq - 0 1$/);
});

test('epCandidates finds pawns that just made a double step', () => {
  const pos = fenToPosition('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2')!;
  assert.deepEqual(epCandidates(pos.board, 'w'), ['e6']);
  assert.match(positionToFen(pos), / e6 0 1$/);
});

test('positionProblem catches missing kings and back-rank pawns', () => {
  assert.equal(positionProblem(START), null);
  assert.equal(positionProblem('8/8/8/8/8/8/8/4K3 w - - 0 1'), 'Each side needs exactly one king');
  assert.equal(positionProblem('P3k3/8/8/8/8/8/8/4K3 w - - 0 1'), 'Pawns cannot stand on the first or last rank');
  assert.equal(positionProblem('xx'), 'Invalid FEN');
});
