import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { buildDossier } from '../index';
import { normalizeFen4, type OpponentGameSummary } from '@/lib/chess/opponentScout';
import {
  ago,
  archetypeOf,
  factsFor,
  familyTable,
  gambitsAndTraps,
  movesFrom,
  playerCard,
  psychologyRadar,
  rivalTable,
  nemesisAndPrey,
  endgameTable,
  timeControlLabel,
  endgameLabel,
  timeReport,
} from '../report';

let seq = 0;
function game(sans: string[], over: Partial<OpponentGameSummary> = {}): OpponentGameSummary {
  const c = new Chess();
  const moves = sans.map((san) => {
    const before = c.fen();
    const m = c.move(san);
    return { beforeFen: before, beforeFen4: normalizeFen4(before), afterFen: c.fen(), afterFen4: normalizeFen4(c.fen()), san: m.san, uci: `${m.from}${m.to}${m.promotion ?? ''}` };
  });
  seq++;
  return {
    id: `g${seq}`,
    platform: 'lichess',
    side: 'w',
    result: 'win',
    rating: 1500,
    otherPlayer: 'rival',
    playedAt: `2026-11-${String((seq % 28) + 1).padStart(2, '0')}`,
    timeControl: 'blitz',
    opening: 'Vienna Game: Vienna Gambit',
    url: null,
    moves,
    ...over,
  };
}

const VIENNA = ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5'];
const SICILIAN = ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4'];

test('family table groups by family, ranks by games and compares with the colour average', () => {
  const games = [
    game(VIENNA), game(VIENNA), game(VIENNA, { result: 'loss' }),
    game(SICILIAN, { opening: 'Sicilian Defense: Open', result: 'loss' }),
    game(SICILIAN, { opening: 'Sicilian Defense: Open', result: 'loss' }),
  ];
  const rows = familyTable(factsFor(games), 'w');
  assert.equal(rows[0].name, 'Vienna Game');
  assert.equal(rows[0].games, 3);
  assert.ok(rows[0].delta > 0 && rows[1].delta < 0);
  assert.deepEqual(rows[0].line.slice(0, 3), ['e4', 'e5', 'Nc3']);
  assert.ok(rows[0].variations[0].name.startsWith('Vienna Game'));
});

test('rivals: every opponent met twice or more, most games first', () => {
  const games = [game(VIENNA, { otherPlayer: 'Ann' }), game(VIENNA, { otherPlayer: 'ann', result: 'loss' }), game(VIENNA, { otherPlayer: 'Bob' })];
  const rows = rivalTable(factsFor(games));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].games, 2);
  assert.equal(rows[0].score, 50);
});

test('gambits are split into the ones played and the ones faced', () => {
  const asWhite = game(VIENNA);
  const asBlack = game(VIENNA, { side: 'b', result: 'loss' });
  const { theirs, faced } = gambitsAndTraps(factsFor([asWhite, asBlack]));
  assert.equal(theirs[0]?.name, 'Vienna Game');
  assert.equal(theirs[0]?.kind, 'Gambit');
  assert.equal(faced[0]?.games, 1);
  assert.equal(faced[0]?.losses, 1);
});

test('movesFrom ranks the moves played from a position for one colour', () => {
  const games = [game(VIENNA), game(VIENNA), game(SICILIAN, { opening: 'Sicilian Defense' }), game(['d4', 'd5'], { opening: "Queen's Pawn Game", result: 'loss' })];
  const start = normalizeFen4(new Chess().fen());
  const { total, moves } = movesFrom(games, 'w', start);
  assert.equal(total.games, 4);
  assert.equal(moves[0].san, 'e4');
  assert.equal(moves[0].share, 75);
  assert.equal(moves[1].losses, 1);
  assert.equal(movesFrom(games, 'b', start).total.games, 0);
});

test('time report reads clock use, fast moves and book exits', () => {
  // 20 plies, scouted side White, 180+0; White spends 5s then 1s per move.
  const sans = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'a4', 'Ba7', 'h3', 'h6', 'Nbd2', 'Re8'];
  const clocks: number[] = [];
  let w = 180;
  let b = 180;
  sans.forEach((_, i) => {
    if (i % 2 === 0) {
      w -= i < 6 ? 5 : 1;
      clocks.push(w);
    } else {
      b -= 3;
      clocks.push(b);
    }
  });
  const g = game(sans, { opening: 'Italian Game: Giuoco Pianissimo', clocks, clockInitial: 180, clockIncrement: 0 });
  const r = timeReport(factsFor([g, { ...g, id: 'copy' }]));
  assert.equal(r.clockCoverage, 100);
  assert.ok(r.phaseShare && r.phaseShare.opening === 100);
  assert.equal(r.under30, 0);
  assert.equal(r.bookExit.w[0]?.games, 2);
});

test('player card, archetype and psychology stay within 0–100 and say when data is missing', () => {
  const games = Array.from({ length: 12 }, (_, i) => game(VIENNA, { result: i % 3 === 0 ? 'loss' : 'win', rating: 1500 + i }));
  const d = buildDossier(games, { username: 'x', platform: 'lichess' });
  const card = playerCard(games, d);
  assert.equal(card.last10.games, 10);
  assert.equal(card.ratings[0].cls, 'blitz');
  for (const dim of card.dims) assert.ok(dim.value === null || (dim.value >= 0 && dim.value <= 100));
  assert.equal(card.dims.find((x) => x.id === 'time')?.value, null, 'no clocks, no time score');
  for (const dim of psychologyRadar(d)) assert.ok(dim.resilience === null || (dim.resilience >= 0 && dim.resilience <= 100));
  assert.equal(archetypeOf([{ id: 'atk', label: 'ATK', value: 80, basis: '' }, { id: 'def', label: 'DEF', value: 50, basis: '' }, { id: 'time', label: 'TIME', value: null, basis: '' }, { id: 'mind', label: 'MIND', value: null, basis: '' }]).id, 'attacker');
  assert.equal(archetypeOf([{ id: 'time', label: 'TIME', value: 30, basis: '' }, { id: 'mind', label: 'MIND', value: 70, basis: '' }, { id: 'atk', label: 'ATK', value: null, basis: '' }, { id: 'def', label: 'DEF', value: null, basis: '' }]).id, 'scrambler');
});

test('player card scales cleanly with Elo strength while keeping missing clock data null', () => {
  const strongGames = Array.from({ length: 16 }, (_, i) =>
    game(VIENNA, { result: i % 3 === 0 ? 'loss' : 'win', rating: 1764 + i, playedAt: `2026-11-${String(10 + i).padStart(2, '0')}` })
  );
  const weakGames = Array.from({ length: 16 }, (_, i) =>
    game(VIENNA, { result: i % 3 === 0 ? 'loss' : 'win', rating: 900 + i, playedAt: `2026-11-${String(10 + i).padStart(2, '0')}` })
  );
  const strongCard = playerCard(strongGames, buildDossier(strongGames, { username: 'strong', platform: 'chesscom' }));
  const weakCard = playerCard(weakGames, buildDossier(weakGames, { username: 'weak', platform: 'chesscom' }));

  assert.ok(strongCard.overall !== null && weakCard.overall !== null);
  assert.ok(strongCard.overall > weakCard.overall + 10, `expected 1764-rated card (${strongCard.overall}) well above 900-rated card (${weakCard.overall})`);
  assert.ok(strongCard.overall >= 65 && strongCard.overall <= 82);
  assert.equal(strongCard.dims.find((x) => x.id === 'time')?.value, null);
});

test('ago formats compact relative dates', () => {
  const now = Date.parse('2026-12-09T12:00:00Z');
  assert.equal(ago('2026-12-06T12:00:00Z', now), '3d');
  assert.equal(ago('2026-10-01', now), '2mo');
  assert.equal(ago(null, now), '–');
});

test('rival rows carry form, streak and the main time control', () => {
  const games = [
    game(VIENNA, { otherPlayer: 'Nem', result: 'loss', playedAt: '2026-11-20', clockInitial: 300, clockIncrement: 0 }),
    game(VIENNA, { otherPlayer: 'Nem', result: 'loss', playedAt: '2026-11-19', clockInitial: 300, clockIncrement: 0 }),
    game(VIENNA, { otherPlayer: 'Nem', result: 'draw', playedAt: '2026-11-18', clockInitial: 300, clockIncrement: 0 }),
    game(VIENNA, { otherPlayer: 'Prey', result: 'win', playedAt: '2026-11-17' }),
    game(VIENNA, { otherPlayer: 'Prey', result: 'win', playedAt: '2026-11-16' }),
    game(VIENNA, { otherPlayer: 'Prey', result: 'win', playedAt: '2026-11-15' }),
  ];
  const rows = rivalTable(factsFor(games));
  const nem = rows.find((r) => r.name === 'Nem')!;
  assert.deepEqual(nem.form, ['0', '0', '½']);
  assert.deepEqual(nem.streak, { result: 'loss', count: 2 });
  assert.equal(nem.mostly, 'Blitz 5+0');
  const picks = nemesisAndPrey(rows);
  assert.equal(picks.nemesis?.name, 'Nem');
  assert.equal(picks.prey?.name, 'Prey');
});

test('endgames are grouped by exact material from the scouted side', () => {
  // Trade queens, knights and a pair of bishops quickly so an endgame starts.
  const sans = ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nxd4', 'Qxd4', 'Qf6', 'Qxf6', 'Nxf6', 'Bd3', 'Bc5', 'Nc3', 'd6', 'Be3', 'Bxe3', 'fxe3', 'Be6', 'Nd5', 'Nxd5', 'exd5', 'Bxd5', 'O-O'];
  const g = game(sans, { opening: 'Scotch Game' });
  const { rows, reached } = endgameTable(factsFor([g]));
  assert.equal(reached, 1);
  assert.equal(rows[0].label, 'Rook + equal minors');
  assert.equal(rows[0].mine, 'rrb');
  assert.equal(rows[0].games, 1);
});

test('endgame classes', () => {
  assert.equal(endgameLabel('r', 'r', '', 'w'), 'Rook endings');
  assert.equal(endgameLabel('rb', 'rn', '', 'w'), 'R+Bishop vs R+Knight');
  assert.equal(endgameLabel('rbn', 'rbb', '', 'w'), 'Rook + equal minors');
  assert.equal(endgameLabel('r', 'b', '', 'w'), 'Exchange up');
  assert.equal(endgameLabel('r', 'rn', '', 'w'), 'A piece or more down');
  assert.equal(endgameLabel('', '', '', 'w'), 'Pawn endings');
  // f1 is a light square; d8 is dark, g8 is light.
  assert.equal(endgameLabel('b', 'b', '3bk3/8/8/8/8/8/8/4KB2 w - - 0 1', 'w'), 'Opposite-colour bishops');
  assert.equal(endgameLabel('b', 'b', '4k1b1/8/8/8/8/8/8/4KB2 w - - 0 1', 'w'), 'Same-colour bishops');
});

test('time control labels', () => {
  assert.equal(timeControlLabel(game(VIENNA, { timeControl: '300' })), 'Blitz 5+0');
  assert.equal(timeControlLabel(game(VIENNA, { timeControl: '1/86400' })), 'Daily');
  assert.equal(timeControlLabel(game(VIENNA, { timeControl: 'rapid' })), 'Rapid');
});

test('psychologyRadar distinguishes normal resignation around move 30 from early resignation', () => {
  const validLong: string[] = [];
  for (let i = 0; i < 15; i++) validLong.push('Nf3', 'Nf6', 'Ng1', 'Ng8');

  const normalResignGames = Array.from({ length: 6 }, () =>
    game(validLong, { result: 'loss', termination: 'resign' })
  );
  const normalRadar = psychologyRadar(buildDossier(normalResignGames, { username: 'x', platform: 'lichess' }));
  const normalResignDim = normalRadar.find((r) => r.id === 'resigns');
  assert.equal(normalResignDim?.verdict, 'Normal');
  assert.equal(normalResignDim?.tone, 'neutral');

  const earlyResignGames = Array.from({ length: 6 }, () =>
    game(VIENNA, { result: 'loss', termination: 'resign' })
  );
  const earlyRadar = psychologyRadar(buildDossier(earlyResignGames, { username: 'x', platform: 'lichess' }));
  const earlyResignDim = earlyRadar.find((r) => r.id === 'resigns');
  assert.equal(earlyResignDim?.verdict, 'Gives up early');
  assert.equal(earlyResignDim?.tone, 'bad');
});
