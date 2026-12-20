import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import type { FSRSCard, RepertoireEdge } from '@/types/chess';
import { fenToNodeId, STARTING_FEN } from '@/lib/chess/dag';
import { capLearnLines, countLearnedLines, newLineAllowance } from '../learnCap';

/** Edges for SAN lines from the start, shared prefixes merged (like a repertoire tree). */
function build(repertoireId: string, lines: string[][]): { edges: RepertoireEdge[]; targets: string[][] } {
  const edges = new Map<string, RepertoireEdge>();
  const targets: string[][] = [];
  for (const line of lines) {
    const c = new Chess();
    const ids: string[] = [];
    line.forEach((san, i) => {
      const from = fenToNodeId(c.fen());
      c.move(san);
      const to = fenToNodeId(c.fen());
      ids.push(to);
      const key = `${from}|${san}`;
      if (!edges.has(key)) edges.set(key, { fromNodeId: from, toNodeId: to, san, uci: '', repertoireId, sortOrder: i + edges.size });
    });
    targets.push(ids);
  }
  return { edges: [...edges.values()], targets };
}

function card(nodeId: string, repertoireId: string, learned: boolean): FSRSCard {
  return {
    id: `card_${nodeId}_${repertoireId}`,
    nodeId,
    repertoireId,
    state: learned ? 'review' : 'new',
    stability: 1,
    difficulty: 5,
    elapsedDays: 0,
    scheduledDays: 1,
    reps: learned ? 1 : 0,
    lapses: 0,
    lastReview: 0,
    dueDate: 0,
  } as FSRSCard;
}

const ROOT = fenToNodeId(STARTING_FEN);

describe('free-plan learning cap', () => {
  test('a line counts once every move of yours on it is learned', () => {
    // White repertoire: 1.e4 e5 2.Nf3 and 1.e4 c5 2.Nf3 (two lines sharing 1.e4).
    const { edges, targets } = build('w', [
      ['e4', 'e5', 'Nf3'],
      ['e4', 'c5', 'Nf3'],
    ]);
    const reps = [{ id: 'w', color: 'white' as const }];
    // Only 1.e4 learned: no line done.
    let cards = [card(targets[0][0], 'w', true)];
    assert.deepEqual(countLearnedLines(reps, edges, cards, ROOT), { learned: 0, total: 2 });
    // 2.Nf3 after 1...e5 learned too: the first line is done. Black's moves need no card.
    cards = [card(targets[0][0], 'w', true), card(targets[0][2], 'w', true), card(targets[1][2], 'w', false)];
    assert.deepEqual(countLearnedLines(reps, edges, cards, ROOT), { learned: 1, total: 2 });
  });

  test('counts every repertoire with its own colour and cards', () => {
    const white = build('w', [['e4', 'e5']]);
    const black = build('b', [['e4', 'c5']]);
    const reps = [
      { id: 'w', color: 'white' as const },
      { id: 'b', color: 'black' as const },
    ];
    // The black repertoire's 1...c5 is learned; a card of the same position in another
    // repertoire would not count for it.
    const cards = [card(black.targets[0][1], 'b', true)];
    assert.deepEqual(countLearnedLines(reps, [...white.edges, ...black.edges], cards, ROOT), { learned: 1, total: 2 });
  });

  test('allowance and session cap', () => {
    assert.equal(newLineAllowance(200, 150), 50);
    assert.equal(newLineAllowance(200, 250), 0);
    assert.equal(newLineAllowance(null, 999), Infinity);
    assert.deepEqual(capLearnLines([1, 2, 3], 2), [1, 2]);
    assert.deepEqual(capLearnLines([1, 2, 3], Infinity), [1, 2, 3]);
    assert.deepEqual(capLearnLines([1, 2, 3], null), [1, 2, 3]);
    assert.deepEqual(capLearnLines([1, 2, 3], 0), []);
  });
});
