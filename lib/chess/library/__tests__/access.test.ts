import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chapterAccess, filterPgnByChapters, freeChapterNames, freeLineCount, librarySections } from '../access';

const course = {
  chapters: [
    { name: 'Advance', lines: 35 },
    { name: 'Classical', lines: 15 },
    { name: 'Panov', lines: 13 },
    { name: 'Exchange', lines: 7 },
  ],
};

test('first three chapters are free, the rest premium', () => {
  const a = chapterAccess(course);
  assert.deepEqual(a.map((c) => c.free), [true, true, true, false]);
  assert.equal(a[3].index, 4);
  assert.equal(freeLineCount(course), 63);
});

test('filterPgnByChapters keeps whole chapter games only', () => {
  const pgn = '[Event "Advance"]\n[Annotator "x"]\n\n1. e4 c6 *\n\n[Event "Exchange"]\n\n1. e4 c6 2. d4 d5 3. exd5 *\n';
  const out = filterPgnByChapters(pgn, freeChapterNames(course));
  assert.match(out, /Advance/);
  assert.doesNotMatch(out, /Exchange|exd5/);
});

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
