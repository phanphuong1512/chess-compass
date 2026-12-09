import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatEval, moveComment } from '../moveComment';
import { translator } from '../../i18n';

test('evaluations are formatted from White’s side, with mates', () => {
  assert.equal(formatEval(125), '+1.25');
  assert.equal(formatEval(-40), '-0.40');
  assert.equal(formatEval(0), '0.00');
  assert.equal(formatEval(29700), '#3');
  assert.equal(formatEval(-29800), '-#2');
  assert.equal(formatEval(30000), '#');
});

test('a blunder names the engine move and the evaluation', () => {
  const c = moveComment({ san: 'Qxb7', classification: 'blunder', evalAfterCp: -350, bestMove: { from: 'e2', to: 'e4', san: 'e4', evalCp: 20 } });
  assert.equal(c.comment, 'Qxb7 is a blunder.');
  assert.equal(c.explanation, 'e4 was needed to stay in the game. Evaluation after the move: -3.50.');
});

test('no engine alternative is named when it is the move played', () => {
  const c = moveComment({ san: 'e4', classification: 'good', evalAfterCp: 30, bestMove: { from: 'e2', to: 'e4', san: 'e4', evalCp: 30 } });
  assert.equal(c.explanation, 'Evaluation after the move: +0.30.');
});

test('comments follow the UI language', () => {
  const c = moveComment({ san: 'Nf3', classification: 'mistake', evalAfterCp: 0, bestMove: null }, translator('vi'));
  assert.equal(c.comment, 'Nf3 là sai lầm.');
});
