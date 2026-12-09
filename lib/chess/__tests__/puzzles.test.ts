import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import daily from './fixtures/lichess-puzzle-daily.json';
import next from './fixtures/lichess-puzzle-next.json';
import { checkPuzzleMove, parseLichessPuzzle, themeLabel } from '../puzzles';

test('the puzzle starts after the whole game PGN; the first solution move is the solver\'s', () => {
  for (const raw of [daily, next]) {
    const p = parseLichessPuzzle(raw)!;
    assert.ok(p, 'parsed');
    const c = new Chess(p.fen);
    const first = c.move({ from: p.solution[0].slice(0, 2), to: p.solution[0].slice(2, 4), promotion: p.solution[0][4] });
    assert.ok(first, 'first solution move is legal for the side to move');
    assert.equal(p.orientation, c.turn() === 'w' ? 'black' : 'white');
    assert.ok(p.lastMove);
    assert.ok(p.rating > 0);
  }
});

test('the full line is played: solver, reply, solver ... then solved', () => {
  const p = parseLichessPuzzle(daily)!;
  const c = new Chess(p.fen);
  let at = 0;
  for (;;) {
    const step = checkPuzzleMove(p, c.fen(), at, p.solution[at]);
    c.move({ from: p.solution[at].slice(0, 2), to: p.solution[at].slice(2, 4), promotion: p.solution[at][4] });
    if (step.kind === 'solved') break;
    assert.equal(step.kind, 'continue');
    if (step.kind !== 'continue') return;
    c.move({ from: step.reply.slice(0, 2), to: step.reply.slice(2, 4), promotion: step.reply[4] });
    at = step.next;
  }
  assert.equal(at, p.solution.length - 1);
});

test('a wrong first move is wrong; broken data is rejected', () => {
  const p = parseLichessPuzzle(next)!;
  const legal = new Chess(p.fen).moves({ verbose: true }).find((m) => `${m.from}${m.to}` !== p.solution[0])!;
  assert.equal(checkPuzzleMove(p, p.fen, 0, `${legal.from}${legal.to}`).kind, 'wrong');
  assert.equal(parseLichessPuzzle({}), null);
  assert.equal(parseLichessPuzzle({ ...next, puzzle: { ...next.puzzle, solution: ['a1a8'] } }), null);
});

test('any mate on the last move counts', () => {
  // White to move: Ra8# and Rb8# both mate. The solution lists Ra8#.
  const fen = '7k/6pp/8/8/8/8/8/RR4K1 w - - 0 1';
  const p = { id: 'x', fen, lastMove: null, orientation: 'white' as const, rating: 1, plays: 1, themes: [], solution: ['a1a8'], gameUrl: '' };
  assert.equal(checkPuzzleMove(p, fen, 0, 'b1b8').kind, 'solved');
  assert.equal(checkPuzzleMove(p, fen, 0, 'b1b7').kind, 'wrong');
  assert.equal(themeLabel('mateIn2'), 'Mate in 2');
});
