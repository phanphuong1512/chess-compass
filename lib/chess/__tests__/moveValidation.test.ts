import test from 'node:test';
import assert from 'node:assert/strict';
import { validateMove } from '../moveValidation';
import { STARTING_FEN } from '../dag';

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

test('legal move returns canonical san and uci', () => {
  assert.deepEqual(validateMove(STARTING_FEN, 'e4', AFTER_E4), {
    fromFen: STARTING_FEN,
    toFen: AFTER_E4,
    san: 'e4',
    uci: 'e2e4',
  });
});

test('toFen is compared without move counters', () => {
  assert.ok(validateMove(STARTING_FEN, 'e4', 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 5 9'));
});

test('illegal move, wrong toFen, bad input are rejected', () => {
  assert.equal(validateMove(STARTING_FEN, 'e5'), null);
  assert.equal(validateMove(STARTING_FEN, 'e4', STARTING_FEN), null);
  assert.equal(validateMove('not a fen', 'e4'), null);
  assert.equal(validateMove(STARTING_FEN, 42), null);
});
