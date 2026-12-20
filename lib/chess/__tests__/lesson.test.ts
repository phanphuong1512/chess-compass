import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RepertoireDAG, STARTING_FEN, fenToNodeId } from '../dag';
import { extractRepertoireLines } from '../repertoireTree';
import { buildLessonSteps, cardNeeds, filterLessonLines, graduateAfterRetry, gradingMode, introMessage, lineKey, moveLabel, pickLessonLines, ratingFor } from '../lesson';
import { createCard, DEFAULT_SRS_SETTINGS, isCardDueForReview, scheduleReview } from '../../fsrs/scheduler';
import type { FSRSCard } from '@/types/chess';

function rep(lines: string[]) {
  const dag = new RepertoireDAG();
  for (const l of lines) {
    let fen = STARTING_FEN;
    for (const san of l.split(' ')) fen = dag.addMove(fen, san, 'r').node.fen;
  }
  return extractRepertoireLines(dag, 'r');
}

const LINES = ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'e4 c5 c3 Nf6 e5 Nd5'];
const DAY = 86_400_000;

test('lesson steps mark your moves and carry annotations', () => {
  const [line] = rep(LINES).filter((l) => l.moves.length === 10);
  const steps = buildLessonSteps(line, 'black', (_fen, san) => (san === 'a6' ? { comment: ' The Najdorf. ', nag: '!' } : undefined));
  assert.equal(steps.length, 10);
  assert.deepEqual(
    steps.map((s) => s.ours),
    [false, true, false, true, false, true, false, true, false, true]
  );
  const last = steps[9];
  assert.equal(last.note, 'The Najdorf.');
  assert.equal(last.nag, '!');
  assert.match(last.opening ?? '', /Najdorf/);
  // An opening name is announced once, when it first appears.
  const names = steps.map((s) => s.opening).filter(Boolean);
  assert.equal(new Set(names).size, names.length);
});

test('move labels are numbered from the ply', () => {
  assert.equal(moveLabel('e4', 0), '1.e4');
  assert.equal(moveLabel('c5', 1), '1...c5');
  assert.equal(moveLabel('cxd4', 5), '3...cxd4');
});

test('intro names the side and the mode', () => {
  assert.match(introMessage('learn', 'the Najdorf', 'black', 3), /You play Black/);
  assert.match(introMessage('review', 'the Najdorf', 'black', 1), /1 line /);
  assert.match(introMessage('overstudy', 'x', 'white', 2), /not changed/);
});

test('ratings: wrong is Again, hinted is Hard, overstudy never grades', () => {
  assert.equal(ratingFor('learn', 'new', { wrong: false, hinted: false }), 3);
  assert.equal(ratingFor('learn', 'known', { wrong: false, hinted: false }), null);
  assert.equal(ratingFor('learn', 'known', { wrong: true, hinted: false }), 1);
  assert.equal(ratingFor('review', 'due', { wrong: false, hinted: true }), 2);
  assert.equal(ratingFor('review', 'due', { wrong: false, hinted: false }), 3);
  assert.equal(ratingFor('review', 'known', { wrong: false, hinted: false }), null);
  assert.equal(ratingFor('overstudy', 'due', { wrong: true, hinted: false }), null);
});

test('lines are picked by what the mode needs', () => {
  const lines = rep(LINES);
  const now = Date.now();
  const cards = new Map<string, FSRSCard>();
  // Learn every black move of the c3 line; one of them is due again.
  const c3 = lines.find((l) => l.moves[2].san === 'c3')!;
  for (const m of c3.moves.filter((m) => !m.isWhite)) {
    const id = fenToNodeId(m.toFen);
    cards.set(id, { ...createCard(id, 'r'), reps: 2, state: 'review', stability: 10, scheduledDays: 10, dueDate: now + 10 * DAY, lastReview: now - DAY });
  }
  const nd5 = fenToNodeId(c3.moves[5].toFen);
  cards.set(nd5, { ...cards.get(nd5)!, dueDate: now - DAY });
  assert.equal(cardNeeds(cards.get(nd5), now), 'due');
  assert.equal(cardNeeds(undefined, now), 'new');

  const learn = pickLessonLines(lines, 'learn', 'black', cards, now);
  assert.equal(learn.length, 1);
  assert.notEqual(learn[0].moves[2].san, 'c3');
  const review = pickLessonLines(lines, 'review', 'black', cards, now);
  assert.equal(review.length, 1);
  assert.equal(review[0].moves[2].san, 'c3');
  assert.equal(pickLessonLines(lines, 'overstudy', 'black', cards, now).length, 2);
});

test('learn recall is graded like a review of the new moves', () => {
  const r = (res: { wrong: boolean; hinted: boolean }) => ratingFor(gradingMode('learn'), 'new', res);
  assert.equal(r({ wrong: false, hinted: false }), 3);
  assert.equal(r({ wrong: false, hinted: true }), 2);
  assert.equal(r({ wrong: true, hinted: false }), 1);
  assert.equal(gradingMode('overstudy'), 'overstudy');
});

test('filterLessonLines by lineKeys keeps only the selected move order when lines transpose to the same leaf', () => {
  // Two move orders reaching the exact same leaf position (transposition):
  // 1) 1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 dxc4
  // 2) 1.d4 d5 2.c4 dxc4 3.Nf3 Nf6 4.Nc3 e6
  const qgdOrder = 'd4 d5 c4 e6 Nc3 Nf6 Nf3 dxc4';
  const qgaOrder = 'd4 d5 c4 dxc4 Nf3 Nf6 Nc3 e6';
  const lines = rep([qgdOrder, qgaOrder]);
  assert.equal(lines.length, 2);
  assert.equal(lines[0].leafNodeId, lines[1].leafNodeId);

  const qgaLine = lines.find((l) => l.moves[3].san === 'dxc4')!;
  const filtered = filterLessonLines(lines, { lineKeys: [lineKey(qgaLine)] });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].moves[3].san, 'dxc4');
});

test('graduateAfterRetry schedules a missed card for 1 day instead of leaving it immediately due', () => {
  const now = Date.UTC(2026, 11, 20, 10, 0, 0);
  const fresh = createCard('n1', 'r');
  const missed = scheduleReview(fresh, 1, DEFAULT_SRS_SETTINGS, now).card;
  assert.equal(missed.state, 'learning');
  assert.equal(isCardDueForReview(missed, now), true);

  const graduated = graduateAfterRetry(missed, DEFAULT_SRS_SETTINGS, now);
  assert.ok(graduated);
  assert.equal(graduated.card.state, 'review');
  assert.equal(graduated.card.scheduledDays, 1);
  assert.equal(graduated.card.lapses, 1);
  assert.equal(isCardDueForReview(graduated.card, now), false);

  // Already-graduated review cards are left untouched.
  assert.equal(graduateAfterRetry(graduated.card, DEFAULT_SRS_SETTINGS, now), null);
});
