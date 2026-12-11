import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLineLimit, countLines, type EdgeKey } from '../lines';

const e = (from: string, to: string, rep = 'r'): EdgeKey => ({ repertoireId: rep, fromNodeId: from, toNodeId: to });

test('a chain is one line; a branch makes two', () => {
  assert.equal(countLines([e('s', 'a'), e('a', 'b')]), 1);
  assert.equal(countLines([e('s', 'a'), e('a', 'b'), e('a', 'c')]), 2);
  assert.equal(countLines([]), 0);
});

test('transpositions into one end count once; repertoires count apart', () => {
  assert.equal(countLines([e('s', 'a'), e('s', 'b'), e('a', 'x'), e('b', 'x')]), 1);
  assert.equal(countLines([e('s', 'a', 'r1'), e('s', 'a', 'r2')]), 2);
});

test('at the limit, extending a line is allowed and a new branch is not', () => {
  const have = [e('s', 'a'), e('a', 'b'), e('a', 'c')];
  assert.ok(checkLineLimit(have, [e('b', 'b2')], 2).ok);
  assert.ok(!checkLineLimit(have, [e('c', 'd'), e('c', 'f')], 2).ok);
  assert.ok(checkLineLimit(have, [e('c', 'd'), e('c', 'f')], 3).ok);
});
