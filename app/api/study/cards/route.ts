import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { listCards, upsertCard } from '@/lib/db/studyRepository';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withStudyUser('study cards GET', async ({ db, userId }) => {
    const repertoireId = request.nextUrl.searchParams.get('repertoireId');
    return NextResponse.json({ success: true, data: await listCards(db, userId, repertoireId) });
  });
}

export async function POST(request: NextRequest) {
  return withStudyUser('study cards POST', async ({ db, userId }) => {
    const body = (await request.json()) ?? {};
    const data = await upsertCard(db, userId, body.card, body.log);
    return NextResponse.json({ success: true, data });
  });
}
