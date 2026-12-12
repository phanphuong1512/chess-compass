import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeConnectedAccounts, parseConnectedAccounts, toPlayerAccounts } from '../connectedAccounts';

test('parseConnectedAccounts keeps valid chesscom/lichess accounts and deduplicates case-insensitively', () => {
  const parsed = parseConnectedAccounts([
    { id: '1', platform: 'chesscom', username: 'MagnusCarlsen', lastSynced: 123 },
    { id: '2', platform: 'chesscom', username: 'magnuscarlsen', lastSynced: 456 },
    { platform: 'lichess', username: '  DrNykterstein  ' },
    { platform: 'lichess', username: '   ' },
    { platform: 'fide', username: 'someone' },
    null,
    'bad',
  ]);

  assert.deepEqual(parsed, [
    { id: '1', platform: 'chesscom', username: 'MagnusCarlsen', lastSynced: 123 },
    { id: 'lichess_drnykterstein', platform: 'lichess', username: 'DrNykterstein', lastSynced: 0 },
  ]);
});

test('toPlayerAccounts converts connected accounts into PlayerAccount items', () => {
  const players = toPlayerAccounts([
    { id: '1', platform: 'chesscom', username: 'phanphuongVII', lastSynced: 0 },
    { id: '2', platform: 'lichess', username: 'phanphuongVII', lastSynced: 10 },
  ]);

  assert.deepEqual(players, [
    { platform: 'chesscom', username: 'phanphuongVII' },
    { platform: 'lichess', username: 'phanphuongVII' },
  ]);
});

test('merge keeps the server order, then device-only accounts, with device sync times', () => {
  const merged = mergeConnectedAccounts(
    [
      { platform: 'lichess', username: 'Alice' },
      { platform: 'chesscom', username: 'bob' },
    ],
    [
      { id: 'x', platform: 'lichess', username: 'alice', lastSynced: 42 },
      { id: 'y', platform: 'chesscom', username: 'carol', lastSynced: 7 },
    ]
  );
  assert.deepEqual(
    merged.map((a) => [a.platform, a.username, a.lastSynced]),
    [
      ['lichess', 'alice', 42],
      ['chesscom', 'bob', 0],
      ['chesscom', 'carol', 7],
    ]
  );
});

test('merge with an empty device list is the server list', () => {
  const merged = mergeConnectedAccounts([{ platform: 'lichess', username: 'z' }], []);
  assert.deepEqual(toPlayerAccounts(merged), [{ platform: 'lichess', username: 'z' }]);
});
