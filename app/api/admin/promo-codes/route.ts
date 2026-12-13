import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isAdminUser } from '@/lib/auth/admin';
import { getD1Database } from '@/lib/db/d1';
import { createPromoCode, listPromoCodes, PromoInputError, setPromoActive, updatePromoCode } from '@/lib/billing/promoCodes';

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

const missingTable = (err: unknown) => /no such table|no such column/i.test(String(err));

export async function GET() {
  const { db, error } = await adminDb();
  if (error) return error;
  try {
    return json({ success: true, data: await listPromoCodes(db!) });
  } catch (err) {
    if (missingTable(err)) return json({ error: 'migration_missing' }, 503);
    console.error('admin promo GET error:', err);
    return json({ error: 'Internal error' }, 500);
  }
}

/** Body: { code, percent, maxUses?, expiresAt? (ISO), note? }. */
export async function POST(request: NextRequest) {
  const { db, error } = await adminDb();
  if (error) return error;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: 'Invalid JSON body' }, 400);
  try {
    return json({ success: true, data: await createPromoCode(db!, body as never) }, 201);
  } catch (err) {
    if (err instanceof PromoInputError) return json({ error: `invalid_${err.message}` }, 400);
    if (missingTable(err)) return json({ error: 'migration_missing' }, 503);
    console.error('admin promo POST error:', err);
    return json({ error: 'Internal error' }, 500);
  }
}

/** Body: { code, active } for toggle, or { originalCode?, code, percent, maxUses?, expiresAt?, note? } for edit. */
export async function PATCH(request: NextRequest) {
  const { db, error } = await adminDb();
  if (error) return error;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: 'Invalid JSON body' }, 400);
  try {
    if (typeof body.active === 'boolean') {
      if (!(await setPromoActive(db!, body.code, body.active))) return json({ error: 'Not found' }, 404);
      return json({ success: true, data: { active: body.active } });
    }
    const updated = await updatePromoCode(db!, body.originalCode ?? body.code, body as never);
    if (!updated) return json({ error: 'Not found' }, 404);
    return json({ success: true, data: updated });
  } catch (err) {
    if (err instanceof PromoInputError) return json({ error: `invalid_${err.message}` }, 400);
    if (missingTable(err)) return json({ error: 'migration_missing' }, 503);
    console.error('admin promo PATCH error:', err);
    return json({ error: 'Internal error' }, 500);
  }
}
