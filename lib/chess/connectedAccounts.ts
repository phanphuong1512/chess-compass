import { accountKey, type PlayerAccount } from './playerAccounts';

/**
 * The user's own Chess.com / Lichess accounts. For a signed-in user the list lives on the server
 * (/api/account/linked-accounts) and localStorage is a cache of it; a guest keeps it on the device.
 */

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

export const LINKED_ACCOUNTS_API = '/api/account/linked-accounts';

/** Set once the server list has been read for the signed-in user; later writes go to the server too. */
let serverSync = false;

function writeLocal(list: ConnectedAccount[]): void {
  try {
    const serialized = JSON.stringify(parseConnectedAccounts(list));
    localStorage.setItem(CONNECTED_ACCOUNTS_KEY, serialized);
    localStorage.setItem(LEGACY_ACCOUNTS_KEY, serialized);
  } catch {
    // Ignore storage errors (e.g. private browsing quota)
  }
  window.dispatchEvent(new Event(CONNECTED_ACCOUNTS_EVENT));
}

async function pushToServer(list: ConnectedAccount[]): Promise<void> {
  try {
    await fetch(LINKED_ACCOUNTS_API, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accounts: toPlayerAccounts(parseConnectedAccounts(list)) }),
    });
  } catch {
    // Offline: the device copy is kept and sent with the next change.
  }
}

/** Saves the list on the device and, for a signed-in user, on the server. */
export function writeConnectedAccounts(list: ConnectedAccount[]): void {
  if (typeof window === 'undefined') return;
  writeLocal(list);
  if (serverSync) void pushToServer(list);
}

/** Adds accounts to the saved list (same rules as Settings: no duplicates, at most `max`). */
export function addConnectedAccounts(more: PlayerAccount[], max = 10): ConnectedAccount[] {
  const list = readConnectedAccounts();
  const keys = new Set(list.map((a) => accountKey(a)));
  let changed = false;
  for (const a of more) {
    const username = a.username.trim();
    const key = accountKey({ platform: a.platform, username });
    if (!username || keys.has(key) || list.length >= max) continue;
    keys.add(key);
    list.push({ id: `${a.platform}_${username.toLowerCase()}`, platform: a.platform, username, lastSynced: 0 });
    changed = true;
  }
  if (changed) writeConnectedAccounts(list);
  return list;
}

/**
 * Server list first, then device accounts the server does not have yet (kept for the same user or
 * a guest who just signed in). Keeps each account's lastSynced from the device copy.
 */
export function mergeConnectedAccounts(server: PlayerAccount[], local: ConnectedAccount[]): ConnectedAccount[] {
  const byKey = new Map(local.map((a) => [accountKey(a), a]));
  const merged: ConnectedAccount[] = server.map(
    (a) => byKey.get(accountKey(a)) ?? { id: `${a.platform}_${a.username.toLowerCase()}`, platform: a.platform, username: a.username, lastSynced: 0 }
  );
  const seen = new Set(merged.map((a) => accountKey(a)));
  for (const a of local) if (!seen.has(accountKey(a))) merged.push(a);
  return parseConnectedAccounts(merged).slice(0, 10);
}

/**
 * Loads the signed-in user's accounts from the server into the device cache.
 * `keepDeviceAccounts`: the cached list belongs to this user or to a guest, so accounts only on the
 * device are added to the server; otherwise (another user's cache) the device list is replaced.
 * Returns whether the user has been through onboarding, or null when not signed in / offline.
 */
export async function syncConnectedAccounts(keepDeviceAccounts: boolean): Promise<{ onboarded: boolean } | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch(LINKED_ACCOUNTS_API, { cache: 'no-store' });
    if (!res.ok) {
      serverSync = false;
      return null;
    }
    const body = (await res.json()) as { data?: { accounts?: PlayerAccount[]; onboarded?: boolean } };
    const server = body.data?.accounts ?? [];
    const local = keepDeviceAccounts ? readConnectedAccounts() : [];
    const merged = mergeConnectedAccounts(server, local);
    serverSync = true;
    writeLocal(merged);
    if (merged.length !== server.length) void pushToServer(merged);
    return { onboarded: body.data?.onboarded !== false };
  } catch {
    return null;
  }
}

/** Records on the server that onboarding was finished or skipped. */
export async function markOnboardingDone(): Promise<void> {
  try {
    await fetch(LINKED_ACCOUNTS_API, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ onboarded: true }),
    });
  } catch {
    // Not signed in or offline: onboarding is also remembered on the device.
  }
}

/** Forgets the device copy (sign-out): the next user of this browser starts with an empty list. */
export function clearDeviceConnectedAccounts(): void {
  if (typeof window === 'undefined') return;
  serverSync = false;
  try {
    localStorage.removeItem(CONNECTED_ACCOUNTS_KEY);
    localStorage.removeItem(LEGACY_ACCOUNTS_KEY);
  } catch {}
  window.dispatchEvent(new Event(CONNECTED_ACCOUNTS_EVENT));
}
