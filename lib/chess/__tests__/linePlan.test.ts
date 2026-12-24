import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { buildLinePlan, engineRoutes, structuralPlan } from '@/lib/chess/linePlan';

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

test('the engine line becomes routes per piece, for both sides', () => {
  const routes = text(engineRoutes(NAJDORF, 'b8d7 g2g4 b7b5 g4g5 f6h5 c1b1 d7b6'.split(' '), 'white'));
  assert.deepEqual(routes, ['threat:Nb8-d7-b6', 'plan:Pg2-g4-g5', 'threat:Pb7-b5', 'threat:Nf6-h5', 'plan:Kc1-b1']);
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
