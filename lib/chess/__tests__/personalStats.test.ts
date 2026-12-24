import test from 'node:test';
import assert from 'node:assert/strict';
import type { ImportedGame } from '@/types/chess';
import { accuracyStats, filterGames, openingNameOf, ratingSeries, timeClassCounts, userColorOf } from '../personalStats';

const g = (over: Partial<ImportedGame>): ImportedGame => ({
  id: over.id ?? 'x',
  platform: 'chesscom',
  pgn: '[Event "Live Chess"]\n[ECOUrl "https://www.chess.com/openings/Sicilian-Defense"]\n\n1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 1-0',
  white: 'me',
  black: 'other',
  whiteRating: 1500,
  blackRating: 1500,
  result: '1-0',
  timeControl: '180+2',
  date: '2026-11-01',
  ...over,
});
const accounts = [{ platform: 'chesscom' as const, username: 'Me' }];
const all = { account: 'all', platform: 'all' as const, color: 'both' as const, timeClass: 'all' as const, period: 'all' as const };

test('only games of the accounts count, with the right colour and score', () => {
  assert.equal(userColorOf(g({ white: 'x', black: 'ME' }), accounts), 'black');
  assert.equal(userColorOf(g({ white: 'x', black: 'y' }), accounts), null);
  const out = filterGames([g({ id: '1' }), g({ id: '1' }), g({ id: '2', white: 'x', black: 'y' }), g({ id: '3', result: '*' })], accounts, all, 0);
  assert.equal(out.length, 1, 'duplicates, other people’s games and unknown results are dropped');
  assert.equal(out[0].score, 1);
});

test('filters by colour, time class and period', () => {
  const now = Date.parse('2026-12-01T00:00:00Z');
  const games = [
    g({ id: 'a', timeControl: '60' }),
    g({ id: 'b', white: 'x', black: 'me', result: '0-1' }),
    g({ id: 'c', date: '2026-01-01' }),
  ];
  assert.deepEqual(filterGames(games, accounts, { ...all, timeClass: 'bullet' }, now).map((x) => x.game.id), ['a']);
  assert.deepEqual(filterGames(games, accounts, { ...all, color: 'black' }, now).map((x) => x.game.id), ['b']);
  assert.deepEqual(filterGames(games, accounts, { ...all, period: 90 }, now).map((x) => x.game.id), ['a', 'b']);
});

test('opening name is the deepest named position, not the event name', () => {
  assert.match(openingNameOf(g({})).name, /Najdorf/);
});

test('rating series is per time class, rated games, oldest first', () => {
  const games = [
    { game: g({ date: '2026-11-03', whiteRating: 1530 }), color: 'white' as const },
    { game: g({ date: '2026-11-01', whiteRating: 1500 }), color: 'white' as const },
    { game: g({ date: '2026-11-02', whiteRating: 1490, rated: false }), color: 'white' as const },
    { game: g({ date: '2026-11-02', whiteRating: 2000, timeControl: '900+10' }), color: 'white' as const },
  ];
  assert.deepEqual(ratingSeries(games, 'blitz').map((p) => p.rating), [1500, 1530]);
  assert.deepEqual(timeClassCounts(games.map((x) => x.game)), { bullet: 0, blitz: 3, rapid: 1, classical: 0, daily: 0 });
});

test('accuracy uses the platform figure, else the Lichess formula; blunders from Lichess judgements', () => {
  const analysed = g({
    platform: 'lichess',
    rawAnalysis: [
      { eval: 20 },
      { eval: 25 },
      { eval: -300, judgment: { name: 'Blunder', comment: '' } },
      { eval: -310 },
    ],
  });
  const s = accuracyStats([
    { game: g({ accuracies: { white: 80, black: 70 } }), color: 'white' },
    { game: analysed, color: 'white' },
  ]);
  assert.equal(s.accuracyGames, 2);
  assert.equal(s.judgedGames, 1);
  assert.equal(s.blundersPerGame, 1);
  assert.ok(s.avgAccuracy! < 80);
});

test('the side chosen at PGN import is used when no account name matches', () => {
  const imported = g({ id: 'pgn-1', white: 'x', black: 'y', userSide: 'black' });
  assert.equal(userColorOf(imported, accounts), 'black');
  assert.equal(userColorOf(g({ userSide: 'black' }), accounts), 'white', 'an account name wins');
  assert.equal(filterGames([imported], accounts, all, 0).length, 1);
  assert.equal(filterGames([imported], accounts, { ...all, account: 'chesscom-Me' }, 0).length, 0, 'not one account’s game');
});
