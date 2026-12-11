import test from 'node:test';
import assert from 'node:assert/strict';
import type { ImportedGame } from '@/types/chess';
import { indexOpponentGames, latestRatingOf, mainTimeClass, openingFromEcoUrl } from '../opponentScout';
import { shrunkScore } from '../dossier/index';

const game = (over: Partial<ImportedGame>): ImportedGame => ({
  id: over.id ?? 'g',
  platform: 'chesscom',
  pgn: '[Event "Live"]\n\n1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 1-0',
  white: 'Ann',
  black: 'Bob',
  whiteRating: 1800,
  blackRating: 1700,
  result: '1-0',
  timeControl: '180+2',
  date: '2026-11-01',
  ...over,
});

const opponent = { platform: 'chesscom' as const, username: 'Bob', cadence: 'all' as const, rating: null, lastSyncedAt: 0 };

test('games with an unknown result are left out, not counted as losses', () => {
  const sample = indexOpponentGames([game({ id: 'a' }), game({ id: 'b', result: '*' })], opponent, 'all');
  assert.equal(sample.games.length, 1);
  assert.equal(sample.invalidGames, 1);
});

test('finished 0-move agreed draws are kept in the sample', () => {
  const zeroMoveDraw = game({
    id: 'draw0',
    result: '1/2-1/2',
    pgn: '[Event "Live Chess"]\n[White "Ann"]\n[Black "Bob"]\n[Result "1/2-1/2"]\n[Termination "Game drawn by agreement"]\n\n1/2-1/2',
  });
  const sample = indexOpponentGames([game({ id: 'a' }), zeroMoveDraw], opponent, 'all');
  assert.equal(sample.games.length, 2);
  assert.equal(sample.invalidGames, 0);
  const kept = sample.games.find((g) => g.id === 'draw0');
  assert.ok(kept);
  assert.equal(kept.result, 'draw');
  assert.equal(kept.moves.length, 0);
});

test('the opening name is the deepest named position, not the first', () => {
  const sample = indexOpponentGames([game({})], opponent, 'all');
  assert.match(sample.games[0].opening ?? '', /Najdorf/);
});

test('Chess.com opening URLs turn into names', () => {
  assert.equal(
    openingFromEcoUrl('https://www.chess.com/openings/Sicilian-Defense-Najdorf-Variation-6.Be3'),
    'Sicilian Defense Najdorf Variation'
  );
  assert.equal(openingFromEcoUrl('https://www.chess.com/game/live/1'), null);
});

test('latest rating: main time class, newest rated game first', () => {
  const games = [
    game({ id: '1', date: '2026-11-03', timeControl: '600', blackRating: 1500 }),
    game({ id: '2', date: '2026-11-02', blackRating: 1710, rated: false }),
    game({ id: '3', date: '2026-11-01', blackRating: 1690 }),
    game({ id: '4', date: '2026-10-30', blackRating: 1680 }),
  ];
  assert.equal(mainTimeClass(games, 'bob'), 'blitz');
  assert.equal(latestRatingOf(games, 'Bob', 'blitz'), 1690);
  assert.equal(latestRatingOf(games, 'Bob', 'rapid'), 1500);
});

test('small samples are pulled toward the prior when ranking', () => {
  const two = { games: 2, wins: 0, draws: 0 };
  const twelve = { games: 12, wins: 2, draws: 1 };
  assert.ok(shrunkScore(two, 50) > shrunkScore(twelve, 50));
  assert.equal(Math.round(shrunkScore({ games: 0, wins: 0, draws: 0 }, 55)), 55);
});
