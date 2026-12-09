import { NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { getLeaderboard } from '@/lib/db/leaderboardRepository';

export const dynamic = 'force-dynamic';

export async function GET() {
  return withStudyUser('leaderboard GET', async ({ db, userId }) => {
    return NextResponse.json({ success: true, data: await getLeaderboard(db, userId, Date.now()) });
  });
}
