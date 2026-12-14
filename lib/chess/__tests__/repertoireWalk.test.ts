import test from 'node:test';
import assert from 'node:assert/strict';
import { RepertoireDAG, STARTING_FEN } from '../dag';
import { walkGameInRepertoires } from '../repertoireWalk';

function rep(dag: RepertoireDAG, id: string, line: string) {
  let fen = STARTING_FEN;
  for (const san of line.split(' ')) fen = dag.addMove(fen, san, id).node.fen;
}

test('the game is matched to the repertoire it follows longest', () => {
  const dag = new RepertoireDAG();
  rep(dag, 'italian', 'e4 e5 Nf3 Nc6 Bc4 Bc5');
  rep(dag, 'english', 'c4 e5 Nc3 Nf6');
  const w = walkGameInRepertoires('c4 e5 Nc3 Nf6 g3 d5'.split(' '), 'white', dag, ['italian', 'english']);
  assert.equal(w.repertoireId, 'english');
  assert.equal(w.inBookPlies, 4);
  assert.equal(w.left, 'end', 'the repertoire ended; nobody left it');
});

test('who left the repertoire', () => {
  const dag = new RepertoireDAG();
  rep(dag, 'r', 'e4 e5 Nf3 Nc6 Bc4');
  const you = walkGameInRepertoires('e4 e5 Nf3 Nc6 Bb5'.split(' '), 'white', dag, ['r']);
  assert.deepEqual([you.left, you.ply, you.playedSan, you.preparedSan], ['you', 4, 'Bb5', 'Bc4']);
  const opp = walkGameInRepertoires('e4 e5 Nf3 d6'.split(' '), 'white', dag, ['r']);
  assert.deepEqual([opp.left, opp.ply, opp.playedSan], ['opp', 3, 'd6']);
});

test('a single shared first move or shared 1. e4 e5 does not match an unrelated White opening like Vienna', () => {
  const dag = new RepertoireDAG();
  rep(dag, 'vienna', 'e4 e5 Nc3 Nf6');
  const scandi = walkGameInRepertoires('e4 d5 exd5'.split(' '), 'white', dag, ['vienna']);
  assert.equal(scandi.repertoireId, null);
  assert.equal(scandi.inBookPlies, 0);

  // 1. e4 e5 is still King's Pawn Game; Vienna only begins at 2. Nc3
  const italian = walkGameInRepertoires('e4 e5 Nf3 Nc6'.split(' '), 'white', dag, ['vienna']);
  assert.equal(italian.repertoireId, null);
  assert.equal(italian.inBookPlies, 0);

  // Once 2. Nc3 is played, it matches Vienna even if Black deviates on move 2
  const viennaOpp = walkGameInRepertoires('e4 e5 Nc3 Bc5'.split(' '), 'white', dag, ['vienna']);
  assert.equal(viennaOpp.repertoireId, 'vienna');
  assert.equal(viennaOpp.inBookPlies, 3);
  assert.equal(viennaOpp.left, 'opp');
  assert.equal(viennaOpp.playedSan, 'Bc5');
});

test('no repertoire move at all', () => {
  const dag = new RepertoireDAG();
  rep(dag, 'r', 'e4 e5');
  const w = walkGameInRepertoires('d4 d5'.split(' '), 'white', dag, ['r']);
  assert.equal(w.repertoireId, null);
  assert.equal(w.inBookPlies, 0);
});
