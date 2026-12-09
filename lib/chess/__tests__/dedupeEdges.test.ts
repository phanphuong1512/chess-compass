import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dedupeEdges } from '@/lib/chess/dag';

test('dedupeEdges keeps one move per position, repertoire and SAN', () => {
  const e = (from: string, san: string, rep = 'r1', to = `${from}>${san}`) => ({
    fromNodeId: from,
    toNodeId: to,
    san,
    repertoireId: rep,
  });
  const edges = [
    e('a', 'g3'),
    e('a', 'g3', 'r1', 'other-fen'), // same move stored with a different target id
    e('a', 'Nf3'),
    e('a', 'g3', 'r2'), // other repertoire is kept
    e('b', 'g3'),
  ];
  const out = dedupeEdges(edges);
  assert.equal(out.length, 4);
  assert.equal(out[0].toNodeId, 'a>g3');
  assert.deepEqual(out.map((x) => `${x.repertoireId}:${x.fromNodeId}:${x.san}`), [
    'r1:a:g3',
    'r1:a:Nf3',
    'r2:a:g3',
    'r1:b:g3',
  ]);
});
