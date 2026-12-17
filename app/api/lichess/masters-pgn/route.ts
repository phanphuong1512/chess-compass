import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** PGN of one Lichess Masters database game. Master games never change, so the answer is cacheable. */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id') ?? '';
  if (!/^[A-Za-z0-9]{8}$/.test(id)) return NextResponse.json({ error: 'Invalid game id' }, { status: 400 });
  try {
    const res = await fetch(`https://explorer.lichess.ovh/masters/pgn/${id}`, {
      headers: { Accept: 'application/x-chess-pgn', 'User-Agent': 'ChessCompass/1.0 (chess-compass)' },
      signal: AbortSignal.timeout(8_000),
    });
    if (res.status === 404) return NextResponse.json({ error: 'Game not found' }, { status: 404 });
    if (!res.ok) return NextResponse.json({ error: 'Lichess did not return the game' }, { status: 502 });
    const pgn = (await res.text()).slice(0, 20_000);
    return NextResponse.json(
      { success: true, data: pgn },
      { headers: { 'Cache-Control': 'public, max-age=604800, immutable' } }
    );
  } catch {
    return NextResponse.json({ error: 'Could not reach Lichess' }, { status: 502 });
  }
}
