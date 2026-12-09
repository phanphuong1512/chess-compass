import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import type { ExplorerResult, FSRSCard } from '@/types/chess';
import { fenToNodeId, STARTING_FEN } from '../dag';
import type { RepertoireLine } from '../repertoireTree';
import {
  buildLineTree,
  coursesAt,
  dominantStatus,
  linesThrough,
  mergeMoveRows,
  repertoireMovesAt,
  reviewLine,
  type RepLine,
} from '../explorer';

function makeLine(id: string, sans: string[], rep = 'Rep A'): RepLine {
  const chess = new Chess();
  const moves = sans.map((san, i) => {
    const fromFen = chess.fen();
    const mv = chess.move(san);
    return { fromFen, toFen: chess.fen(), san: mv.san, uci: `${mv.from}${mv.to}`, moveNumber: Math.floor(i / 2) + 1, isWhite: i % 2 === 0 };
  });
  const line: RepertoireLine = {
    id,
    title: id,
    moves,
    formattedMoves: sans.join(' '),
    nodeIds: moves.map((m) => fenToNodeId(m.toFen)),
    isMainLine: false,
    leafNodeId: fenToNodeId(moves[moves.length - 1].toFen),
  };
  return { line, repertoireId: rep, repertoireName: rep };
}

function fenAfter(sans: string[]): string {
  const c = new Chess();
  sans.forEach((s) => c.move(s));
  return c.fen();
}

const card = (nodeId: string, reps: number, lapses: number): FSRSCard => ({
  id: nodeId,
  nodeId,
  state: reps ? 'review' : 'new',
  stability: 1,
  difficulty: 5,
  elapsedDays: 0,
  scheduledDays: 1,
  reps,
  lapses,
  lastReview: 0,
  dueDate: 0,
});

const vienna = makeLine('v1', ['e4', 'e5', 'Nc3', 'Nf6', 'f4'], 'Vienna');
const vienna2 = makeLine('v2', ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4'], 'Vienna');
const london = makeLine('l1', ['d4', 'd5', 'Bf4'], 'London');
const all = [vienna, vienna2, london];

test('repertoire moves at the start count lines per move', () => {
  const moves = repertoireMovesAt(all, STARTING_FEN);
  assert.deepEqual(
    moves.map((m) => [m.san, m.lines, m.repertoires.join()]),
    [
      ['e4', 2, 'Vienna'],
      ['d4', 1, 'London'],
    ]
  );
  assert.equal(linesThrough(all, fenAfter(['e4', 'e5', 'Nc3'])).length, 2);
});

test('database moves are merged after repertoire moves with their share', () => {
  const db: ExplorerResult = {
    white: 0,
    draws: 0,
    black: 0,
    moves: [
      { uci: 'e2e4', san: 'e4', white: 40, draws: 20, black: 40, averageRating: 2400 },
      { uci: 'c2c4', san: 'c4', white: 30, draws: 40, black: 30, averageRating: 2400 },
    ],
  };
  const rows = mergeMoveRows(repertoireMovesAt(all, STARTING_FEN), db);
  assert.deepEqual(rows.map((r) => r.san), ['e4', 'd4', 'c4']);
  assert.equal(rows[0].share, 50);
  assert.equal(rows[1].games, 0, 'repertoire move missing from the database has no games');
  assert.equal(rows[2].yourLines, 0);
});

test('line review: unlearned, clean, shaky and weak', () => {
  const ids = vienna.line.nodeIds;
  const map = (cs: FSRSCard[]) => new Map(cs.map((c) => [c.nodeId, c]));
  assert.equal(reviewLine(vienna.line, map([card(ids[0], 2, 0), card(ids[2], 0, 0)])).status, 'unlearned');
  assert.equal(reviewLine(vienna.line, map([card(ids[0], 3, 0), card(ids[2], 2, 0)])).status, 'clean');
  assert.equal(reviewLine(vienna.line, map([card(ids[0], 5, 1), card(ids[2], 5, 0)])).status, 'shaky');
  assert.equal(reviewLine(vienna.line, map([card(ids[0], 2, 2), card(ids[2], 2, 1)])).status, 'weak');
  // Opponent moves get cards too but are never drilled: they must not keep a line "unlearned".
  assert.equal(reviewLine(vienna.line, map([card(ids[0], 3, 0), card(ids[1], 0, 0), card(ids[2], 2, 0)]), 'white').status, 'clean');
  assert.equal(reviewLine(vienna.line, map([card(ids[0], 3, 0), card(ids[1], 0, 0), card(ids[2], 2, 0)])).status, 'unlearned');
  assert.equal(dominantStatus({ unlearned: 3, clean: 1, shaky: 0, weak: 1 }), 'weak');
});

test('line tree branches at the first difference and counts lines', () => {
  const shared = fenToNodeId(fenAfter(['e4', 'e5']));
  const cards = new Map([[shared, card(shared, 4, 1)]]);
  const tree = buildLineTree(all, STARTING_FEN, () => ({ status: 'unlearned', learned: 0, cards: 0, reps: 0, lapses: 0 }), cards, 6);
  assert.equal(tree.cards, 1, 'a position shared by two lines counts once');
  assert.equal(tree.lapses, 1);
  assert.equal(tree.lines, 3);
  const e4 = tree.children.find((c) => c.san === 'e4')!;
  assert.equal(e4.lines, 2);
  const nc3 = e4.children[0].children[0];
  assert.deepEqual(nc3.path, ['e4', 'e5', 'Nc3']);
  assert.deepEqual(nc3.children.map((c) => c.san).sort(), ['Nc6', 'Nf6']);
});

test('courses reaching a position list their next moves', () => {
  const courses = [
    { id: 'c1', title: 'Vienna', color: 'white' as const, pgn: '[Event "A"]\n1. e4 e5 2. Nc3 Nf6 3. f4 *\n\n[Event "B"]\n1. e4 e5 2. Nc3 Nc6 3. Bc4 *' },
    { id: 'c2', title: 'London', color: 'white' as const, pgn: '[Event "A"]\n1. d4 d5 2. Bf4 *' },
  ];
  const hits = coursesAt(courses, fenAfter(['e4', 'e5']));
  assert.equal(hits.length, 1);
  assert.equal(hits[0].lines, 2);
  assert.deepEqual(hits[0].next, [{ san: 'Nc3', lines: 2 }]);
});

test('a move stored twice does not double the paths through it', async () => {
  const { RepertoireDAG } = await import('../dag');
  const { extractRepertoireLines } = await import('../repertoireTree');
  const dag = new RepertoireDAG();
  const a = dag.addMove(STARTING_FEN, 'e4', 'r');
  const b = dag.addMove(a.node.fen, 'e5', 'r');
  const c = dag.addMove(a.node.fen, 'c5', 'r');
  const nodes = [a.node, b.node, c.node];
  const edges = [a.edge, b.edge, c.edge];
  const doubled = new RepertoireDAG(nodes, [...edges, ...edges.map((e) => ({ ...e }))]);
  assert.equal(extractRepertoireLines(doubled, 'r').length, 2);
});
