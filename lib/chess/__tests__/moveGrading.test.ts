import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  accuracyFromWinDrop,
  cpToWinPercent,
  gameAccuracy,
  gradeMove,
  moverWinPercent,
  whiteWinChances,
  type GradeInput,
} from '../moveGrading';

// Recorded from the grader this module replaced, on seeded random positions and engine lines,
// with every label represented. A change here is a change in how games are graded.
const golden = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'moveGrading.golden.json'), 'utf8')) as {
  grades: Array<{ input: GradeInput; expected: string }>;
  accuracy: Array<{ wins: number[]; wa: number[]; ba: number[]; expected: { white: number; black: number } }>;
};

test('gradeMove keeps the recorded grades', () => {
  for (const { input, expected } of golden.grades) assert.equal(gradeMove(input), expected, input.move.san);
});

test('gameAccuracy keeps the recorded accuracies', () => {
  for (const { wins, wa, ba, expected } of golden.accuracy) assert.deepEqual(gameAccuracy(wins, wa, ba), expected);
});

test('win percent follows the Lichess curve', () => {
  assert.equal(cpToWinPercent(0), 50);
  assert.ok(Math.abs(cpToWinPercent(100) - 59.1) < 0.1);
  assert.equal(cpToWinPercent(20000), 100);
  assert.equal(cpToWinPercent(-20000), 0);
  assert.equal(whiteWinChances(null, 0), 0);
  assert.ok(whiteWinChances(null, 1) > whiteWinChances(null, 8));
  assert.equal(moverWinPercent(150, null, 'black'), 100 - moverWinPercent(150, null, 'white'));
});

test('accuracy is 100 for no drop and falls with the drop', () => {
  assert.equal(accuracyFromWinDrop(0), 100);
  assert.ok(accuracyFromWinDrop(10) < accuracyFromWinDrop(5));
  assert.equal(accuracyFromWinDrop(100), 0);
});
