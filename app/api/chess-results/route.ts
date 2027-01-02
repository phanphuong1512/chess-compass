import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { parsePlayerQuery, searchChessResults } from '@/lib/api/chessResults';

export const dynamic = 'force-dynamic';

/** GET ?q=<FIDE ID or "Family Given">: the player's games on chess-results.com as PGN. The site sends no CORS headers. */
export async function GET(request: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const query = parsePlayerQuery(request.nextUrl.searchParams.get('q'));
  if (!query) return NextResponse.json({ error: 'Invalid search' }, { status: 400 });
  try {
    const found = await searchChessResults(query);
    if (!found) return NextResponse.json({ error: 'upstream_unavailable' }, { status: 502 });
    return new NextResponse(found.body, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=600' },
    });
  } catch {
    return NextResponse.json({ error: 'upstream_unavailable' }, { status: 502 });
  }
}
