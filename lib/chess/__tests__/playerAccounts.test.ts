import test from 'node:test';
import assert from 'node:assert/strict';
import type { ImportedGame } from '@/types/chess';
import { indexOpponentGames, type IndexedOpponentSample, type OpponentPlatform } from '../opponentScout';
import {
  MAX_ACCOUNTS,
  accountKey,
  accountsLabel,
  addAccount,
  fetchAndIndexAccounts,
  mergeOpponentSamples,
  parseAccounts,
  removeAccount,
  sampleAccounts,
} from '../playerAccounts';

const game = (over: Partial<ImportedGame>): ImportedGame => ({
  id: 'g',
  platform: 'chesscom',
  pgn: '1. e4 c5 2. Nf3 d6 1-0',
  white: 'Ann',
  black: 'Bob',
  result: '1-0',
  timeControl: '180+2',
  date: '2026-11-01',
  ...over,
});

const sampleOf = (platform: OpponentPlatform, username: string, games: ImportedGame[], rating: number | null = null) =>
  indexOpponentGames(games, { platform, username, cadence: 'all', rating, lastSyncedAt: 0 }, 'all');

test('addAccount trims, rejects invalid names and duplicates, and caps the list', () => {
  let list = addAccount([], { platform: 'chesscom', username: '  Bob ' });
  assert.deepEqual(list, [{ platform: 'chesscom', username: 'Bob' }]);
  assert.equal(addAccount(list, { platform: 'chesscom', username: 'bob' }), list);
  assert.equal(addAccount(list, { platform: 'chesscom', username: 'bad name!' }), list);
  list = addAccount(list, { platform: 'lichess', username: 'bob' });
  assert.equal(list.length, 2, 'same name on another platform is another account');
  for (let i = 0; i < 20; i++) list = addAccount(list, { platform: 'lichess', username: `p${i}` });
  assert.equal(list.length, MAX_ACCOUNTS);
  assert.equal(removeAccount(list, accountKey({ platform: 'chesscom', username: 'BOB' })).length, MAX_ACCOUNTS - 1);
});

test('parseAccounts reads lists and the older single-account format', () => {
  assert.deepEqual(parseAccounts({ platform: 'lichess', username: 'amy' }), [{ platform: 'lichess', username: 'amy' }]);
  assert.deepEqual(parseAccounts([{ platform: 'x', username: 'a' }, null, { platform: 'chesscom', username: 'b' }]), [
    { platform: 'chesscom', username: 'b' },
  ]);
  assert.deepEqual(parseAccounts('nope'), []);
});

test('accountsLabel names up to two accounts', () => {
  const a = { platform: 'chesscom' as const, username: 'a' };
  assert.equal(accountsLabel([a]), 'a');
  assert.equal(accountsLabel([a, { ...a, username: 'b' }]), 'a + b');
  assert.equal(accountsLabel([a, { ...a, username: 'b' }, { ...a, username: 'c' }]), 'a + 2');
});

test('merging pools games newest first, counts a shared game once, and re-indexes positions', () => {
  const one = sampleOf('chesscom', 'Bob', [game({ id: '1', date: '2026-11-01' }), game({ id: '2', date: '2026-11-03' })], 1700);
  const two = sampleOf('chesscom', 'Bobby', [
    game({ id: '2', date: '2026-11-03', black: 'Bobby' }),
    game({ id: '3', date: '2026-11-02', black: 'Bobby', result: '0-1' }),
  ]);
  const merged = mergeOpponentSamples([one, two]);
  assert.deepEqual(merged.games.map((g) => g.id), ['2', '3', '1']);
  const afterE4 = [...merged.positions.b.values()][0];
  assert.equal(afterE4.get('c5')?.matches.length, 3);
  assert.deepEqual(sampleAccounts(merged).map((a) => a.username), ['Bob', 'Bobby']);
  assert.equal(merged.opponent.username, 'Bob + Bobby');
  assert.equal(merged.opponent.rating, 1700);
});

test('the same game id on two platforms stays two games', () => {
  const cc = sampleOf('chesscom', 'Bob', [game({ id: 'x' })]);
  const li = sampleOf('lichess', 'Bob', [game({ id: 'x', platform: 'lichess' })]);
  const merged = mergeOpponentSamples([cc, li]);
  assert.equal(merged.games.length, 2);
  assert.equal(new Set(merged.games.map((g) => g.id)).size, 2);
});

test('a single sample is returned as is', () => {
  const one = sampleOf('chesscom', 'Bob', [game({})]);
  assert.equal(mergeOpponentSamples([one]), one);
  assert.deepEqual(sampleAccounts(one), [{ platform: 'chesscom', username: 'Bob' }]);
});

test('fetchAndIndexAccounts keeps the accounts that load and reports the others', async () => {
  const progress: number[] = [];
  const fake = async (platform: OpponentPlatform, username: string, _c: unknown, opts?: { onProgress?: (n: number) => void }) => {
    if (username === 'ghost') throw new Error('not found');
    opts?.onProgress?.(10);
    return sampleOf(platform, username, [game({ id: username, black: username })]) as IndexedOpponentSample;
  };
  const { sample, failures } = await fetchAndIndexAccounts(
    [
      { platform: 'chesscom', username: 'Bob' },
      { platform: 'lichess', username: 'ghost' },
      { platform: 'lichess', username: 'Amy' },
    ],
    'all',
    { onProgress: (n) => progress.push(n) },
    fake as never
  );
  assert.equal(sample.games.length, 2);
  assert.deepEqual(failures.map((f) => f.account.username), ['ghost']);
  assert.equal(progress.at(-1), 20);
  await assert.rejects(
    fetchAndIndexAccounts([{ platform: 'lichess', username: 'ghost' }], 'all', {}, fake as never),
    /not found/
  );
});

test('addAccounts merges in order, skipping duplicates', async () => {
  const { addAccounts } = await import('../playerAccounts');
  const merged = addAccounts(
    [{ platform: 'chesscom', username: 'a' }],
    [{ platform: 'chesscom', username: 'A' }, { platform: 'lichess', username: 'b' }]
  );
  assert.deepEqual(merged.map((x) => `${x.platform}:${x.username}`), ['chesscom:a', 'lichess:b']);
});
