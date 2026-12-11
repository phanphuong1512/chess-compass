import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getD1Database } from '@/lib/db/d1';
import { getPaymentConfig } from '@/lib/billing/config';
import { InvalidPlanError, quoteOrder } from '@/lib/billing/paymentRepository';
import { PromoCodeError } from '@/lib/billing/promoCodes';

export const dynamic = 'force-dynamic';

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store, private' } });

/** Body: { plan, code }. Answers the discounted price for this user, computed here; nothing is reserved. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return json({ error: 'unauthorized' }, 401);
  const config = await getPaymentConfig();
  if (!config.ok) return json({ error: 'payments_not_configured' }, 503);
  const db = await getD1Database();
  if (!db) return json({ error: 'Database unavailable' }, 503);
  const body = (await request.json().catch(() => null)) as { plan?: unknown; code?: unknown } | null;
  try {
    return json({ success: true, data: await quoteOrder(db, user.id, body?.plan, body?.code) });
  } catch (err) {
    if (err instanceof InvalidPlanError) return json({ error: 'invalid_plan' }, 400);
    if (err instanceof PromoCodeError) return json({ error: `promo_${err.reason}` }, 400);
    console.error('payments promo POST error:', err);
    return json({ error: 'Internal error' }, 500);
  }
}
