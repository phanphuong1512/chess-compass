import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { insertDeviations, listDeviations, setDeviationTraining } from '@/lib/db/studyRepository';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withStudyUser('study deviations GET', async ({ db, userId }) => {
    const repertoireId = request.nextUrl.searchParams.get('repertoireId');
    return NextResponse.json({ success: true, data: await listDeviations(db, userId, repertoireId) });
  });
}

export async function POST(request: NextRequest) {
  return withStudyUser('study deviations POST', async ({ db, userId }) => {
    const body = await request.json();
    const count = await insertDeviations(db, userId, Array.isArray(body) ? body : [body]);
    return NextResponse.json({ success: true, count });
  });
}

export async function PATCH(request: NextRequest) {
  return withStudyUser('study deviations PATCH', async ({ db, userId }) => {
    const { id, addedToTraining } = (await request.json()) ?? {};
    await setDeviationTraining(db, userId, id, Boolean(addedToTraining));
    return NextResponse.json({ success: true, id, addedToTraining: Boolean(addedToTraining) });
  });
}
