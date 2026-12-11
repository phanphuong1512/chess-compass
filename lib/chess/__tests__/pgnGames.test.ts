import test from 'node:test';
import assert from 'node:assert/strict';
import { gamesFromPgnText, pgnSample, playersInGames } from '../pgnGames';
import { mergeOpponentSamples, sampleAccounts, samplePgnPlayer } from '../playerAccounts';
import { indexOpponentGames } from '../opponentScout';

const PGN = `[Event "Club"]
[Site "https://www.chess.com/game/live/1"]
[Date "2025.03.04"]
[White "Ann"]
[Black "Bob"]
[Result "1-0"]
[WhiteElo "1800"]
[TimeControl "600"]

1. e4 c5 2. Nf3 d6 1-0

[Event "Club"]
[Site "Hanoi"]
[Date "2025.03.05"]
[White "Bob"]
[Black "Ann"]
[Result "1/2-1/2"]

1. d4 d5 1/2-1/2

[Event "Unfinished"]
[White "Ann"]
[Black "Cy"]
[Result "*"]

1. e4 *
`;

test('reads finished games with their tags and skips unfinished ones', () => {
  const games = gamesFromPgnText(PGN);
  assert.equal(games.length, 2);
  assert.equal(games[0].platform, 'chesscom');
  assert.equal(games[0].date, '2025-03-04');
  assert.equal(games[0].whiteRating, 1800);
  assert.equal(games[0].timeControl, '600');
  assert.equal(games[1].platform, 'lichess', 'over-the-board games get the default label');
  assert.notEqual(games[0].id, games[1].id);
});

test('players are listed by number of games', () => {
  assert.deepEqual(playersInGames(gamesFromPgnText(PGN)), [
    { name: 'Ann', games: 2 },
    { name: 'Bob', games: 2 },
  ]);
});

test('a PGN sample is marked as a file and is not refreshed as an account', () => {
  const file = pgnSample(gamesFromPgnText(PGN), 'ann');
  assert.equal(file.games.length, 2);
  assert.equal(file.opponent.source, 'pgn');
  assert.deepEqual(sampleAccounts(file), []);
  assert.equal(samplePgnPlayer(file), 'ann');

  const online = indexOpponentGames([], { platform: 'lichess', username: 'ann_online', cadence: 'all' }, 'all');
  const merged = mergeOpponentSamples([online, file]);
  assert.deepEqual(sampleAccounts(merged), [{ platform: 'lichess', username: 'ann_online' }]);
  assert.equal(samplePgnPlayer(merged), 'ann');
});

test('fetchAndIndexSources pools online accounts with a PGN player', async () => {
  const { fetchAndIndexSources } = await import('../playerAccounts');
  const file = pgnSample(gamesFromPgnText(PGN), 'Ann');
  const onlyFile = await fetchAndIndexSources([], [file], 'all');
  assert.equal(onlyFile.sample, file);
  const fake = (async (platform: 'chesscom' | 'lichess', username: string) =>
    indexOpponentGames([], { platform, username, cadence: 'all' }, 'all')) as never;
  const both = await fetchAndIndexSources([{ platform: 'chesscom', username: 'ann' }], [file], 'all', {}, fake);
  assert.equal(both.sample.games.length, 2);
  assert.equal(samplePgnPlayer(both.sample), 'Ann');
  await assert.rejects(fetchAndIndexSources([], [], 'all'));
});
