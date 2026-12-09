import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startPositionEvalCp } from '../gameReview';
import { STARTING_FEN } from '../dag';
import { INITIAL_CP } from '../lichessModel';

test('the start eval is the engine value when the engine ran', () => {
  assert.equal(startPositionEvalCp(new Map([[STARTING_FEN, { scoreCp: 31 }]])), 31);
});

test('without an engine value the start eval is the one Lichess assumes', () => {
  assert.equal(startPositionEvalCp(new Map()), INITIAL_CP);
  assert.equal(INITIAL_CP, 15);
});
