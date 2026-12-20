import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { listCards, upsertCards, type RevOut } from '@/lib/db/studyRepository';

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
    // `{cards: [{card, log}]}` is a batch from the client's write queue;
    // `{card, log}` is the single-card form older clients still send.
    const rev: RevOut = {};
    if (Array.isArray(body.cards)) {
      return NextResponse.json({ success: true, data: await upsertCards(db, userId, body.cards, rev), rev: rev.value });
    }
    const [data] = await upsertCards(db, userId, [{ card: body.card, log: body.log }], rev);
    return NextResponse.json({ success: true, data, rev: rev.value });
  });
}
