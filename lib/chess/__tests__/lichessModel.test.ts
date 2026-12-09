import test from 'node:test';
import assert from 'node:assert/strict';
import {
  divideGame,
  gameAccuracy,
  judgeMove,
  mixedness,
  moveAccuracy,
  phaseOfPly,
  whiteWinPercentOf,
  winPercentFromCp,
} from '../lichessModel';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const round1 = (x: number) => Math.round(x * 10) / 10;

test('win percent follows the Lichess curve and caps mates at ±1000 cp', () => {
  assert.equal(winPercentFromCp(0), 50);
  assert.equal(round1(winPercentFromCp(100)), 59.1);
  assert.equal(whiteWinPercentOf({ cp: null, mate: 4 }), winPercentFromCp(1000));
  assert.equal(whiteWinPercentOf({ cp: 5000, mate: null }), winPercentFromCp(1000));
  assert.equal(whiteWinPercentOf({ cp: null, mate: -1 }), winPercentFromCp(-1000));
});

test('judgements use 0.1 / 0.2 / 0.3 winning-chance drops for the mover', () => {
  assert.equal(judgeMove({ cp: 30, mate: null }, { cp: 120, mate: null }, 'b'), 'inaccuracy');
  assert.equal(judgeMove({ cp: 30, mate: null }, { cp: 185, mate: null }, 'b'), 'mistake');
  assert.equal(judgeMove({ cp: 30, mate: null }, { cp: 300, mate: null }, 'b'), 'blunder');
  // The same swing is good for White, so White's move is not an error.
  assert.equal(judgeMove({ cp: 30, mate: null }, { cp: 300, mate: null }, 'w'), null);
  assert.equal(judgeMove({ cp: 30, mate: null }, { cp: 40, mate: null }, 'b'), null);
});

test('mate judgements follow Lichess: allowing or losing a forced mate', () => {
  // White allows a mate from an equal position: blunder; from an already lost one: lighter.
  assert.equal(judgeMove({ cp: 0, mate: null }, { cp: null, mate: -3 }, 'w'), 'blunder');
  assert.equal(judgeMove({ cp: -800, mate: null }, { cp: null, mate: -3 }, 'w'), 'mistake');
  assert.equal(judgeMove({ cp: -1200, mate: null }, { cp: null, mate: -3 }, 'w'), 'inaccuracy');
  // White had a mate and let it go.
  assert.equal(judgeMove({ cp: null, mate: 2 }, { cp: 500, mate: null }, 'w'), 'blunder');
  assert.equal(judgeMove({ cp: null, mate: 2 }, { cp: 1200, mate: null }, 'w'), 'inaccuracy');
  // A slower mate is not judged.
  assert.equal(judgeMove({ cp: null, mate: 2 }, { cp: null, mate: 5 }, 'w'), null);
  // Black, already being mated, keeps being mated: no judgement.
  assert.equal(judgeMove({ cp: null, mate: 3 }, { cp: null, mate: 2 }, 'b'), null);
});

test('move and game accuracy match the Lichess formulas', () => {
  assert.equal(moveAccuracy(50, 50), 100);
  assert.equal(moveAccuracy(50, 60), 100);
  assert.equal(round1(moveAccuracy(60, 50)), 64.6);
  const flat = gameAccuracy([15, 15, 15, 15, 15, 15]);
  assert.equal(round1(flat.w!), 100);
  assert.equal(round1(flat.b!), 100);
  // Black blunders once: Black's accuracy drops, White's stays perfect.
  const blunder = gameAccuracy([15, 20, 20, 20, 400, 400, 400]);
  assert.equal(round1(blunder.w!), 100);
  assert.ok(blunder.b! < 80, `black accuracy ${blunder.b}`);
  // Unknown evaluations drop the moves around them.
  assert.deepEqual(gameAccuracy([15, null]), { w: null, b: null });
});

test('the divider finds middlegame and endgame like Lichess', () => {
  assert.equal(mixedness(START), 0);
  assert.deepEqual(divideGame([START]), { middle: null, end: null });
  // Back rank emptied by development: middlegame.
  const developed = 'r2q1rk1/pppbbppp/2np1n2/4p3/4P3/2NP1N2/PPPBQPPP/R4RK1 w - - 0 1';
  const d = divideGame([START, developed]);
  assert.equal(d.middle, 1);
  assert.equal(d.end, null);
  // Six majors and minors or fewer: endgame (and a middlegame that never came first is dropped).
  const ending = 'r3k2r/ppp2ppp/2n5/8/8/2N5/PPP2PPP/R3K2R w - - 0 1';
  assert.deepEqual(divideGame([START, ending]), { middle: null, end: 1 });
  const full = divideGame([START, developed, ending]);
  assert.deepEqual(full, { middle: 1, end: 2 });
  assert.equal(phaseOfPly(full, 0), 'opening');
  assert.equal(phaseOfPly(full, 1), 'middlegame');
  assert.equal(phaseOfPly(full, 2), 'endgame');
});
