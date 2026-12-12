import { accountKey, type PlayerAccount } from './playerAccounts';

export interface ConnectedAccount {
  id: string;
  platform: 'lichess' | 'chesscom';
  username: string;
  lastSynced: number;
}

export const CONNECTED_ACCOUNTS_KEY = 'cc_connected_accounts';
export const LEGACY_ACCOUNTS_KEY = 'gma_connected_accounts';
export const CONNECTED_ACCOUNTS_EVENT = 'cc:connected-accounts';

/** Filters, normalizes, and case-insensitively deduplicates stored connected-account records. */
export function parseConnectedAccounts(raw: unknown): ConnectedAccount[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ConnectedAccount[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (rec.platform !== 'lichess' && rec.platform !== 'chesscom') continue;
    if (typeof rec.username !== 'string') continue;
    const username = rec.username.trim();
    if (!username) continue;

    const dedupeKey = accountKey({ platform: rec.platform, username });
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim()
        : `${rec.platform}_${username.toLowerCase()}`;
    const lastSynced =
      typeof rec.lastSynced === 'number' && Number.isFinite(rec.lastSynced)
        ? rec.lastSynced
        : 0;

    out.push({ id, platform: rec.platform, username, lastSynced });
  }

  return out;
}

export function toPlayerAccounts(list: ConnectedAccount[]): PlayerAccount[] {
  return list.map(({ platform, username }) => ({ platform, username }));
}

export function readConnectedAccounts(): ConnectedAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw =
      localStorage.getItem(CONNECTED_ACCOUNTS_KEY) ||
      localStorage.getItem(LEGACY_ACCOUNTS_KEY);
    if (!raw) return [];
    return parseConnectedAccounts(JSON.parse(raw) as unknown);
  } catch {
    return [];
  }
}

export function writeConnectedAccounts(list: ConnectedAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = parseConnectedAccounts(list);
    const serialized = JSON.stringify(normalized);
    localStorage.setItem(CONNECTED_ACCOUNTS_KEY, serialized);
    localStorage.setItem(LEGACY_ACCOUNTS_KEY, serialized);
  } catch {
    // Ignore storage errors (e.g. private browsing quota)
  }
  window.dispatchEvent(new Event(CONNECTED_ACCOUNTS_EVENT));
}
