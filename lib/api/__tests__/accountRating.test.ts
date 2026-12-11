import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseChessComRatings, parseLichessRatings, pickMyRating } from '../accountRating';

test('parses Lichess perfs and flags provisional ones', () => {
  const r = parseLichessRatings('me', { perfs: { blitz: { rating: 1921.4, games: 300 }, rapid: { rating: 2000, games: 500, prov: true }, bullet: { rating: 1700, games: 40 } } });
  assert.deepEqual(r.map((x) => [x.speed, x.rating, x.provisional]), [['blitz', 1921, false], ['rapid', 2000, true], ['bullet', 1700, false]]);
  assert.equal(pickMyRating(r)?.speed, 'blitz');
  assert.equal(pickMyRating(r.filter((x) => x.provisional))?.speed, 'rapid');
  assert.deepEqual(parseLichessRatings('me', null), []);
});

test('parses Chess.com stats', () => {
  const r = parseChessComRatings('me', { chess_rapid: { last: { rating: 1650 }, record: { win: 10, loss: 5, draw: 1 } }, chess_daily: { last: { rating: 1200 } } });
  assert.deepEqual(r, [{ platform: 'chesscom', username: 'me', speed: 'rapid', rating: 1650, games: 16 }]);
});

test('prefers Lichess, then the speed with the most games', () => {
  const best = pickMyRating([
    { platform: 'chesscom', username: 'c', speed: 'blitz', rating: 1500, games: 900 },
    { platform: 'lichess', username: 'l', speed: 'blitz', rating: 1900, games: 50 },
    { platform: 'lichess', username: 'l', speed: 'rapid', rating: 2000, games: 120 },
    { platform: 'lichess', username: 'l', speed: 'bullet', rating: 2100, games: 3 },
  ]);
  assert.equal(best?.rating, 2000);
  assert.equal(pickMyRating([]), null);
});
