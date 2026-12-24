import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { MASTER_COURSES } from '../libraryCourses';
import { TRY_COURSE_ID, TRY_LINE, TRY_PLAN, courseForOpening } from '../tryLine';

test('the welcome lesson is legal and its plan is playable from the final position', () => {
  const chess = new Chess();
  for (const s of TRY_LINE) {
    chess.move(s.san);
    if (s.reply) chess.move(s.reply);
  }
  const f = chess.fen().split(' ');
  f[1] = 'w';
  f[3] = '-';
  for (const { from, to } of TRY_PLAN.arrows) assert.doesNotThrow(() => new Chess(f.join(' ')).move({ from, to }), `${from}-${to}`);
  assert.ok(MASTER_COURSES.some((c) => c.id === TRY_COURSE_ID));
});

test('an opening leads to the course for the same side with the longest shared start', () => {
  const sicilian = courseForOpening({ color: 'black', sampleMoves: 'e4 c5 Nf3 d6 d4 cxd4' });
  assert.deepEqual(sicilian?.firstMoves, ['e4', 'c5']);
  assert.equal(sicilian?.color, 'black');
  const italian = courseForOpening({ color: 'white', sampleMoves: 'e4 e5 Nf3 Nc6 Bc4 Bc5' });
  assert.equal(italian?.id, 'course_italian');
  assert.equal(courseForOpening({ color: 'white', sampleMoves: 'a4 h5' }), null);
  assert.equal(courseForOpening({ color: 'white', sampleMoves: '' }), null);
});
