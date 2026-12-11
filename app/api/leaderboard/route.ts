import { tk } from '@/lib/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import {
  ensureLeaderboardName,
  getLeaderboard,
  LeaderboardNameError,
  setLeaderboardName,
} from '@/lib/db/leaderboardRepository';
import { parseLeaderboardPeriod } from '@/lib/progress/xp';

export const dynamic = 'force-dynamic';

/** ?period=week|month|all picks the ranking window (default week). ?me=1 returns only the caller's own row: name, XP, level, streak and weekly rank (account card, profile). */
export async function GET(request: NextRequest) {
  return withStudyUser('leaderboard GET', async ({ db, userId }) => {
    if (request.nextUrl.searchParams.get('me')) {
      const name = await ensureLeaderboardName(db, userId);
      const { me } = await getLeaderboard(db, userId, Date.now());
      return NextResponse.json({ success: true, data: { ...me, name } });
    }
    return NextResponse.json({ success: true, data: await getLeaderboard(db, userId, Date.now(), parseLeaderboardPeriod(request.nextUrl.searchParams.get('period'))) });
  });
}

/** Body: { name: string } — change the caller's public name (3-20 chars, unique). */
export async function PUT(request: NextRequest) {
  return withStudyUser('leaderboard PUT', async ({ db, userId }) => {
    const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
    if (!body || typeof body.name !== 'string') return NextResponse.json({ error: tk('Missing name') }, { status: 400 });
    try {
      const name = await setLeaderboardName(db, userId, body.name);
      return NextResponse.json({ success: true, data: { name } });
    } catch (err) {
      if (err instanceof LeaderboardNameError) return NextResponse.json({ error: err.message }, { status: 400 });
      throw err;
    }
  });
}
