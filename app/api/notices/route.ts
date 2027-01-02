import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { markNoticeSeen } from '@/lib/db/noticeRepository';

export const dynamic = 'force-dynamic';

/** Body: { id }. The user closed this message; it is not shown again. The message itself comes with /api/auth/me. */
export async function POST(request: NextRequest) {
  return withStudyUser('notices POST', async ({ db, userId }) => {
    const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
    const id = body?.id;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
    await markNoticeSeen(db, userId, id);
    return NextResponse.json({ success: true, data: null });
  });
}
