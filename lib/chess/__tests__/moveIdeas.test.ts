import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { moveIdeas, whyMoveFails } from '../moveIdeas';

/** Ideas of the last move of a line given in SAN. */
function ideas(line: string): string {
  const c = new Chess();
  const moves = line.split(' ').map((san) => c.move(san));
  const last = moves[moves.length - 1];
  const prev = moves[moves.length - 2];
  return moveIdeas(last.before, last.from + last.to, undefined, prev && { san: prev.san, uci: prev.from + prev.to }).join(' ');
}
const why = (line: string, played: string, expected: string) => {
  const c = new Chess();
  if (line) line.split(' ').forEach((san) => c.move(san));
  return whyMoveFails(c.fen(), played, expected);
};

test('names the point of ordinary opening moves', () => {
  assert.match(ideas('e4'), /centre and controls d5, f5\. Opens the way for the bishop on f1/);
  assert.match(ideas('e4 e5 Nf3'), /Threatens to win the pawn on e5/);
  assert.match(ideas('e4 e5 Nf3 Nc6'), /Defends the pawn on e5/);
  assert.match(ideas('e4 e5 Nf3 Nc6 Bc4'), /Develops the bishop, aiming at .*f7\. The king can now castle/);
  assert.match(ideas('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O'), /king to safety/);
});

test('tells trades, recaptures, pins and offers apart', () => {
  assert.equal(ideas('e4 d5 exd5 Qxd5').split('.')[0], 'Takes back on d5');
  assert.match(ideas('d4 Nf6 c4 e6 Nc3 Bb4'), /Pins the knight on c3 to the king/);
  assert.match(ideas('e4 e5 f4'), /Offers the pawn on f4/);
  assert.match(ideas('d4 d5 Nc3 Nf6 Bf4 a6 Nxd5'), /Gives up the knight for the pawn on d5/);
  assert.equal(ideas('f3 e5 g4 Qh4'), 'Checkmate.');
});

test('a wrong move is explained only by what it really loses', () => {
  assert.equal(why('e4 e5', 'd1h5', 'g1f3'), null);
  assert.match(why('e4 d5 exd5 Qxd5 Nc3', 'd5d3', 'd5a5') ?? '', /queen on d3 hanging: [BcQ]xd3 wins material/);
  assert.match(why('f3 e5', 'g2g4', 'e2e4') ?? '', /Qh4#, checkmate/);
  // The gambit pawn is lost after the line's own move too: that is not why the move is wrong.
  assert.equal(why('d4 d5 c4 e6', 'g1f3', 'b1c3'), null);
});
