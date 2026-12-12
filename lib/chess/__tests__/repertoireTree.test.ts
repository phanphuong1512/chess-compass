import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { RepertoireDAG, STARTING_FEN } from '../dag';
import { extractRepertoireLines } from '../repertoireTree';

function rep(lines: string[], root = STARTING_FEN) {
  const dag = new RepertoireDAG();
  for (const l of lines) {
    let fen = root;
    for (const san of l.split(' ')) fen = dag.addMove(fen, san, 'r').node.fen;
  }
  return dag;
}

test('lines are numbered from the position, main line first', () => {
  const lines = extractRepertoireLines(rep(['e4 c5 Nf3 d6 d4 cxd4', 'e4 c5 c3 Nf6']), 'r');
  assert.equal(lines.length, 2);
  assert.equal(lines[0].formattedMoves, '1.e4 c5 2.Nf3 d6 3.d4 cxd4');
  assert.equal(lines[0].title, 'Main Line');
  assert.ok(lines[0].isMainLine);
  assert.deepEqual(lines[1].moves.map((m) => m.moveNumber), [1, 1, 2, 2]);
  assert.match(lines[1].title, /\(2\.c3\)$/);
  assert.equal(lines[1].isMainLine, false);
});

test('a repertoire rooted mid-game keeps the game move numbers', () => {
  const board = new Chess();
  for (const san of ['e4', 'c5', 'Nf3']) board.move(san);
  const lines = extractRepertoireLines(rep(['d6 d4'], board.fen()), 'r', board.fen());
  assert.equal(lines[0].formattedMoves, '2...d6 3.d4');
  assert.equal(lines[0].nodeIds.length, 3);
});
