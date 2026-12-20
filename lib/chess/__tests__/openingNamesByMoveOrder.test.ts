import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewPgnImport } from '../pgnParser';
import { RepertoireDAG, STARTING_FEN } from '../dag';
import { extractRepertoireLines } from '../repertoireTree';
import { repertoireFamily } from '../repertoireExtras';

const SLAV_TO_ORTHODOX = 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 Nbd7 e3 Be7 Qc2 O-O Rd1';

test('a Slav PGN is offered as a Slav, not the Orthodox position it reaches', () => {
  const pgn = '[Event "?"]\n\n1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. Bg5 Nbd7 6. e3 Be7 7. Qc2 O-O 8. Rd1 *';
  const preview = previewPgnImport(pgn);
  assert.match(preview.primaryTitle ?? '', /Slav/);
  assert.ok(preview.detectedOpenings.every((o) => !/Queen's Gambit Declined/.test(o.name)));
});

test('a Slav repertoire belongs to the Slav family', () => {
  const dag = new RepertoireDAG();
  let fen = STARTING_FEN;
  for (const san of SLAV_TO_ORTHODOX.split(' ')) fen = dag.addMove(fen, san, 'r').node.fen;
  const lines = extractRepertoireLines(dag, 'r');
  assert.match(lines[0].openingName ?? '', /Slav/);
  assert.match(repertoireFamily(lines) ?? '', /slav/i);
});
