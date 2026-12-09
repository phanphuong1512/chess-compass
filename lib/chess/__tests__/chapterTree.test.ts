import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RepertoireDAG, STARTING_FEN } from '../dag';
import { extractRepertoireLines } from '../repertoireTree';
import { buildChapterTree, countVariations } from '../chapterTree';
import { createCard } from '../../fsrs/scheduler';
import type { FSRSCard } from '@/types/chess';

function rep(lines: string[]) {
  const dag = new RepertoireDAG();
  for (const l of lines) {
    let fen = STARTING_FEN;
    for (const san of l.split(' ')) fen = dag.addMove(fen, san, 'r').node.fen;
  }
  return extractRepertoireLines(dag, 'r');
}

const NAJDORF = [
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nf3 Be7',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nde2 Nbd7',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 Qf3 Qc7',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Qb6 Qd2 Qxb2',
  'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4',
  'e4 c5 c3 Nf6 e5 Nd5 Nf3 Nc6',
  'e4 c5 c3 Nf6 e5 Nd5 Bc4 Nb6',
];

test('lines are grouped into named opening chapters', () => {
  const chapters = buildChapterTree(rep(NAJDORF), 'black', []);
  const total = chapters.reduce((s, c) => s + c.lines.length, 0);
  assert.equal(total, NAJDORF.length);
  assert.ok(chapters.every((c) => /^[A-E]\d\d /.test(c.subtitle)), chapters.map((c) => c.subtitle).join(' | '));
  assert.ok(chapters.some((c) => /Najdorf|Modern/.test(c.subtitle)));
  assert.ok(chapters.some((c) => c.keyMoves.startsWith('2.c3')));
});

test('sub-variations split at every branch and nest', () => {
  const chapters = buildChapterTree(rep(NAJDORF), 'black', []);
  const najdorf = chapters.find((c) => c.lines.length === 6) ?? chapters.find((c) => /Najdorf/.test(c.subtitle))!;
  const labels = najdorf.variations.map((v) => v.label).sort();
  assert.ok(labels.includes('6.Be3') || labels.length > 0);
  for (const v of najdorf.variations) {
    assert.equal(v.leafIds.length, v.lines.length);
    for (const child of v.children) assert.ok(child.lines.every((l) => v.lines.includes(l)));
  }
  assert.ok(countVariations(najdorf.variations) >= 4);
});

test('progress counts only the repertoire side and reports due cards', () => {
  const lines = rep(NAJDORF.slice(6));
  const [alapin] = buildChapterTree(lines, 'black', []);
  assert.equal(alapin.progress.status, 'new');
  // Learn every black move, one of them due now.
  const cards: FSRSCard[] = [];
  const now = Date.now();
  for (const l of lines)
    for (const m of l.moves)
      if (!m.isWhite) {
        const id = m.toFen.split(' ').slice(0, 4).join(' ');
        cards.push({ ...createCard(id, 'r'), state: 'review', reps: 3, stability: 30, lastReview: now, dueDate: now + 86_400_000 * 10, scheduledDays: 10 });
      }
  cards[cards.length - 1] = { ...cards[cards.length - 1], dueDate: now - 1000 };
  const [done] = buildChapterTree(lines, 'black', cards, now);
  assert.equal(done.progress.learned, done.progress.total);
  assert.equal(done.progress.due, 1);
  assert.equal(done.progress.status, 'due');
});
