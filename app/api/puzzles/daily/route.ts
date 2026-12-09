import { NextResponse } from 'next/server';
import { fetchLichessPuzzle } from '@/lib/api/lichessPuzzles';

export const dynamic = 'force-dynamic';

/** Today's Lichess daily puzzle. No made-up fallback: if Lichess is unreachable the page says so. */
export async function GET() {
  return fetchLichessPuzzle('https://lichess.org/api/puzzle/daily');
}
