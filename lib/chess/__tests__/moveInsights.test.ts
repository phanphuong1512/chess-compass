import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTING_FEN } from '../dag';
import { analyzeMoveHeuristics, computeHeatmapSquares, MOVE_BADGES } from '../moveInsights';

const ITALIAN = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

test('quality follows centipawn loss against the best move', () => {
  const q = (cp: number) => analyzeMoveHeuristics({ fen: STARTING_FEN, sanOrUci: 'e4', rankIndex: 1, cpFromSide: cp, bestCpFromSide: 300 }).quality;
  assert.equal(q(288), 'best');
  assert.equal(q(262), 'good');
  assert.equal(q(210), 'inaccuracy');
  assert.equal(q(100), 'mistake');
  assert.equal(q(99), 'blunder');
});

test('a large gap to the second line makes the top move an only move', () => {
  const a = analyzeMoveHeuristics({ fen: STARTING_FEN, sanOrUci: 'e4', rankIndex: 0, cpFromSide: 40, bestCpFromSide: 40, secondBestCpFromSide: -60 });
  assert.equal(a.badge, 'only-move');
  assert.equal(a.insightTitle, 'Critical only move');
});

test('mistakes are flagged before anything else', () => {
  const a = analyzeMoveHeuristics({ fen: STARTING_FEN, sanOrUci: 'e4', rankIndex: 0, cpFromSide: -150, bestCpFromSide: 40, secondBestCpFromSide: -200 });
  assert.equal(a.badge, 'common-mistake');
});

test('castling is a model move with a king-safety note', () => {
  const a = analyzeMoveHeuristics({ fen: ITALIAN, sanOrUci: 'O-O', rankIndex: 2, cpFromSide: 20, bestCpFromSide: 30 });
  assert.equal(a.badge, 'model-move');
  assert.equal(a.insightTitle, 'King safety');
});

test('a knight on a central post names its square', () => {
  const a = analyzeMoveHeuristics({ fen: STARTING_FEN, sanOrUci: 'g1f3', rankIndex: 1 });
  assert.equal(a.insightTitle, 'Central knight');
  assert.deepEqual(a.coachParams, { square: 'f3' });
});

test('a rarely played move close to the best is a hidden gem', () => {
  const a = analyzeMoveHeuristics({ fen: STARTING_FEN, sanOrUci: 'c4', rankIndex: 3, cpFromSide: 20, bestCpFromSide: 30, playRatePct: 4 });
  assert.equal(a.badge, 'hidden-gem');
});

test('every badge has a label, description and colour', () => {
  for (const b of Object.values(MOVE_BADGES)) {
    assert.ok(b.label && b.description && /^#[0-9A-F]{6}$/i.test(b.color), b.id);
  }
});

test('heatmap colours run from red (worst) to green (best)', () => {
  const lines = [
    { pv: ['e2e4'], scoreCp: 40 },
    { pv: ['d2d4'], scoreCp: 30 },
    { pv: ['g2g4'], scoreCp: -120 },
  ] as Parameters<typeof computeHeatmapSquares>[3];
  const tags = computeHeatmapSquares(STARTING_FEN, null, null, lines);
  const by = Object.fromEntries(tags.map((t) => [t.square, t]));
  assert.equal(by.e2.color, '#16a34a');
  assert.equal(by.g2.color, '#dc2626');
  assert.equal(by.e2.label, '+0.4');
});
