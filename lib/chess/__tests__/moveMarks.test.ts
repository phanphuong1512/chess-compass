import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAIN_MARKS, MORE_MARKS, isMoveMark, toggleMark } from '../moveMarks';

test('move marks: menu lists, guard and toggle', () => {
  assert.equal(MAIN_MARKS.length + MORE_MARKS.length, 11);
  assert.ok(isMoveMark('blunder'));
  assert.ok(!isMoveMark('awful'));
  assert.equal(toggleMark('best', 'best'), undefined);
  assert.equal(toggleMark(undefined, 'miss'), 'miss');
});
