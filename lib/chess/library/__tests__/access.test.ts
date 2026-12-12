import { test } from 'node:test';
import assert from 'node:assert/strict';
import { difficultyLevel, difficultyOf, filterLibraryCourses, librarySections, openingGroupOf } from '../access';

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

test('openingGroupOf classifies Open, Semi-open, Closed, and Flank openings', () => {
  assert.equal(openingGroupOf({ firstMoves: ['e4', 'e5', 'Nf3'] }), 'open');
  assert.equal(openingGroupOf({ firstMoves: ['e4', 'c6'] }), 'semi-open');
  assert.equal(openingGroupOf({ firstMoves: ['e4', 'c5'] }), 'semi-open');
  assert.equal(openingGroupOf({ firstMoves: ['d4', 'd5'] }), 'closed');
  assert.equal(openingGroupOf({ firstMoves: ['c4'] }), 'flank');
  assert.equal(openingGroupOf({ firstMoves: ['Nf3', 'd5'] }), 'flank');
});

test('difficultyOf and filterLibraryCourses filter across side, difficulty, group, and query', () => {
  const sample = [
    {
      id: 'course_caro_kann',
      title: 'Caro-Kann Defense',
      color: 'black' as const,
      moves: '1. e4 c6',
      firstMoves: ['e4', 'c6'],
      description: 'Solid defense against 1.e4',
      lines: 110,
      maxDepth: 11,
      chapters: [{ name: 'Advance Variation', lines: 30 }],
    },
    {
      id: 'course_sicilian_classical',
      title: 'Sicilian Defense',
      color: 'black' as const,
      moves: '1. e4 c5',
      firstMoves: ['e4', 'c5'],
      description: 'Sharp counterattack',
      lines: 270,
      maxDepth: 15,
      chapters: [{ name: 'Najdorf', lines: 98 }],
    },
    {
      id: 'course_english',
      title: 'English Opening',
      color: 'white' as const,
      moves: '1. c4',
      firstMoves: ['c4'],
      description: 'Flank control of d5',
      lines: 109,
      maxDepth: 12,
      chapters: [{ name: 'Reversed Sicilian', lines: 40 }],
    },
  ];

  assert.equal(difficultyOf(sample[0]), 'beginner');
  assert.equal(difficultyLevel(difficultyOf(sample[0])), 1);
  assert.equal(difficultyOf(sample[1]), 'advanced');
  assert.equal(difficultyLevel(difficultyOf(sample[1])), 3);
  assert.equal(difficultyOf(sample[2]), 'intermediate');

  assert.deepEqual(
    filterLibraryCourses(sample, { side: 'black', difficulty: 'all', group: 'semi-open', query: '' }).map((c) => c.id),
    ['course_caro_kann', 'course_sicilian_classical']
  );
  assert.deepEqual(
    filterLibraryCourses(sample, { side: 'all', difficulty: 'beginner', group: 'all', query: '' }).map((c) => c.id),
    ['course_caro_kann']
  );
  assert.deepEqual(
    filterLibraryCourses(sample, { side: 'white', difficulty: 'all', group: 'flank', query: 'english' }).map((c) => c.id),
    ['course_english']
  );
  assert.deepEqual(
    filterLibraryCourses(sample, { side: 'all', difficulty: 'all', group: 'all', query: 'najdorf' }).map((c) => c.id),
    ['course_sicilian_classical']
  );
});

test('popular ranks by master games that stay inside the course', () => {
  const cs = [
    { id: 'wide', color: 'black' as const, firstMoves: [], masterGames: 1000, coverage: 5 },
    { id: 'narrow', color: 'black' as const, firstMoves: ['e4', 'c5'], masterGames: 300, coverage: 60 },
  ];
  assert.deepEqual(librarySections(cs, 2)[0].courses.map((c) => c.id), ['narrow', 'wide']);
});
