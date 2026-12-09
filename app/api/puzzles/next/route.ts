import { NextRequest } from 'next/server';
import { fetchLichessPuzzle } from '@/lib/api/lichessPuzzles';

export const dynamic = 'force-dynamic';

const ANGLES = new Set(['mix', 'opening', 'middlegame', 'endgame', 'mateIn1', 'mateIn2', 'fork', 'pin']);

/** A new puzzle from the Lichess puzzle database; `angle` narrows it to a theme. */
export async function GET(request: NextRequest) {
  const angle = request.nextUrl.searchParams.get('angle') ?? 'mix';
  const q = ANGLES.has(angle) && angle !== 'mix' ? `?angle=${angle}` : '';
  return fetchLichessPuzzle(`https://lichess.org/api/puzzle/next${q}`);
}
