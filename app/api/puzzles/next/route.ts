import { NextRequest } from 'next/server';
import { fetchLichessPuzzle } from '@/lib/api/lichessPuzzles';
import { PUZZLE_OPENING_KEY } from '@/lib/chess/repertoireExtras';

export const dynamic = 'force-dynamic';

const ANGLES = new Set([
  'mix',
  'opening',
  'middlegame',
  'endgame',
  'mateIn1',
  'mateIn2',
  'fork',
  'pin',
  'skewer',
  'discoveredAttack',
  'doubleCheck',
  'deflection',
  'intermezzo',
  'xRayAttack',
  'zugzwang',
  'interference',
  'kingsideAttack',
  'attraction',
  'underPromotion',
  'sacrifice',
  'defensiveMove',
  'capturingDefender',
  'clearance',
]);

/**
 * A new puzzle from the Lichess puzzle database. `angle` narrows it to a theme; `opening`
 * (a Lichess opening family key such as Caro-Kann_Defense) to puzzles from games of that opening.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const opening = params.get('opening');
  if (opening !== null) {
    if (!PUZZLE_OPENING_KEY.test(opening)) return Response.json({ error: 'Invalid opening' }, { status: 400 });
    return fetchLichessPuzzle(`https://lichess.org/api/puzzle/next?angle=${encodeURIComponent(opening)}`);
  }
  const angle = params.get('angle') ?? 'mix';
  const q = ANGLES.has(angle) && angle !== 'mix' ? `?angle=${angle}` : '';
  return fetchLichessPuzzle(`https://lichess.org/api/puzzle/next${q}`);
}
