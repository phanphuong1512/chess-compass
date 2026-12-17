import test from 'node:test';
import assert from 'node:assert/strict';
import { validateMove, validateMovesBatch } from '../moveValidation';
import { STARTING_FEN } from '../dag';

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_E4_C5 = 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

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

test('validateMovesBatch validates chained and branching moves and pinpoints illegal index', () => {
  const ok = validateMovesBatch([
    { fromFen: STARTING_FEN, san: 'e4', toFen: AFTER_E4 },
    { fromFen: AFTER_E4, san: 'c5', toFen: AFTER_E4_C5 },
    { fromFen: STARTING_FEN, san: 'd4' },
  ]);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(
      ok.moves.map((m) => m.uci),
      ['e2e4', 'c7c5', 'd2d4']
    );
  }

  const bad = validateMovesBatch([
    { fromFen: STARTING_FEN, san: 'e4' },
    { fromFen: AFTER_E4, san: 'Nf3' },
  ]);
  assert.deepEqual(bad, { ok: false, index: 1 });
});
