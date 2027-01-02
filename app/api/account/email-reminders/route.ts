import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { isPasswordUser } from '@/lib/auth/password';
import { emailRemindersOn, setEmailReminders } from '@/lib/email/preference';

export const dynamic = 'force-dynamic';

// Nobody checked a password account's email, so no mail goes to it. The switch hides itself on an error.
const unverified = () => NextResponse.json({ error: 'email not verified' }, { status: 403 });

export async function GET() {
  return withStudyUser('email-reminders GET', async ({ db, userId }) =>
    isPasswordUser(userId) ? unverified() : NextResponse.json({ success: true, data: { on: await emailRemindersOn(db, userId) } })
  );
}

/** Body: { on: boolean }. */
export async function PUT(request: NextRequest) {
  return withStudyUser('email-reminders PUT', async ({ db, userId }) => {
    if (isPasswordUser(userId)) return unverified();
    const body = (await request.json()) as { on?: unknown } | null;
    if (typeof body?.on !== 'boolean') return NextResponse.json({ error: 'on must be true or false' }, { status: 400 });
    await setEmailReminders(db, userId, body.on);
    return NextResponse.json({ success: true, data: { on: body.on } });
  });
}
