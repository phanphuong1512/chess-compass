import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isAdminUser } from '@/lib/auth/admin';
import { getD1Database } from '@/lib/db/d1';
import { setFeedbackResolved } from '@/lib/db/feedbackRepository';

export const dynamic = 'force-dynamic';

function json(body: unknown, status = 200) {
  const res = NextResponse.json(body, { status });
  res.headers.set('Cache-Control', 'no-store, private');
  return res;
}

/** Admin only. Body: { id: number, resolved: boolean }. Everyone else gets 404, like /admin. */
export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!isAdminUser(user)) return json({ error: 'Not found' }, 404);
  const db = await getD1Database();
  if (!db) return json({ error: 'Database unavailable' }, 503);

  const body = (await request.json().catch(() => null)) as { id?: unknown; resolved?: unknown } | null;
  const id = body?.id;
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0 || typeof body?.resolved !== 'boolean') {
    return json({ error: 'Invalid request' }, 400);
  }
  try {
    const found = await setFeedbackResolved(db, id, body.resolved);
    if (!found) return json({ error: 'Not found' }, 404);
    return json({ success: true, data: { id, resolved: body.resolved } });
  } catch (err) {
    console.error('admin feedback PATCH error:', err);
    return json({ error: 'Internal error' }, 500);
  }
}
