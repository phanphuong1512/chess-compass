import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRepertoireSearch, parseRepertoireSearch, replayUciLine } from '../repertoireUrl';

test('build and parse round-trip a line', () => {
  const state = { repertoireId: 'rep-1', ucis: ['e2e4', 'e7e5', 'b1c3'], ply: 2 };
  const search = buildRepertoireSearch(state);
  assert.equal(search, '?r=rep-1&line=e2e4.e7e5.b1c3');
  assert.deepEqual(parseRepertoireSearch(search), state);
});

test('ply is written only when not on the last move', () => {
  const search = buildRepertoireSearch({ repertoireId: 'rep-1', ucis: ['e2e4', 'e7e5'], ply: 0 });
  assert.equal(search, '?r=rep-1&line=e2e4.e7e5&ply=0');
  assert.equal(parseRepertoireSearch(search)?.ply, 0);
  assert.equal(buildRepertoireSearch({ repertoireId: 'rep-1', ucis: [], ply: -1 }), '?r=rep-1');
});

test('no repertoire or a bad id gives no state', () => {
  assert.equal(buildRepertoireSearch(null), '');
  assert.equal(parseRepertoireSearch(''), null);
  assert.equal(parseRepertoireSearch('?r=<script>'), null);
});

test('malformed moves cut the line and ply is clamped', () => {
  const parsed = parseRepertoireSearch('?r=a&line=e2e4.zz99.e7e5&ply=9');
  assert.deepEqual(parsed, { repertoireId: 'a', ucis: ['e2e4'], ply: 0 });
  assert.equal(parseRepertoireSearch('?r=a&line=e2e4&ply=-5')?.ply, -1);
  assert.equal(parseRepertoireSearch('?r=a&line=e2e4&ply=x')?.ply, 0);
});

test('replay gives SAN and FENs and stops at an illegal move', () => {
  const moves = replayUciLine(['e2e4', 'e7e5', 'e1e3', 'g1f3']);
  assert.deepEqual(moves.map((m) => m.san), ['e4', 'e5']);
  assert.equal(moves[1].fromFen, moves[0].toFen);
});

test('replay handles promotion', () => {
  const moves = replayUciLine(['a7a8q'], '4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(moves[0].san, 'a8=Q+');
});
