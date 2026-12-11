import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRatingDiff, ratingDiffOf, sideScore } from '../gameResult';

test('sideScore reads each side from the result', () => {
  assert.equal(sideScore('1-0', 'white'), '1');
  assert.equal(sideScore('1-0', 'black'), '0');
  assert.equal(sideScore('0-1', 'black'), '1');
  assert.equal(sideScore('1/2-1/2', 'white'), '½');
  assert.equal(sideScore('*', 'white'), null);
});

test('ratingDiffOf reads the Lichess rating-change tags', () => {
  const pgn = '[White "a"]\n[WhiteRatingDiff "+6"]\n[BlackRatingDiff "-7"]\n\n1. e4 1-0';
  assert.equal(ratingDiffOf(pgn, 'white'), 6);
  assert.equal(ratingDiffOf(pgn, 'black'), -7);
  assert.equal(ratingDiffOf('[White "a"]\n\n1. e4 *', 'white'), null);
});

test('formatRatingDiff signs the number', () => {
  assert.equal(formatRatingDiff(6), '+6');
  assert.equal(formatRatingDiff(-7), '−7');
  assert.equal(formatRatingDiff(0), '±0');
});
