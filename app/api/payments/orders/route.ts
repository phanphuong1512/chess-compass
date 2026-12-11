import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getD1Database } from '@/lib/db/d1';
import { getPaymentConfig } from '@/lib/billing/config';
import { createOrder, InvalidPlanError } from '@/lib/billing/paymentRepository';

export const dynamic = 'force-dynamic';

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store, private' } });

/** Body: { plan }. Any amount the client sends is ignored; the price comes from PLANS. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return json({ error: 'unauthorized' }, 401);
  const config = await getPaymentConfig();
  if (!config.ok) return json({ error: 'payments_not_configured' }, 503);
  const db = await getD1Database();
  if (!db) return json({ error: 'Database unavailable' }, 503);
  let body: { plan?: unknown } = {};
  try {
    body = (await request.json()) ?? {};
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }
  try {
    return json({ success: true, data: await createOrder(db, user.id, body.plan, config.config) });
  } catch (err) {
    if (err instanceof InvalidPlanError) return json({ error: 'invalid_plan' }, 400);
    console.error('payments order POST error:', err);
    return json({ error: 'Internal error' }, 500);
  }
}
