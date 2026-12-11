import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, getCurrentUser } from '@/lib/auth';
import { getD1Database } from '@/lib/db/d1';
import { deleteUserData } from '@/lib/db/accountRepository';

export const dynamic = 'force-dynamic';

/**
 * Body: { confirm: string } holding the account's email, typed by the user.
 * Deletes every row the user owns plus their users row, then ends the session.
 */
export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { confirm?: unknown } | null;
  const confirm = typeof body?.confirm === 'string' ? body.confirm.trim().toLowerCase() : '';
  if (!confirm || confirm !== user.email.trim().toLowerCase()) {
    return NextResponse.json({ error: 'Type your email to confirm' }, { status: 400 });
  }
  const db = await getD1Database();
  if (!db) return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  try {
    await deleteUserData(db, user.id);
  } catch (err) {
    console.error('account DELETE error:', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
  const response = NextResponse.json({ success: true, data: null });
  response.cookies.delete(COOKIE_NAME);
  response.headers.set('Cache-Control', 'no-store, private');
  return response;
}
