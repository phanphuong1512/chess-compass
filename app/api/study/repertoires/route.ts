import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { deleteRepertoire, listRepertoires, upsertRepertoire, type RevOut } from '@/lib/db/studyRepository';

export const dynamic = 'force-dynamic';

export async function GET() {
  return withStudyUser('study repertoires GET', async ({ db, userId }) =>
    NextResponse.json({ success: true, data: await listRepertoires(db, userId) })
  );
}

export async function POST(request: NextRequest) {
  return withStudyUser('study repertoires POST', async ({ db, userId }) => {
    const body = await request.json();
    const data = await upsertRepertoire(db, userId, body ?? {});
    return NextResponse.json({ success: true, data });
  });
}

export async function DELETE(request: NextRequest) {
  return withStudyUser('study repertoires DELETE', async ({ db, userId }) => {
    const id = request.nextUrl.searchParams.get('id');
    const rev: RevOut = {};
    const deletedId = await deleteRepertoire(db, userId, id, rev);
    return NextResponse.json({ success: true, deletedId, rev: rev.value });
  });
}
