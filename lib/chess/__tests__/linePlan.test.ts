import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { buildLinePlan, engineRoutes, structuralPlan, needsOwnPlan, ownTurnFen } from '@/lib/chess/linePlan';

const after = (moves: string) => {
  const c = new Chess();
  for (const m of moves.split(' ')) c.move(m);
  return c.fen();
};
const text = (routes: { piece: string; squares: string[]; kind: string }[]) => routes.map((r) => `${r.kind}:${r.piece}${r.squares.join('-')}`);

const NAJDORF = after('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O O-O-O');

test('Najdorf: d5 is the key square and d6 the weak pawn', () => {
  const plan = structuralPlan(NAJDORF, 'white');
  assert.deepEqual(plan.keySquares, ['d5']);
  assert.deepEqual(plan.weakPawns, ['d6']);
});

test('the engine line becomes routes per piece, three moves a side', () => {
  const routes = text(engineRoutes(NAJDORF, 'b8d7 g2g4 b7b5 g4g5 f6h5 c1b1 d7b6'.split(' '), 'white'));
  assert.deepEqual(routes, ['threat:Nb8-d7', 'plan:Pg2-g4-g5', 'threat:Pb7-b5', 'threat:Nf6-h5', 'plan:Kc1-b1']);
});

test('Lichess castling notation is read, a recapture is not a plan, an illegal move ends the line', () => {
  const castle = after('e4 e5 Nf3 Nc6 Bc4 Bc5');
  assert.deepEqual(text(engineRoutes(castle, ['e1h1', 'g8f6'], 'white')), ['plan:Ke1-g1', 'threat:Ng8-f6']);
  const trade = after('e4 d5');
  assert.deepEqual(text(engineRoutes(trade, ['e4d5', 'd8d5', 'b1c3', 'a1a8'], 'white')), ['plan:Pe4-d5', 'plan:Nb1-c3']);
});

test('Italian: d3-d4 is the break, found without the engine', () => {
  const plan = buildLinePlan(after('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 a4 Ba7'), 'white');
  assert.ok(plan.arrows.some((a) => a.from === 'd3' && a.to === 'd4' && a.kind === 'idea'));
});

test('against an isolated pawn the square in front of it is the key square', () => {
  const plan = structuralPlan(after('e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 Bd3 cxd4 cxd4 Nc6 O-O Be7 Nc3 Qd6'), 'black');
  assert.deepEqual(plan.keySquares, ['d5']);
  assert.deepEqual(plan.weakPawns, ['d4']);
});

test("the king's own pawns are never sent forward as an idea", () => {
  const plan = structuralPlan(after('d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O'), 'black');
  assert.ok(!plan.routes.some((r) => r.piece === 'P' && 'gh'.includes(r.squares[0][0])));
});

test('only moves that can be played on the position shown are drawn', () => {
  // Black takes on d4, the queen takes back and goes on to c5; the rook needs the c6 knight gone.
  const fen = 'r4rk1/pp1bqpp1/2n1p2p/8/1b1NN3/P3P3/1P2BPPP/2RQ1RK1 b - - 0 1';
  const plan = buildLinePlan(fen, 'white', [['c6d4', 'd1d4', 'b4a5', 'd4c5', 'a5d8', 'c5e7', 'd8e7', 'c1c7', 'f8d8', 'c7b7']]);
  assert.ok(!plan.arrows.some((a) => a.from === 'd4'), 'no queen move drawn from the knight');
  assert.ok(!plan.arrows.some((a) => a.to === 'c7'), 'no rook move through the c6 knight');
  assert.ok(plan.arrows.some((a) => a.from === 'c6' && a.to === 'd4' && a.kind === 'threat'));
  assert.ok(plan.keySquares.includes('d6'), 'the hole on d6 is circled');
  // Every move of White waits for the trade on d4, so the engine's choice for White to move fills in.
  assert.ok(needsOwnPlan(plan));
  assert.equal(ownTurnFen(fen, 'white')?.split(' ')[1], 'w');
  const filled = buildLinePlan(fen, 'white', [['c6d4', 'd1d4']], ['a3b4', 'c6d4', 'd1d4']);
  assert.deepEqual(filled.arrows.filter((a) => a.kind === 'plan'), [{ from: 'a3', to: 'b4', kind: 'plan' }]);
});

test('a rook does not move on from a square it only reaches by castling', () => {
  const plan = buildLinePlan(after('e4 e5 Nf3 Nc6 Bc4 Bc5'), 'white', [['e1g1', 'g8f6', 'f1e1', 'e8g8', 'c2c3']]);
  assert.ok(plan.arrows.some((a) => a.from === 'e1' && a.to === 'g1'));
  assert.ok(!plan.arrows.some((a) => a.from === 'f1'));
});

test('there is always a square to circle', () => {
  for (const line of ['e4', 'd4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+ Nbd2 Qe7 e3 Ngxe5 Nxe5 Nxe5 Be2 d6 O-O a5 a3 Bc5'])
    for (const color of ['white', 'black'] as const) assert.ok(structuralPlan(after(line), color).keySquares.length > 0);
});
