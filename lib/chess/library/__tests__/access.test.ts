import { test } from 'node:test';
import assert from 'node:assert/strict';
import { librarySections } from '../access';

test('librarySections splits by side and first move', () => {
  const cs = [
    { id: 'a', color: 'white' as const, firstMoves: ['e4', 'e5'], masterGames: 10 },
    { id: 'b', color: 'white' as const, firstMoves: ['d4'], masterGames: 30 },
    { id: 'c', color: 'black' as const, firstMoves: ['e4', 'c6'], masterGames: 20 },
  ];
  const s = librarySections(cs, 2);
  assert.deepEqual(s.map((r) => r.id), ['popular', 'white-e4', 'white-other', 'black-e4']);
  assert.deepEqual(s[0].courses.map((c) => c.id), ['b', 'c']);
});
