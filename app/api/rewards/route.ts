import { NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { getRewards } from '@/lib/billing/rewards';

export const dynamic = 'force-dynamic';

/** The signed-in user's invite code, friends who paid with it, and whether the feedback gift is still open. */
export async function GET() {
  return withStudyUser('rewards GET', async ({ db, userId }) =>
    NextResponse.json({ success: true, data: await getRewards(db, userId) })
  );
}
