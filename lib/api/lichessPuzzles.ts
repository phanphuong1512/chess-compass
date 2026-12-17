import { tk } from '@/lib/i18n';
import { NextResponse } from 'next/server';
import { parseLichessPuzzle } from '@/lib/chess/puzzles';

/** Server-side fetch of one Lichess puzzle, parsed and checked. */
export async function fetchLichessPuzzle(url: string): Promise<NextResponse> {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'ChessCompass/1.0' },
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    });
    if (res.status === 429) {
      return NextResponse.json({ error: tk('Lichess is rate-limiting puzzle requests. Try again in a minute.') }, { status: 503 });
    }
    if (!res.ok) return NextResponse.json({ error: tk('Lichess did not return a puzzle.') }, { status: 502 });
    const puzzle = parseLichessPuzzle(await res.json());
    if (!puzzle) return NextResponse.json({ error: tk('Lichess returned a puzzle this app could not read.') }, { status: 502 });
    return NextResponse.json({ success: true, data: puzzle });
  } catch {
    return NextResponse.json({ error: tk('Could not reach Lichess.') }, { status: 502 });
  }
}
