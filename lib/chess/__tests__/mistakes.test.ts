import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { collectMistakes, findPlayerMistakes } from '../mistakes';
import { normalizeFen4, type OpponentGameSummary, type PlyEval } from '../opponentScout';

function gameFrom(sans: string[], side: 'w' | 'b', evals: Array<PlyEval | null> | null, id = 'g1'): OpponentGameSummary {
  const c = new Chess();
  const moves = sans.map((san) => {
    const before = c.fen();
    const m = c.move(san);
    return {
      beforeFen: before,
      beforeFen4: normalizeFen4(before),
      afterFen: c.fen(),
      afterFen4: normalizeFen4(c.fen()),
      san: m.san,
      uci: `${m.from}${m.to}${m.promotion ?? ''}`,
    };
  });
  return {
    id,
    platform: 'lichess',
    side,
    result: 'loss',
    rating: 1500,
    otherPlayer: 'rival',
    playedAt: '2026-12-01',
    timeControl: 'blitz',
    opening: null,
    url: null,
    moves,
    evals,
  };
}

// 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6?? 4.Qxf7#
const SANS = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'];
const EVALS: Array<PlyEval | null> = [
  { cp: 30, mate: null },
  { cp: 25, mate: null },
  { cp: 0, mate: null },
  { cp: 10, mate: null },
  { cp: 20, mate: null },
  { cp: null, mate: 1, best: 'd8e7' },
  { cp: null, mate: 0 },
];

test('only the account’s own moves are judged', () => {
  const asBlack = findPlayerMistakes(gameFrom(SANS, 'b', EVALS));
  assert.equal(asBlack.length, 1);
  const m = asBlack[0];
  assert.equal(m.playedSan, 'Nf6');
  assert.equal(m.severity, 'blunder');
  assert.equal(m.side, 'b');
  assert.equal(m.bestUci, 'd8e7');
  assert.equal(m.moveNumber, 3);
  assert.equal(m.fenBefore.split(' ')[1], 'b');
  // The same game read as White's account has no Black blunder in it.
  assert.ok(findPlayerMistakes(gameFrom(SANS, 'w', EVALS)).every((x) => x.side === 'w' && x.playedSan !== 'Nf6'));
});

test('games without evaluations yield nothing until an engine pass supplies them', () => {
  const g = gameFrom(SANS, 'b', null);
  assert.deepEqual(findPlayerMistakes(g), []);
  const { mistakes, summary } = collectMistakes([g]);
  assert.equal(mistakes.length, 0);
  assert.equal(summary.gamesWithoutEvals, 1);
  const withScan = collectMistakes([g], { evalOverrides: new Map([['g1', EVALS.map((e) => (e ? { cp: e.cp, mate: e.mate } : null))]]) });
  assert.equal(withScan.mistakes.length, 1);
  assert.equal(withScan.mistakes[0].bestUci, null, 'best move is found on demand when the scan has none');
  assert.equal(withScan.summary.bySeverity.blunder, 1);
});

test('inaccuracies are left out unless asked for', () => {
  const evals: Array<PlyEval | null> = [{ cp: 30, mate: null }, { cp: 120, mate: null }];
  const g = gameFrom(['e4', 'f6'], 'b', evals);
  assert.equal(findPlayerMistakes(g).length, 0);
  assert.equal(findPlayerMistakes(g, { minSeverity: 'inaccuracy' })[0]?.severity, 'inaccuracy');
});
