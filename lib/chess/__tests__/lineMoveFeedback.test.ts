import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyLineMove } from '@/lib/chess/lineMoveFeedback';

const expected = { san: 'Nf3', uci: 'g1f3' };

test('the line move is correct, by SAN or UCI', () => {
  assert.equal(classifyLineMove({ played: { san: 'Nf3', uci: 'g1f3' }, expected }), 'correct');
  assert.equal(classifyLineMove({ played: { san: 'x', uci: 'g1f3' }, expected }), 'correct');
});

test('another repertoire move from the same position is an alternative', () => {
  assert.equal(classifyLineMove({ played: { san: 'c4', uci: 'c2c4' }, expected, edgeSans: ['Nf3', 'c4'] }), 'alternative');
});

test('a book move is an alternative', () => {
  assert.equal(classifyLineMove({ played: { san: 'g3', uci: 'g2g3' }, expected, edgeSans: ['Nf3'], bookMoves: ['g3'] }), 'alternative');
});

test('anything else is wrong', () => {
  assert.equal(classifyLineMove({ played: { san: 'h4', uci: 'h2h4' }, expected, edgeSans: ['Nf3', 'c4'] }), 'wrong');
});
