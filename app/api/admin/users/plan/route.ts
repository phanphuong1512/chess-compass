import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isAdminUser } from '@/lib/auth/admin';
import { getD1Database } from '@/lib/db/d1';
import { setUserPlan, type AdminPlanUpdate } from '@/lib/billing/paymentRepository';

export const dynamic = 'force-dynamic';

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store, private' } });

/** Admin only; everyone else gets 404, like /admin. */
async function adminDb() {
  const user = await getCurrentUser();
  if (!isAdminUser(user)) return { error: json({ error: 'Not found' }, 404) };
  const db = await getD1Database();
  if (!db) return { error: json({ error: 'Database unavailable' }, 503) };
  return { db };
}

function parsePlanUpdate(body: Record<string, unknown>): AdminPlanUpdate | null {
  const mode = body.mode;
  if (mode === 'free') return { mode: 'free' };
  if (mode === 'lifetime') return { mode: 'lifetime' };
  if (mode === 'days') {
    const days = typeof body.days === 'number' ? body.days : Number(body.days);
    if (!Number.isFinite(days) || days <= 0 || days > 36_500) return null;
    return { mode: 'days', days };
  }
  if (mode === 'date') {
    const expiresAt = typeof body.expiresAt === 'number' ? body.expiresAt : Number(body.expiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= 0) return null;
    return { mode: 'date', expiresAt };
  }
  return null;
}

/** Body: { userId, mode: 'free' | 'lifetime' | 'days' | 'date', days?, expiresAt? }. */
export async function PATCH(request: NextRequest) {
  const { db, error } = await adminDb();
  if (error) return error;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: 'Invalid JSON body' }, 400);

  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  if (!userId || userId.length > 128) return json({ error: 'invalid_user_id' }, 400);

  const update = parsePlanUpdate(body);
  if (!update) return json({ error: 'invalid_plan_update' }, 400);

  try {
    const updated = await setUserPlan(db!, userId, update);
    if (!updated) return json({ error: 'Not found' }, 404);
    return json({ success: true, data: updated });
  } catch (err) {
    console.error('admin user plan PATCH error:', err);
    return json({ error: 'Internal error' }, 500);
  }
}
