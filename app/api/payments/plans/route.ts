import { NextResponse } from 'next/server';
import { FEATURES, FREE_LIMITS, LAUNCH_SLOTS, PLAN_IDS, PLANS, PREMIUM_LIMITS, freeMonths, perMonth, savingPercent } from '@/lib/billing/plans';
import { getPaymentConfig } from '@/lib/billing/config';
import { launchSlots } from '@/lib/billing/paymentRepository';
import { getD1Database } from '@/lib/db/d1';

export const dynamic = 'force-dynamic';

/**
 * Public price list, the same one the server charges. `checkoutOpen` is false until payments are
 * configured. `launch.left` is how many launch-price slots remain; at 0 the list price applies.
 */
export async function GET() {
  const config = await getPaymentConfig();
  let launch = { total: LAUNCH_SLOTS, used: 0, left: LAUNCH_SLOTS };
  try {
    const db = await getD1Database();
    if (db) launch = await launchSlots(db);
  } catch {
    // keep the full count when the database is unavailable
  }
  return NextResponse.json({
    success: true,
    data: {
      currency: 'VND',
      checkoutOpen: config.ok,
      launch,
      plans: PLAN_IDS.map((id) => {
        const p = PLANS[id];
        return { ...p, perMonth: perMonth(p), savingPercent: savingPercent(p), freeMonths: freeMonths(p) };
      }),
      limits: { free: FREE_LIMITS, premium: PREMIUM_LIMITS },
      features: FEATURES,
    },
  });
}
