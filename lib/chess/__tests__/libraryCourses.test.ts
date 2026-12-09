import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { MASTER_COURSES, loadCoursePgn } from '../libraryCourses';
import { parseChapterTree, splitPgnIntoChapters, tokenizePgn, type ParsedMoveNode } from '../pgnParser';
import { coursesAt } from '../explorer';

function leafLines(pgn: string): { lines: Set<string>; moves: number; parsed: number; comments: number } {
  const lines = new Set<string>();
  let moves = 0;
  let parsed = 0;
  let comments = 0;
  for (const ch of splitPgnIntoChapters(pgn)) {
    moves += tokenizePgn(ch.body).filter((t) => t.type === 'move').length;
    const tree = parseChapterTree(ch.body);
    parsed += tree.allNodes.length;
    const byId = new Map(tree.allNodes.map((n) => [n.id, n]));
    for (const n of tree.allNodes) {
      if (n.comment) comments++;
      if (n.children.length > 0) continue;
      const path: ParsedMoveNode[] = [];
      for (let x: ParsedMoveNode | undefined = n; x; x = x.parentId ? byId.get(x.parentId) : undefined) path.unshift(x);
      lines.add(path.map((p) => p.san).join(' '));
    }
  }
  return { lines, moves, parsed, comments };
}

test('the library has courses for both colours', () => {
  assert.ok(MASTER_COURSES.length >= 9);
  assert.ok(MASTER_COURSES.some((c) => c.color === 'white'));
  assert.ok(MASTER_COURSES.some((c) => c.color === 'black'));
  assert.equal(new Set(MASTER_COURSES.map((c) => c.id)).size, MASTER_COURSES.length);
});

for (const course of MASTER_COURSES) {
  test(`${course.id}: PGN is legal and matches its catalogue figures`, async () => {
    const pgn = await loadCoursePgn(course.id);
    const { lines, moves, parsed, comments } = leafLines(pgn);

    // Every move token became a legal move (the parser drops illegal ones).
    assert.equal(parsed, moves, 'illegal or unparsed moves in the PGN');
    assert.equal(lines.size, course.lines, 'line count differs from the catalogue');
    assert.equal(
      splitPgnIntoChapters(pgn).length,
      course.chapters.length,
      'chapter count differs from the catalogue'
    );
    assert.equal(
      course.chapters.reduce((s, c) => s + c.lines, 0),
      course.lines,
      'chapter line counts do not add up'
    );
    assert.ok(comments >= course.ideas, 'some idea comments are missing');

    const root = course.firstMoves.join(' ');
    const ourTurn = course.color === 'white' ? 0 : 1;
    for (const line of lines) {
      assert.ok(line.startsWith(root), `line does not start with the course moves: ${line}`);
      const sans = line.split(' ');
      const chess = new Chess();
      for (const san of sans) chess.move(san);
      // Lines end on the repertoire side's move, unless they end in a transposition.
      if ((sans.length - 1) % 2 !== ourTurn) {
        assert.match(pgn, /Transposes/, `line ends on the opponent's move: ${line}`);
      }
    }
  });
}

test('one repertoire move per position, except declared systems', async () => {
  for (const course of MASTER_COURSES) {
    const pgn = await loadCoursePgn(course.id);
    const ours = new Map<string, Set<string>>();
    for (const ch of splitPgnIntoChapters(pgn)) {
      for (const n of parseChapterTree(ch.body).allNodes) {
        const mover = n.fenBefore.split(' ')[1] === 'w' ? 'white' : 'black';
        if (mover !== course.color) continue;
        const key = n.fenBefore.split(' ').slice(0, 4).join(' ');
        const set = ours.get(key) ?? new Set<string>();
        set.add(n.san);
        ours.set(key, set);
      }
    }
    const systems = new Set(course.systems ?? []);
    for (const [fen, sans] of ours) {
      if (systems.has(fen)) {
        assert.ok(sans.size >= 2, `${course.id}: system position with one move at ${fen}`);
        continue;
      }
      assert.equal(sans.size, 1, `${course.id}: ${[...sans].join('/')} both played at ${fen}`);
    }
  }
});

test('the explorer counts course lines through a position', async () => {
  const course = MASTER_COURSES[0];
  const pgn = await loadCoursePgn(course.id);
  const chess = new Chess();
  for (const san of course.firstMoves) chess.move(san);
  const [hit] = coursesAt([{ ...course, pgn }], chess.fen());
  assert.equal(hit.lines, course.lines);
});
