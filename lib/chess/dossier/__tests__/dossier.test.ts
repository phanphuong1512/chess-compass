import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import type { OpponentGameSummary, PlyEval } from '../../opponentScout';
import { classifyPawnStructure, classifyGameStructure } from '../pawnStructure';
import { normalizeTermination, parseClockComments, parsePgnExtras } from '../pgnExtras';
import { buildGameFacts, classifyEndgame, whiteWinPercent } from '../facts';
import { readDossier } from '../insights';
import { buildDossier } from '../index';
import { matchTrap } from '../traps';
import { evalsFromPositions, planEngineScan } from '../engineScan';

const noState = { checkmate: false, stalemate: false, insufficient: false, repetition: false };

interface MakeGame {
  id: string;
  sans: string[];
  side: 'w' | 'b';
  result: 'win' | 'draw' | 'loss';
  startedAt?: number;
  termination?: OpponentGameSummary['termination'];
  evals?: Array<PlyEval | null>;
  clocks?: number[];
  clockInitial?: number;
  other?: string;
  rating?: number;
  otherRating?: number;
}

function makeGame(g: MakeGame): OpponentGameSummary {
  const chess = new Chess();
  const moves = g.sans.map((san) => {
    const before = chess.fen();
    const mv = chess.move(san);
    const after = chess.fen();
    return {
      beforeFen: before,
      beforeFen4: before.split(' ').slice(0, 4).join(' '),
      afterFen: after,
      afterFen4: after.split(' ').slice(0, 4).join(' '),
      san: mv.san,
      uci: `${mv.from}${mv.to}${mv.promotion ?? ''}`,
    };
  });
  return {
    id: g.id,
    platform: 'lichess',
    side: g.side,
    result: g.result,
    rating: g.rating ?? 1800,
    otherRating: g.otherRating ?? 1800,
    otherPlayer: g.other ?? `rival-${g.id}`,
    playedAt: new Date(g.startedAt ?? Date.UTC(2026, 0, 1)).toISOString().slice(0, 10),
    timeControl: 'blitz',
    opening: null,
    url: null,
    moves,
    termination: g.termination ?? (g.result === 'draw' ? 'agreement' : 'resign'),
    startedAt: g.startedAt ?? null,
    evals: g.evals ?? null,
    clocks: g.clocks ?? null,
    clockInitial: g.clockInitial ?? null,
    clockIncrement: 0,
    accuracy: null,
  };
}

const QGD_EXCHANGE = ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5', 'Bg5', 'Be7', 'e3', 'c6', 'Bd3', 'Nbd7', 'Qc2', 'O-O', 'Nf3', 'Re8', 'O-O', 'Nf8', 'Rab1', 'Ng6', 'b4', 'a6'];
const NAJDORF = ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be2', 'e5', 'Nb3', 'Be7', 'O-O', 'O-O', 'Be3', 'Be6', 'Qd2', 'Nbd7', 'a4', 'Rc8', 'a5', 'Qc7'];
const FRIED_LIVER = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7', 'Kxf7', 'Qf3+', 'Ke6'];
const ITALIAN = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7', 'h3', 'h6', 'Nbd2', 'Re8', 'Nf1', 'Be6', 'Ng3', 'Qd7'];

// ── pawn structures ──

test('Carlsbad is owned by the side with the minority attack', () => {
  const chess = new Chess();
  for (const san of QGD_EXCHANGE.slice(0, 12)) chess.move(san);
  assert.deepEqual(classifyPawnStructure(chess.fen()), { id: 'carlsbad', owner: 'w' });
});

test('isolani is detected for either colour', () => {
  assert.deepEqual(
    classifyPawnStructure('r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2NB1N2/PP3PPP/R1BQ1RK1 w - - 0 10'),
    { id: 'iqp', owner: 'w' }
  );
  assert.deepEqual(
    classifyPawnStructure('r1bq1rk1/pp3ppp/2nb1n2/3p4/8/2N1PN2/PPQ1BPPP/R1B2RK1 w - - 0 10'),
    { id: 'iqp', owner: 'b' }
  );
});

test('Maroczy bind and Najdorf structures', () => {
  assert.deepEqual(
    classifyPawnStructure('r1bqk2r/pp2ppbp/2np1np1/8/2PNP3/2N1B3/PP3PPP/R2QKB1R w KQkq - 0 8'),
    { id: 'maroczy', owner: 'w' }
  );
  const chess = new Chess();
  for (const san of NAJDORF.slice(0, 12)) chess.move(san);
  assert.deepEqual(classifyPawnStructure(chess.fen()), { id: 'sicilian-najdorf', owner: 'b' });
});

test('open centre and game structure needs a stable run', () => {
  assert.equal(classifyPawnStructure('4k3/pp3ppp/8/8/8/8/PP3PPP/4K3 w - - 0 1').id, 'open-center');
  const carlsbad = 'r2q1rk1/pp2bppp/2p2n2/3p4/3P4/2NBPN2/PP3PPP/R2Q1RK1 w - - 0 12';
  const other = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
  assert.deepEqual(classifyGameStructure([...Array(12).fill(other), carlsbad, carlsbad, carlsbad, carlsbad]), {
    id: 'carlsbad',
    owner: 'w',
  });
  assert.equal(classifyGameStructure([...Array(12).fill(other), carlsbad, carlsbad, other]).id, 'other');
});

// ── PGN extras ──

test('clock comments, time control and start time are parsed', () => {
  const pgn = '[UTCDate "2026.01.02"]\n[UTCTime "10:20:30"]\n[TimeControl "180+2"]\n\n1. e4 { [%clk 0:03:00] } e5 { [%clk 0:02:59.5] } *';
  assert.deepEqual(parseClockComments(pgn), [180, 179.5]);
  const extras = parsePgnExtras(pgn, 2);
  assert.equal(extras.clockInitial, 180);
  assert.equal(extras.clockIncrement, 2);
  assert.equal(extras.startedAt, Date.UTC(2026, 0, 2, 10, 20, 30));
  assert.equal(parsePgnExtras(pgn, 3).clocks, null);
});

test('termination codes from both platforms are normalised', () => {
  assert.equal(normalizeTermination('resigned', '', noState), 'resign');
  assert.equal(normalizeTermination('outoftime', '', noState), 'timeout');
  assert.equal(normalizeTermination('timeout', '[Site "https://lichess.org/abc"]', noState), 'abandoned');
  assert.equal(normalizeTermination('timeout', '[Site "Chess.com"]', noState), 'timeout');
  assert.equal(normalizeTermination(undefined, '[Termination "X won on time"]', noState), 'timeout');
  assert.equal(normalizeTermination('resign', '', { ...noState, checkmate: true }), 'checkmate');
  assert.equal(normalizeTermination('agreed', '', noState), 'agreement');
});

// ── facts ──

test('win probability and endgame classification', () => {
  assert.equal(Math.round(whiteWinPercent({ cp: 0, mate: null })), 50);
  // A mate counts as -1000 cp, as on Lichess.
  assert.equal(Math.round(whiteWinPercent({ cp: null, mate: -3 }) * 10) / 10, 2.5);
  assert.equal(classifyEndgame('4k3/5ppp/8/8/8/8/5PPP/3RK3 w - - 0 1'), 'rook');
  assert.equal(classifyEndgame('4k3/5ppp/8/8/8/8/5PPP/4K3 w - - 0 1'), 'pawn');
  assert.equal(classifyEndgame('4k3/2n2ppp/8/8/8/8/5PPP/3RK3 w - - 0 1'), 'rook-minor');
});

test('eval errors are attributed to the scouted side and phase', () => {
  const sans = ITALIAN.slice(0, 8);
  // Black (scouted) blunders on ply 3 (…Nc6 is fine) — simulate a drop on ply 5 (…Bc5).
  const evals: PlyEval[] = sans.map((_, i) => ({ cp: i >= 5 ? 700 : 20, mate: null }));
  const facts = buildGameFacts(makeGame({ id: 'g1', sans, side: 'b', result: 'loss', evals }));
  assert.ok(facts.evals);
  assert.equal(facts.evals!.errors.length, 1);
  assert.equal(facts.evals!.errors[0].san, 'Bc5');
  assert.equal(facts.evals!.errors[0].phase, 'opening');
  assert.equal(facts.evals!.errors[0].severity, 'blunder');
  assert.equal(facts.family, 'Italian Game');
});

test('clock facts find time trouble', () => {
  const sans = ITALIAN.slice(0, 24);
  const clocks = sans.map((_, i) => (i % 2 === 0 ? 170 : Math.max(5, 170 - i * 8)));
  const facts = buildGameFacts(makeGame({ id: 'c', sans, side: 'b', result: 'loss', clocks, clockInitial: 180 }));
  assert.ok(facts.clock);
  assert.ok(facts.clock!.timeTroublePly !== null);
  assert.equal(facts.clock!.timeTroublePly! % 2, 1);
});

// ── traps & dossier ──

test('known trap matches a SAN prefix', () => {
  assert.equal(matchTrap(FRIED_LIVER)?.id, 'fried-liver');
  assert.equal(matchTrap(ITALIAN), null);
});

function sampleGames(): OpponentGameSummary[] {
  const games: OpponentGameSummary[] = [];
  const t0 = Date.UTC(2026, 0, 1, 12);
  let t = t0;
  const next = () => (t += 20 * 60 * 1000);
  // As Black in the Najdorf: 1 win, 5 losses (some on time).
  for (let i = 0; i < 6; i++) {
    games.push(
      makeGame({
        id: `naj${i}`,
        sans: NAJDORF,
        side: 'b',
        result: i === 0 ? 'win' : 'loss',
        termination: i === 0 ? 'resign' : i % 2 ? 'timeout' : 'resign',
        startedAt: next(),
      })
    );
  }
  // Falls for the Fried Liver twice as Black.
  for (let i = 0; i < 2; i++) {
    games.push(makeGame({ id: `fl${i}`, sans: FRIED_LIVER, side: 'b', result: 'loss', startedAt: next() }));
  }
  // As White in the QGD exchange (Carlsbad owner): wins.
  for (let i = 0; i < 5; i++) {
    games.push(
      makeGame({ id: `qgd${i}`, sans: QGD_EXCHANGE, side: 'w', result: i === 4 ? 'draw' : 'win', startedAt: next(), other: i < 3 ? 'me' : undefined })
    );
  }
  return games;
}

test('dossier finds exploitable opening, trap, flagging and target lines', () => {
  const d = buildDossier(sampleGames(), { username: 'villain', platform: 'lichess' }, { userName: 'Me' });

  assert.equal(d.overall.games, 13);
  assert.equal(d.sides.b.games, 8);
  assert.match(d.openings.exploit.b[0].name, /Sicilian/);
  // Their only White opening is their White average: not a strength to steer away from.
  assert.equal(d.openings.avoid.w.length, 0);
  assert.equal(d.openings.asWhiteFirstMoves[0].san, 'd4');

  assert.equal(d.traps.fallen[0].id, 'fried-liver');
  assert.equal(d.traps.fallen[0].count, 2);

  assert.ok((d.psychology.flagRate ?? 0) > 15);
  assert.ok(d.psychology.maxLossStreak >= 5);

  const carlsbad = d.structures.list.find((s) => s.id === 'carlsbad');
  assert.ok(carlsbad);
  assert.equal(carlsbad!.role, 'with');
  assert.equal(carlsbad!.games, 5);
  assert.ok(d.structures.strongest.some((s) => s.id === 'carlsbad'));
  assert.ok(d.structures.weakest.some((s) => s.id === 'sicilian-najdorf' && s.role === 'with'));

  assert.ok(d.targetLines.b.length >= 1);
  assert.equal(d.targetLines.b[0].moves[0].san, 'e4');

  assert.equal(d.rivals.headToHead?.games, 3);
  assert.equal(d.rivals.headToHead?.wins, 3);

  assert.ok(d.predictability.score !== null);
  const ids = d.plan.map((p) => p.id);
  assert.ok(ids.includes('opening-exploit-b'));
  assert.ok(ids.includes('traps'));
  assert.ok(ids.includes('flag'), 'losses on time: 3 of 7 losses');
  // Plan is sorted by priority.
  for (let i = 1; i < d.plan.length; i++) assert.ok(d.plan[i - 1].priority >= d.plan[i].priority);

  assert.equal(d.mistakes, null);
  assert.equal(d.gamesWithoutEvals, 13);
});

test('tilt score needs games right after losses', () => {
  const games: OpponentGameSummary[] = [];
  let t = Date.UTC(2026, 0, 1, 12);
  for (let i = 0; i < 18; i++) {
    t += 10 * 60 * 1000;
    // pattern: win, loss, loss, win, loss, loss … → after a loss they often lose again.
    const result = i % 3 === 0 ? 'win' : 'loss';
    games.push(makeGame({ id: `t${i}`, sans: ITALIAN, side: 'w', result, startedAt: t }));
  }
  const d = buildDossier(games, { username: 'x', platform: 'lichess' });
  assert.ok(d.psychology.tilt.postLoss.games >= 8);
  assert.ok(d.psychology.tilt.tiltScore !== null);
});

test('engine scan plans positions and maps them back to plies', () => {
  const games = [makeGame({ id: 'a', sans: ITALIAN.slice(0, 6), side: 'w', result: 'win', startedAt: 2 })];
  const plan = planEngineScan(games, 5, 4);
  assert.deepEqual(plan.gameIds, ['a']);
  assert.equal(plan.fens.length, 4);
  const map = new Map(plan.fens.map((f, i) => [f, { scoreCp: i * 10, mate: null }]));
  const evals = evalsFromPositions(games[0], (f) => map.get(f), 4);
  assert.equal(evals.length, 6);
  assert.deepEqual(evals[1], { cp: 10, mate: null });
  assert.equal(evals[5], null);
});

// ── accuracy model ──

test('the first own move costs no clock time and later moves add the increment back', () => {
  // Black, 3+2: first move reads 180 (no time spent), then 2 s per move with +2 back → clock stays at 180.
  const sans = ITALIAN.slice(0, 20);
  const clocks = sans.map(() => 180);
  const g = makeGame({ id: 'inc', sans, side: 'b', result: 'draw', clocks, clockInitial: 180 });
  g.clockIncrement = 2;
  const facts = buildGameFacts(g);
  assert.equal(facts.clock!.avgMoveSeconds.opening, 2);
  // 10 own moves: 9 × 2 s spent after the free first move = 18 s of 180 s.
  assert.equal(Math.round(facts.clock!.openingTimeShare! * 100), 10);
});

test('accuracy comes from evaluations with the Lichess formula when the platform gives none', () => {
  const sans = ITALIAN.slice(0, 20);
  const evals: PlyEval[] = sans.map(() => ({ cp: 20, mate: null }));
  const facts = buildGameFacts(makeGame({ id: 'acc', sans, side: 'w', result: 'draw', evals }));
  assert.equal(facts.accuracy, 100);
  const g = makeGame({ id: 'acc2', sans, side: 'w', result: 'draw', evals });
  g.accuracy = 87.5;
  assert.equal(buildGameFacts(g).accuracy, 87.5, 'platform accuracy wins');
  assert.equal(buildGameFacts(makeGame({ id: 'acc3', sans, side: 'w', result: 'draw' })).accuracy, null);
});

test('the platform judgement is used as given, including "no error"', () => {
  const sans = ['e4', 'e5', 'Nf3', 'f6'];
  const evals: PlyEval[] = [
    { cp: 20, mate: null },
    { cp: 25, mate: null },
    { cp: 20, mate: null },
    // A drop Lichess would call a mistake, but this source analysed the move and found nothing.
    { cp: 250, mate: null, judgment: null },
  ];
  assert.equal(buildGameFacts(makeGame({ id: 'j1', sans, side: 'b', result: 'loss', evals })).evals!.errors.length, 0);
  evals[3] = { cp: 250, mate: null, judgment: 'blunder' };
  assert.equal(buildGameFacts(makeGame({ id: 'j2', sans, side: 'b', result: 'loss', evals })).evals!.errors[0].severity, 'blunder');
  evals[3] = { cp: 180, mate: null };
  assert.equal(buildGameFacts(makeGame({ id: 'j3', sans, side: 'b', result: 'loss', evals })).evals!.errors[0].severity, 'mistake');
});

test('the plan never contradicts the verdicts', () => {
  const d = buildDossier(sampleGames(), { username: 'villain', platform: 'lichess' });
  const verdict = Object.fromEntries(readDossier(d).profile.map((x) => [x.id, x.verdict]));
  const ids = new Set(d.plan.map((p) => p.id));
  // Each plan item that exploits a weakness must sit on a dimension the report calls a leak.
  const needs: Record<string, [string, string]> = {
    'opening-exploit-w': ['openings', 'leak'],
    'opening-exploit-b': ['openings', 'leak'],
    flag: ['clock', 'leak'],
    'time-trouble': ['clock', 'leak'],
    'trouble-drop': ['clock', 'leak'],
    tilt: ['nerves', 'leak'],
    fatigue: ['nerves', 'leak'],
    'endgames-weak': ['endgame', 'leak'],
    'endgames-strong': ['endgame', 'strength'],
  };
  assert.ok(ids.has('opening-exploit-b') && ids.has('flag'), 'the sample exercises the check');
  for (const [id, [dim, want]] of Object.entries(needs)) {
    if (ids.has(id)) assert.equal(verdict[dim], want, `${id} needs ${dim} = ${want}`);
  }
});
