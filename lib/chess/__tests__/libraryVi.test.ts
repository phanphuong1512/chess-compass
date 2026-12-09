import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MASTER_COURSES, loadCoursePgn } from '../libraryCourses';
import { commentVi, courseText, localizeCoursePgn, TRANSPOSITION_NOTE } from '../library/localize';
import { splitPgnIntoChapters, parseChapterTree } from '../pgnParser';

test('every course has a Vietnamese description and summary', () => {
  for (const c of MASTER_COURSES) {
    const vi = courseText(c, 'vi');
    assert.notEqual(vi.description, c.description, c.id);
    assert.notEqual(vi.summary, c.summary, c.id);
    assert.deepEqual(courseText(c, 'en'), { description: c.description, summary: c.summary });
  }
});

test('every comment of every course PGN has a Vietnamese translation', async () => {
  for (const c of MASTER_COURSES) {
    const pgn = await loadCoursePgn(c.id);
    const comments = [...pgn.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]);
    assert.ok(comments.length > 0, c.id);
    const missing = comments.filter((x) => commentVi(x) === null);
    assert.deepEqual(missing, [], c.id);
  }
});

test('localizing keeps the moves and comment positions, and English is unchanged', async () => {
  const c = MASTER_COURSES[0];
  const pgn = await loadCoursePgn(c.id);
  assert.equal(localizeCoursePgn(pgn, 'en'), pgn);
  const vi = localizeCoursePgn(pgn, 'vi');
  const shape = (p: string) =>
    splitPgnIntoChapters(p).map((ch) => parseChapterTree(ch.body).allNodes.map((n) => `${n.san}:${!!n.comment}`).join(' '));
  assert.deepEqual(shape(vi), shape(pgn));
  assert.notEqual(vi, pgn);
});

test('a transposition note is translated with or without an idea before it', () => {
  assert.equal(commentVi(TRANSPOSITION_NOTE), 'Chuyển về một thế cờ đã có ở biến khác trong khoá học này.');
  assert.equal(commentVi('Not a known idea.'), null);
});
