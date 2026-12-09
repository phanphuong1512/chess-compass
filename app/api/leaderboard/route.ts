import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { getLeaderboard, LeaderboardNameError, setLeaderboardName } from '@/lib/db/leaderboardRepository';

export const dynamic = 'force-dynamic';

export async function GET() {
  return withStudyUser('leaderboard GET', async ({ db, userId }) => {
    return NextResponse.json({ success: true, data: await getLeaderboard(db, userId, Date.now()) });
  });
}

/** Body: { name: string } to join or rename, { name: null } to leave. */
export async function PUT(request: NextRequest) {
  return withStudyUser('leaderboard PUT', async ({ db, userId }) => {
    const body = (await request.json()) as { name?: unknown } | null;
    if (!body || !('name' in body)) return NextResponse.json({ error: 'Missing name' }, { status: 400 });
    try {
      const name = await setLeaderboardName(db, userId, body.name);
      return NextResponse.json({ success: true, data: { name } });
    } catch (err) {
      if (err instanceof LeaderboardNameError) return NextResponse.json({ error: err.message }, { status: 400 });
      throw err;
    }
  });
}
