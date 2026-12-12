import { NextResponse } from 'next/server';
import { getD1Database } from '@/lib/db/d1';
import { isDbOutageError, outageUntil } from '@/lib/db/outage';
import { cached } from '@/lib/server/sharedCache';

export const dynamic = 'force-dynamic';

const PROBE_TTL_MS = 60_000;

/** Is the database answering? `SELECT 1` reads no rows; the answer is shared for a minute. */
export async function GET() {
  const now = Date.now();
  const status = await cached(`db-status:v1:${Math.floor(now / PROBE_TTL_MS)}`, PROBE_TTL_MS, async () => {
    const db = await getD1Database();
    if (!db) return { db: 'down' as const, until: now + 5 * 60_000 };
    try {
      await db.prepare('SELECT 1').first();
      return { db: 'ok' as const, until: null };
    } catch (err) {
      if (!isDbOutageError(err)) console.error('db status probe:', err);
      return { db: 'down' as const, until: outageUntil(err, now) };
    }
  });
  return NextResponse.json(status, { headers: { 'Cache-Control': 'no-store' } });
}
