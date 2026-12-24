import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess, type Square } from 'chess.js';
import { STRUCTURES, STRUCTURE_SECTIONS, modelLesson, practiceLesson, skeletonFen, structureById } from '../catalog';

test('22 structures with unique ids, each in a known section', () => {
  assert.equal(STRUCTURES.length, 22);
  assert.equal(new Set(STRUCTURES.map((s) => s.id)).size, 22);
  for (const s of STRUCTURES) assert.ok(STRUCTURE_SECTIONS.some((x) => x.id === s.section), s.id);
  assert.equal(structureById('nope'), undefined);
});

test('every skeleton is a board with at most eight pawns a side and arrows between real squares', () => {
  for (const s of STRUCTURES) {
    const board = new Chess(skeletonFen(s));
    for (const side of ['white', 'black'] as const) {
      assert.ok(s[side].split(' ').length <= 8, s.id);
      const plan = s.plans[side];
      assert.ok(plan.arrows.length >= 1 && plan.keys.length >= 1 && plan.points.length === 3, `${s.id} ${side}`);
      for (const a of plan.arrows) assert.match(a, /^[a-h][1-8][a-h][1-8]$/, `${s.id} ${a}`);
      for (const k of plan.keys) assert.match(k, /^[a-h][1-8]$/, `${s.id} ${k}`);
    }
    assert.equal(board.get('g1' as Square)?.type, 'k');
  }
});

test('the model game and the practice follow the real games, with text for every move in both languages', () => {
  for (const s of STRUCTURES) {
    const model = modelLesson(s).steps;
    const practice = practiceLesson(s).steps;
    assert.ok(model.length >= 5, `${s.id}: model ${model.length}`);
    assert.ok(practice.length >= 4, `${s.id}: practice ${practice.length}`);
    for (const step of [...model, ...practice])
      for (const t of [step.goal.en, step.goal.vi, step.why.en, step.why.vi]) assert.ok(t.trim(), `${s.id} ${step.san}`);
    // A hidden move must not be given away by its own goal.
    for (const step of practice)
      for (const t of [step.goal.en, step.goal.vi]) assert.ok(!t.split(/[\s.,]+/).includes(step.san), `${s.id}: ${step.san}`);
  }
});
