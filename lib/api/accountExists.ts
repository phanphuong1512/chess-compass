import type { OpponentPlatform } from '@/lib/chess/opponentScout';
import { lichessRequestHeaders } from '@/lib/api/lichess';

/** `unknown`: the platform could not be asked (offline, rate limit); the account may still exist. */
export type AccountCheck = 'ok' | 'missing' | 'unknown';

/**
 * Asks Chess.com or Lichess whether a username exists, from its public profile endpoint.
 * Never throws. `fetchImpl` is for tests.
 */
export async function checkAccountExists(
  platform: OpponentPlatform,
  username: string,
  fetchImpl: typeof fetch = fetch
): Promise<AccountCheck> {
  const name = encodeURIComponent(username.trim().toLowerCase());
  const url = platform === 'chesscom' ? `https://api.chess.com/pub/player/${name}` : `https://lichess.org/api/user/${name}`;
  try {
    const res = await fetchImpl(
      url,
      platform === 'lichess' ? { headers: lichessRequestHeaders({ Accept: 'application/json' }) } : undefined
    );
    if (res.status === 404 || res.status === 410) return 'missing';
    return res.ok ? 'ok' : 'unknown';
  } catch {
    return 'unknown';
  }
}
