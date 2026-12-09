import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pieceCount, soundForChange } from '../audio';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const E4D5 = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
const EXD5 = 'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2';

test('pieceCount counts both sides', () => {
  assert.equal(pieceCount(START), 32);
  assert.equal(pieceCount(EXD5), 31);
});

test('soundForChange: quiet move, capture, no change', () => {
  assert.equal(soundForChange(START, E4), 'move');
  assert.equal(soundForChange(E4D5, EXD5), 'capture');
  assert.equal(soundForChange(E4, E4.replace(' b ', ' w ')), null);
});

test('stepping back over a capture is a plain move', () => {
  assert.equal(soundForChange(EXD5, E4D5), 'move');
});
