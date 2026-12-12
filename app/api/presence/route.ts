import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { recordPresence } from '@/lib/db/presenceRepository';

export const dynamic = 'force-dynamic';

/** Visit ping from the app. Body (optional): { seconds } of active use since the last ping. 204 on success. */
export async function POST(request: NextRequest) {
  return withStudyUser('presence POST', async ({ db, userId }) => {
    const body = (await request.json().catch(() => null)) as { seconds?: unknown } | null;
    await recordPresence(db, userId, Date.now(), body?.seconds);
    return new NextResponse(null, { status: 204 });
  });
}
