import test from 'node:test';
import assert from 'node:assert/strict';
import { landingOn, pieceOn } from '../motionEffect';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

test('pieceOn reads squares from a placement', () => {
  assert.equal(pieceOn(START, 'e1'), 'K');
  assert.equal(pieceOn(START, 'd8'), 'q');
  assert.equal(pieceOn(START, 'e4'), '');
  assert.equal(pieceOn('8/8/8/8/4P3/8/8/8 w - - 0 1', 'e4'), 'P');
});

test('landingOn spots a move, a capture and a snap-back', () => {
  const e4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR';
  assert.deepEqual(landingOn(START, e4, 'e4'), { landed: true, captured: false });
  const before = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR';
  const exd5 = 'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR';
  assert.deepEqual(landingOn(before, exd5, 'd5'), { landed: true, captured: true });
  // The page puts the position back after a refused move: nothing new lands on the old last move.
  assert.equal(landingOn(e4, e4, 'e4').landed, false);
});
