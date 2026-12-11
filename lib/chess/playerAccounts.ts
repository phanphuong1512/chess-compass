import { LocalizedError } from '@/lib/i18n';
import {
  addGameToPositions,
  fetchAndIndexOpponent,
  type FetchOpponentOptions,
  type IndexedOpponentSample,
  type OpponentCadence,
  type OpponentGameSummary,
  type OpponentPlatform,
  type SavedOpponent,
} from '@/lib/chess/opponentScout';

/**
 * One player can have several accounts (Chess.com and Lichess, or two Chess.com accounts).
 * Every place that takes a username takes a list of these, and their games are analysed as one
 * sample, so the statistics rest on more games.
 */
export interface PlayerAccount {
  platform: OpponentPlatform;
  username: string;
}

/** Enough for anyone's real accounts, small enough to download in one go. */
export const MAX_ACCOUNTS = 10;

/** Chess.com and Lichess usernames: letters, digits, `_` and `-`, at most 30 characters. */
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{1,30}$/;

export const platformLabel = (p: OpponentPlatform) => (p === 'chesscom' ? 'Chess.com' : 'Lichess');

export const accountKey = (a: PlayerAccount) => `${a.platform}:${a.username.trim().toLowerCase()}`;

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username.trim());
}

/** Adds an account to the end of the list unless it is invalid, already there, or the list is full. */
export function addAccount(list: PlayerAccount[], account: PlayerAccount): PlayerAccount[] {
  const username = account.username.trim();
  if (!isValidUsername(username) || list.length >= MAX_ACCOUNTS) return list;
  const next = { platform: account.platform, username };
  if (list.some((a) => accountKey(a) === accountKey(next))) return list;
  return [...list, next];
}

/** Adds each of `more` in order with the same rules as addAccount (stops when the list is full). */
export function addAccounts(list: PlayerAccount[], more: PlayerAccount[]): PlayerAccount[] {
  return more.reduce((acc, a) => addAccount(acc, a), list);
}

export function removeAccount(list: PlayerAccount[], key: string): PlayerAccount[] {
  return list.filter((a) => accountKey(a) !== key);
}

/** Reads a stored list (or a single stored account, the older format), dropping anything malformed. */
export function parseAccounts(raw: unknown): PlayerAccount[] {
  const items = Array.isArray(raw) ? raw : raw ? [raw] : [];
  let list: PlayerAccount[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const { platform, username } = item as Record<string, unknown>;
    if ((platform === 'chesscom' || platform === 'lichess') && typeof username === 'string') {
      list = addAccount(list, { platform, username });
    }
  }
  return list;
}

/** "alice", "alice + bob", "alice + 2 more" — for headings; the full list is shown beside it. */
export function accountsLabel(list: PlayerAccount[]): string {
  if (list.length <= 2) return list.map((a) => a.username).join(' + ');
  return `${list[0].username} + ${list.length - 1}`;
}

/** The accounts a sample was built from: its `accounts`, or its single opponent. */
export function sampleAccounts(sample: IndexedOpponentSample): PlayerAccount[] {
  return sampleSources(sample)
    .filter((a) => a.source !== 'pgn')
    .map((a) => ({ platform: a.platform, username: a.username }));
}

/** Every source of a sample: online accounts and, when used, the player of a PGN file. */
export function sampleSources(sample: IndexedOpponentSample): SavedOpponent[] {
  return sample.accounts && sample.accounts.length > 0 ? sample.accounts : [sample.opponent];
}

/** The PGN player of a sample, when a PGN file was part of it. */
export function samplePgnPlayer(sample: IndexedOpponentSample): string | null {
  return sampleSources(sample).find((a) => a.source === 'pgn')?.username ?? null;
}

/**
 * Combines samples of several accounts into one: games are pooled (newest first, a game seen
 * twice counted once) and positions re-indexed from the pooled games.
 */
export function mergeOpponentSamples(samples: IndexedOpponentSample[]): IndexedOpponentSample {
  if (samples.length === 0) throw new Error('mergeOpponentSamples needs at least one sample');
  if (samples.length === 1) return samples[0];

  const seen = new Set<string>();
  const usedIds = new Map<string, OpponentPlatform>();
  const games: OpponentGameSummary[] = [];
  for (const sample of samples) {
    for (const game of sample.games) {
      const key = `${game.platform}:${game.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      // Ids are unique per platform only; keep move matches unambiguous across platforms.
      const owner = usedIds.get(game.id);
      const id = owner && owner !== game.platform ? key : game.id;
      usedIds.set(id, game.platform);
      games.push(id === game.id ? game : { ...game, id });
    }
  }
  games.sort((a, b) => (a.playedAt < b.playedAt ? 1 : a.playedAt > b.playedAt ? -1 : 0));

  const positions: IndexedOpponentSample['positions'] = { w: new Map(), b: new Map() };
  for (const game of games) addGameToPositions(positions, game);

  const accounts = samples.map((s) => s.opponent);
  // The rating shown for the group is the one of the account with the most games.
  const main = [...samples].sort((a, b) => b.games.length - a.games.length)[0];
  const limits = samples.map((s) => s.limitReached).filter((n): n is number => typeof n === 'number');

  return {
    opponent: {
      platform: accounts[0].platform,
      username: accountsLabel(accounts),
      cadence: samples[0].cadence,
      rating: main.opponent.rating ?? null,
      lastSyncedAt: Date.now(),
    },
    accounts,
    cadence: samples[0].cadence,
    games,
    invalidGames: samples.reduce((n, s) => n + s.invalidGames, 0),
    positions,
    fetchedAt: Date.now(),
    filters: samples[0].filters,
    limitReached: limits.length > 0 ? Math.max(...limits) : undefined,
  };
}

export interface AccountFailure {
  account: PlayerAccount;
  error: unknown;
}

/**
 * Downloads and indexes every account in parallel and merges them. An account that fails is
 * reported in `failures` and left out; only when every account fails does this throw.
 * `onProgress` gets the total number of games downloaded so far across accounts.
 */
export async function fetchAndIndexAccounts(
  accounts: PlayerAccount[],
  cadence: OpponentCadence,
  options: FetchOpponentOptions = {},
  fetchOne: typeof fetchAndIndexOpponent = fetchAndIndexOpponent
): Promise<{ sample: IndexedOpponentSample; failures: AccountFailure[] }> {
  if (accounts.length === 0) throw new LocalizedError('Please enter an opponent username.');
  const counts = accounts.map(() => 0);
  const settled = await Promise.allSettled(
    accounts.map((account, i) =>
      fetchOne(account.platform, account.username, cadence, {
        ...options,
        onProgress: (n) => {
          counts[i] = n;
          options.onProgress?.(counts.reduce((a, b) => a + b, 0));
        },
      })
    )
  );
  const samples: IndexedOpponentSample[] = [];
  const failures: AccountFailure[] = [];
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') samples.push(r.value);
    else failures.push({ account: accounts[i], error: r.reason });
  });
  if (samples.length === 0) throw failures[0].error;
  return { sample: mergeOpponentSamples(samples), failures };
}

export type { SavedOpponent };

/**
 * Online accounts plus samples that are already indexed (a PGN file's player), merged into one.
 * With no accounts, only the given samples are used.
 */
export async function fetchAndIndexSources(
  accounts: PlayerAccount[],
  local: IndexedOpponentSample[],
  cadence: OpponentCadence,
  options: FetchOpponentOptions = {},
  fetchOne: typeof fetchAndIndexOpponent = fetchAndIndexOpponent
): Promise<{ sample: IndexedOpponentSample; failures: AccountFailure[] }> {
  if (accounts.length === 0) {
    if (local.length === 0) throw new LocalizedError('Please enter an opponent username.');
    return { sample: mergeOpponentSamples(local), failures: [] };
  }
  const online = await fetchAndIndexAccounts(accounts, cadence, options, fetchOne);
  if (local.length === 0) return online;
  return { sample: mergeOpponentSamples([online.sample, ...local]), failures: online.failures };
}
