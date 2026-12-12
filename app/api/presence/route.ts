import { NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { recordPresence } from '@/lib/db/presenceRepository';

export const dynamic = 'force-dynamic';

/** Heartbeat from an open, visible tab. No body; 204 on success. */
export async function POST() {
  return withStudyUser('presence POST', async ({ db, userId }) => {
    await recordPresence(db, userId);
    return new NextResponse(null, { status: 204 });
  });
}
