/**
 * Short-lived cache for expensive, user-independent D1 reads (leaderboard tables, admin
 * aggregates). D1 bills every row a query scans, so a full-table aggregate must not run on every
 * request. Values live in the isolate's memory and in the colo's Cache API, so other isolates
 * reuse them too. Values must survive JSON (no Map or Set).
 *
 * The Cache API key is an internal URL that no client can request; nothing here is sent to users.
 */

interface Entry {
  at: number;
  value: unknown;
}

const memory = new Map<string, Entry>();
const inFlight = new Map<string, Promise<unknown>>();
const MAX_MEMORY_ENTRIES = 64;

function edgeCache(): Cache | null {
  const c = (globalThis as { caches?: { default?: Cache } }).caches;
  return c?.default ?? null;
}

function cacheRequest(key: string): Request {
  return new Request(`https://shared-cache.internal/${encodeURIComponent(key)}`);
}

/** The cached value for `key` if it is younger than `ttlMs`, otherwise `load()` (stored for next time). */
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = memory.get(key);
  if (hit && now - hit.at < ttlMs) return hit.value as T;

  const pending = inFlight.get(key);
  if (pending) return pending as Promise<T>;

  const run = (async () => {
    const cache = edgeCache();
    if (cache) {
      try {
        const res = await cache.match(cacheRequest(key));
        if (res) {
          const entry = (await res.json()) as Entry;
          if (Date.now() - entry.at < ttlMs) {
            remember(key, entry);
            return entry.value as T;
          }
        }
      } catch {
        /* cache unavailable: fall through to the database */
      }
    }
    const value = await load();
    const entry: Entry = { at: Date.now(), value };
    remember(key, entry);
    if (cache) {
      try {
        await cache.put(
          cacheRequest(key),
          new Response(JSON.stringify(entry), {
            headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${Math.ceil(ttlMs / 1000)}` },
          })
        );
      } catch {
        /* best effort */
      }
    }
    return value;
  })();
  inFlight.set(key, run);
  try {
    return await run;
  } finally {
    inFlight.delete(key);
  }
}

function remember(key: string, entry: Entry) {
  if (memory.size >= MAX_MEMORY_ENTRIES && !memory.has(key)) {
    const oldest = memory.keys().next().value;
    if (oldest !== undefined) memory.delete(oldest);
  }
  memory.set(key, entry);
}

/** Drops a cached value in this isolate (tests, or after a write that must show at once). */
export function forget(key: string) {
  memory.delete(key);
}
