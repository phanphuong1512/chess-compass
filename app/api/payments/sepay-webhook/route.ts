import { NextRequest, NextResponse } from 'next/server';
import { getD1Database } from '@/lib/db/d1';
import { getPaymentConfig } from '@/lib/billing/config';
import { handleSepayWebhook, type SepayPayload } from '@/lib/billing/paymentRepository';

export const dynamic = 'force-dynamic';

/** Called by SePay for every bank transaction on the (shared) account. No session: the API key authenticates it. */
export async function POST(request: NextRequest) {
  const config = await getPaymentConfig();
  const db = await getD1Database();
  if (!db) return NextResponse.json({ success: false, error: 'Database unavailable' }, { status: 503 });
  let payload: SepayPayload;
  try {
    payload = ((await request.json()) ?? {}) as SepayPayload;
  } catch {
    payload = {};
  }
  try {
    const result = await handleSepayWebhook(db, config.ok ? config.config : null, request.headers.get('authorization'), payload);
    console.log(result.log);
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    console.error('sepay webhook error:', err instanceof Error ? err.message : 'unknown');
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
