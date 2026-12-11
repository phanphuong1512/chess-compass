import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RepertoireDAG, STARTING_FEN } from '../dag';
import { extractRepertoireLines } from '../repertoireTree';
import {
  addToProgress,
  leavesRepertoireAt,
  loadCachedGames,
  loadExtrasProgress,
  masterQueryFens,
  mergeRoundRobin,
  parseTopGame,
  PUZZLE_OPENING_KEY,
  puzzleOpeningKey,
  repertoireFamily,
  saveCachedGames,
  type MasterGameRef,
} from '../repertoireExtras';

function rep(lines: string[]) {
  const dag = new RepertoireDAG();
  for (const l of lines) {
    let fen = STARTING_FEN;
    for (const san of l.split(' ')) fen = dag.addMove(fen, san, 'r').node.fen;
  }
  return extractRepertoireLines(dag, 'r');
}

function memStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

test('family comes from the shared trunk, not the repertoire name', () => {
  assert.equal(repertoireFamily(rep(['e4 c6 d4 d5 e5 Bf5', 'e4 c6 d4 d5 Nc3 dxe4'])), 'Caro-Kann Defense');
  assert.equal(repertoireFamily(rep(['e4 e5 Nc3 Nf6 f4', 'e4 e5 Nc3 Nc6 Bc4'])), 'Vienna Game');
  assert.equal(repertoireFamily([]), null);
});

test('puzzle keys follow Lichess opening keys', () => {
  assert.equal(puzzleOpeningKey("King's Indian Defense"), 'Kings_Indian_Defense');
  assert.equal(puzzleOpeningKey('Caro-Kann Defense'), 'Caro-Kann_Defense');
  assert.ok(PUZZLE_OPENING_KEY.test('Caro-Kann_Defense'));
  assert.ok(!PUZZLE_OPENING_KEY.test('x&y=1'));
});

test('master positions: trunk end first, then chapters, no repeats', () => {
  const lines = rep(['e4 c6 d4 d5 e5', 'e4 c6 d4 d5 Nc3']);
  const fens = masterQueryFens(lines, ['A', 'B', 'A']);
  assert.equal(fens.length, 3);
  assert.ok(fens[0].startsWith('rnbqkbnr/pp2pppp/2p5/3p4/3PP3'));
});

const g = (id: string): MasterGameRef => ({ id, white: 'w', black: 'b', whiteRating: null, blackRating: null, year: 2020, result: '1-0' });

test('round-robin merge represents every position and drops duplicates', () => {
  const out = mergeRoundRobin([[g('a'), g('b'), g('c')], [g('a'), g('d')], [g('e')]], 4);
  assert.deepEqual(out.map((x) => x.id), ['a', 'e', 'b', 'd']);
});

test('parses Lichess topGames entries and rejects bad ids', () => {
  const ok = parseTopGame({ id: 'YVtNDDGm', winner: null, white: { name: 'Carlsen, M.', rating: 2856 }, black: { name: 'So, W.', rating: 2815 }, year: 2021 });
  assert.equal(ok?.result, '½-½');
  assert.equal(ok?.whiteRating, 2856);
  assert.equal(parseTopGame({ id: '../x', white: { name: 'a' }, black: { name: 'b' } }), null);
});

test('leaves-repertoire ply', () => {
  const prepared = (fen: string) => (fen === 'f0' ? ['e4'] : fen === 'f1' ? ['c6'] : []);
  assert.equal(leavesRepertoireAt(['e4', 'c6', 'd4'], ['f0', 'f1', 'f2'], prepared), 2);
  assert.equal(leavesRepertoireAt(['e4'], ['f0'], prepared), null);
});

test('progress and cache round-trip', () => {
  const s = memStore();
  addToProgress(s, 'r', 'read', 'x');
  addToProgress(s, 'r', 'read', 'x');
  addToProgress(s, 'r', 'solved', 'p');
  assert.deepEqual(loadExtrasProgress(s, 'r'), { read: ['x'], solved: ['p'] });
  saveCachedGames(s, 'r', 'sig', [g('a')], 1000);
  assert.equal(loadCachedGames(s, 'r', 'sig', 2000)?.length, 1);
  assert.equal(loadCachedGames(s, 'r', 'other', 2000), null);
  assert.equal(loadCachedGames(s, 'r', 'sig', 1000 + 8 * 86_400_000), null);
});
