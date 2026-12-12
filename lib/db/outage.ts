/**
 * Database outages (D1 daily free-tier limit, or D1 unreachable). The server marks API answers
 * with a header so the browser can show the maintenance notice without parsing bodies.
 */
export const DB_OUTAGE_HEADER = 'X-DB-Outage';

const LIMIT = /daily row (read|write)s? limit|exceeded .*D1|D1_ERROR.*limit|free tier/i;
const UNREACHABLE = /D1_ERROR|Network connection lost|storage (operation|caused)|database (is )?(unavailable|overloaded)|SQLITE_BUSY|internal error in D1/i;

export function isDbOutageError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.message} ${String((err as { cause?: unknown }).cause ?? '')}` : String(err);
  return LIMIT.test(msg) || UNREACHABLE.test(msg);
}

/** When the outage should be over: daily limits reset at 00:00 UTC; anything else is retried in 5 minutes. */
export function outageUntil(err: unknown, now: number): number {
  const msg = err instanceof Error ? err.message : String(err);
  if (LIMIT.test(msg)) {
    const d = new Date(now);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
  }
  return now + 5 * 60_000;
}
