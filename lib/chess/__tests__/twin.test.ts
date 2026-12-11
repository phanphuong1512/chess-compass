import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  buildTwinProfile,
  meanLossForRating,
  measuredLosses,
  measuredStyle,
  phaseOf,
  pickBookMove,
  pickEngineMove,
  ratingProfile,
  sampleLoss,
  seededRng,
} from '../twin';
import type { OpponentGameSummary } from '../opponentScout';

function game(sans: string[], side: 'w' | 'b', evals: Array<number | null> | null, rating = 1600): OpponentGameSummary {
  const c = new Chess();
  const moves = sans.map((san) => {
    const beforeFen = c.fen();
    const m = c.move(san);
    return { beforeFen, beforeFen4: beforeFen, afterFen: c.fen(), afterFen4: c.fen(), san: m.san, uci: m.from + m.to };
  });
  return {
    id: Math.random().toString(36),
    platform: 'lichess',
    side,
    result: 'win',
    rating,
    otherPlayer: 'x',
    playedAt: '',
    timeControl: '',
    opening: null,
    url: null,
    moves,
    evals: evals ? evals.map((cp) => (cp === null ? null : { cp, mate: null })) : null,
  };
}

test('phases from ply and material', () => {
  assert.equal(phaseOf(new Chess().fen(), 4), 'opening');
  assert.equal(phaseOf(new Chess().fen(), 30), 'middlegame');
  assert.equal(phaseOf('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', 30), 'endgame');
});

test('measured losses count only the player\'s moves, from their side', () => {
  // White plays e4 (eval 30 after), black e5 (25), white Qh5?! (-40): white lost 65 there.
  const g = game(['e4', 'e5', 'Qh5'], 'w', [30, 25, -40]);
  const l = measuredLosses([g]);
  assert.deepEqual(l.opening, [0, 65]);
  const b = game(['e4', 'e5', 'Qh5'], 'b', [30, 25, -40]);
  assert.deepEqual(measuredLosses([b]).opening, [0]);
});

test('style compares the player with their opponents', () => {
  const sans = ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bf5', 'Bc4', 'e6', 'Bd2', 'c6', 'Qe2', 'Bb4', 'O-O-O', 'Nbd7', 'a3', 'Bxc3', 'Bxc3', 'Qc7'];
  const s = measuredStyle([game(sans, 'w', null)]);
  assert.ok(s.captureRate > 0);
  assert.ok(s.aggression >= 0.5 && s.aggression <= 2);
});

test('profile falls back to the rating model without evaluations', () => {
  const p = buildTwinProfile({ games: [game(['e4'], 'w', null, 1500), game(['d4'], 'w', null, 1700)], opponent: { platform: 'lichess', username: 'bob', cadence: 'all' } });
  assert.equal(p.errorSource, 'rating');
  assert.equal(p.rating, 1600);
  assert.equal(p.games, 2);
});

test('rating model: stronger players lose less, openings less than middlegames', () => {
  assert.ok(meanLossForRating(2200, 'middlegame') < meanLossForRating(1200, 'middlegame'));
  assert.ok(meanLossForRating(1500, 'opening') < meanLossForRating(1500, 'middlegame'));
  const rng = seededRng(1);
  const p = ratingProfile('bot', 1500);
  const avg = Array.from({ length: 4000 }, () => sampleLoss(p, 'middlegame', rng)).reduce((s, x) => s + x, 0) / 4000;
  assert.ok(Math.abs(avg - meanLossForRating(1500, 'middlegame')) < 8, String(avg));
});

test('book pick follows the counts', () => {
  const rng = seededRng(7);
  const moves = [{ san: 'e4', uci: 'e2e4', count: 9 }, { san: 'd4', uci: 'd2d4', count: 1 }];
  let e4 = 0;
  for (let i = 0; i < 2000; i++) if (pickBookMove(moves, rng)!.san === 'e4') e4++;
  assert.ok(e4 > 1650 && e4 < 1950, String(e4));
  assert.equal(pickBookMove([], rng), null);
});

test('engine pick matches the target loss, aggression pulls toward captures', () => {
  const cands = [
    { uci: 'a', san: 'Nf3', score: 50 },
    { uci: 'b', san: 'Bxf7+', score: 20 },
    { uci: 'c', san: 'h3', score: -150 },
  ];
  const calm = ratingProfile('x', 1500);
  assert.equal(pickEngineMove(cands, 0, calm)!.san, 'Nf3');
  assert.equal(pickEngineMove(cands, 200, calm)!.san, 'h3');
  const wild = { ...calm, style: { captureRate: 0.3, checkRate: 0.1, aggression: 2 } };
  assert.equal(pickEngineMove(cands, 0, wild)!.san, 'Bxf7+');
});
