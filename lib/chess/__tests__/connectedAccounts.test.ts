import test from 'node:test';
import assert from 'node:assert/strict';
import { parseConnectedAccounts, toPlayerAccounts } from '../connectedAccounts';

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
