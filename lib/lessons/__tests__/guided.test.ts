import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENDGAME_GUIDES, guideFor } from '@/lib/endgame/guides';
import { POSITIONS } from '@/lib/endgame/catalog';
import { buildGuide, moveNumber, type GuidedLesson } from '../guided';

/** Every lesson can be played to the end and says, in both languages, what each move is for. */
export function checkGuide(id: string, lesson: GuidedLesson, side: string) {
  assert.ok(lesson.steps.length > 0, `${id}: no steps`);
  for (const s of lesson.steps) {
    assert.equal(s.fen.split(' ')[1], side, `${id}: ${s.san} is not the user's move`);
    for (const text of [s.goal, s.why, lesson.takeaway, ...(s.scene ? [s.scene] : [])]) {
      assert.ok(text.en.trim() && text.vi.trim(), `${id}: ${s.san} has an empty text`);
      assert.notEqual(text.en, text.vi, `${id}: ${s.san} is not translated`);
    }
  }
}

test('buildGuide plays moves, replies and jumps', () => {
  const g = buildGuide('8/8/8/8/8/2k5/8/K6R w - - 0 1', {
    rows: [
      ['Rh3+', 'Kb4', 'a', 'b', 'c', 'd'],
      ['k7/8/1K6/8/8/8/8/7R w - - 4 9', 'now', 'nay'],
      ['Rh8#', '', 'a', 'b', 'c', 'd'],
    ],
    takeaway: ['x', 'y'],
  });
  assert.equal(g.steps.length, 2);
  assert.equal(g.steps[0].reply?.san, 'Kb4');
  assert.deepEqual(g.steps[1].scene, { en: 'now', vi: 'nay' });
  assert.equal(moveNumber(g.steps[1].fen), '9.');
  assert.throws(() => buildGuide('8/8/8/8/8/2k5/8/K6R w - - 0 1', { rows: [['Rh1', '', 'a', 'b', 'c', 'd']], takeaway: ['x', 'y'] }));
});

test('every endgame has a lesson, and no lesson is left without its endgame', () => {
  assert.deepEqual(Object.keys(ENDGAME_GUIDES).sort(), POSITIONS.map((p) => p.id).sort());
  for (const p of POSITIONS) checkGuide(p.id, guideFor(p), p.fen.split(' ')[1]);
});
