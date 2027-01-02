import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getD1Database } from '@/lib/db/d1';
import { parseUsageEvents } from '@/lib/usage/events';
import { recordUsage } from '@/lib/usage/repository';

export const dynamic = 'force-dynamic';

const done = () => new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

/** Usage counts from one tab session, signed in or not. Always 204: a lost count must never disturb the page. */
export async function POST(request: NextRequest) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return done();
  const raw = await request.text().catch(() => '');
  if (raw.length > 4000) return done();
  try {
    const events = parseUsageEvents(JSON.parse(raw));
    const db = events.length ? await getD1Database() : null;
    if (db) await recordUsage(db, (await getCurrentUser())?.id ?? '', events);
  } catch (err) {
    if (!(err instanceof SyntaxError)) console.error('usage events:', err);
  }
  return done();
}
