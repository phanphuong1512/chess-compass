import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { pathOpening, transpositionNotes, trackOpenings } from '../openingPath';

function moves(line: string) {
  const c = new Chess();
  return line.split(' ').map((san) => {
    c.move(san);
    return { toFen: c.fen(), san };
  });
}

const SLAV_TO_ORTHODOX = 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 Nbd7 e3 Be7 Qc2 O-O Rd1';
const SLAV_TO_AGINCOURT = 'd4 d5 c4 c6 Nf3 e6 Qc2 Nf6';
const SLAV_TO_CATALAN = 'd4 d5 c4 c6 Nf3 e6 Qc2 Nf6 g3 Be7 Bg2 O-O O-O';

test('a Slav stays a Slav when its position matches another opening', () => {
  for (const line of [SLAV_TO_ORTHODOX, SLAV_TO_AGINCOURT, SLAV_TO_CATALAN]) {
    const name = pathOpening(moves(line))?.name ?? '';
    assert.match(name, /Slav/i, `${line} -> ${name}`);
  }
});

test('a Queen\'s Gambit Declined stays one', () => {
  const name = pathOpening(moves('d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7'))?.name ?? '';
  assert.match(name, /Queen's Gambit Declined/);
});

test('the transposition is reported, not adopted', () => {
  const notes = transpositionNotes(moves(SLAV_TO_ORTHODOX)).filter(Boolean);
  assert.ok(notes.length >= 1);
  assert.ok(notes.every((n) => !/Slav/i.test(String(n))));
});

test('generic first moves defer to the specific opening (Réti into a Queen\'s Gambit)', () => {
  const name = pathOpening(moves('Nf3 d5 d4 Nf6 c4 e6 Nc3 Bb4 Bg5'))?.name ?? '';
  assert.match(name, /Queen's Gambit Declined|Ragozin/);
});

test('a King\'s Knight Opening becomes the Italian or the Ruy Lopez as the line says', () => {
  assert.match(pathOpening(moves('e4 e5 Nf3 Nc6 Bc4 Bc5'))?.name ?? '', /Italian/);
  assert.match(pathOpening(moves('e4 e5 Nf3 Nc6 Bb5 a6'))?.name ?? '', /Ruy Lopez/);
});

test('each move enters a name at most once', () => {
  const names = trackOpenings(moves(SLAV_TO_ORTHODOX)).filter(Boolean).map((o) => o!.name);
  assert.equal(new Set(names).size, names.length);
});

test('setup moves before ply 6 and prefix families progress normally', () => {
  assert.match(pathOpening(moves('d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O'))?.name ?? '', /Nimzo-Indian/);
  assert.match(pathOpening(moves('d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5'))?.name ?? '', /Grünfeld/);
  assert.match(pathOpening(moves('e4 e5 f4 exf4 Nf3 g5'))?.name ?? '', /King's Gambit Accepted/);
});

test('a defense settled by its first move keeps its name', () => {
  // Each position below also carries another family's ECO name.
  assert.match(pathOpening(moves('e4 c6 c4 d5 exd5'))?.name ?? '', /Caro-Kann/);
  assert.match(pathOpening(moves('e4 e6 Nc3 d5'))?.name ?? '', /French/);
  assert.match(pathOpening(moves('e4 e6 b3 d5'))?.name ?? '', /French/);
  assert.match(pathOpening(moves('e4 d5 exd5 Qxd5 d4 Nc6'))?.name ?? '', /Scandinavian/);
  assert.match(pathOpening(moves('e4 d5 Nc3'))?.name ?? '', /Scandinavian/);
  assert.match(pathOpening(moves('e4 c5 Nc3 g6 d4 Bg7'))?.name ?? '', /Sicilian/);
  assert.match(pathOpening(moves('e4 c5 d4 e6'))?.name ?? '', /Sicilian/);
  assert.match(pathOpening(moves('e4 Nf6 Nc3'))?.name ?? '', /Alekhine/);
});

test('first-move openings name only lines that began with that move', () => {
  assert.doesNotMatch(pathOpening(moves('d4 Nf6 Nc3'))?.name ?? '', /Van Geet/);
  assert.match(pathOpening(moves('Nc3 d5'))?.name ?? '', /Van Geet/);
  assert.doesNotMatch(pathOpening(moves('Nf3 d5 g3 c6 Bg2'))?.name ?? '', /Hungarian/);
  assert.match(pathOpening(moves('c4 e5'))?.name ?? '', /English/);
});

test('a defense chosen early still names a line from another first move', () => {
  assert.match(pathOpening(moves('d4 d5 e4 e6'))?.name ?? '', /French/);
  assert.match(pathOpening(moves('d4 d5 c4 e6 Nc3 c5'))?.name ?? '', /Tarrasch/);
});
