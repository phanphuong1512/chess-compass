import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyLineMove, edgesForColor } from '@/lib/chess/lineMoveFeedback';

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

test('a move known only from a repertoire of the other colour is wrong', () => {
  const edge = (san: string, repertoireId: string) => ({ fromNodeId: 'n', toNodeId: san, san, uci: '', repertoireId, sortOrder: 0 });
  const map = edgesForColor(
    [edge('Nf3', 'w1'), edge('c4', 'w2'), edge('f3', 'b')],
    [{ id: 'w1', color: 'white' }, { id: 'w2', color: 'white' }, { id: 'b', color: 'black' }],
    'white'
  );
  const edgeSans = map.get('n')?.map((e) => e.san);
  assert.deepEqual(edgeSans, ['Nf3', 'c4']);
  assert.equal(classifyLineMove({ played: { san: 'c4', uci: 'c2c4' }, expected, edgeSans }), 'alternative');
  assert.equal(classifyLineMove({ played: { san: 'f3', uci: 'f2f3' }, expected, edgeSans }), 'wrong');
});
