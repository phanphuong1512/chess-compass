import { NextResponse } from 'next/server';
import { FEATURES, FREE_LIMITS, PLAN_IDS, PLANS, PREMIUM_LIMITS, freeMonths, perMonth, savingPercent } from '@/lib/billing/plans';
import { getPaymentConfig } from '@/lib/billing/config';

export const dynamic = 'force-dynamic';

/** Public price list, the same one the server charges. `checkoutOpen` is false until payments are configured. */
export async function GET() {
  const config = await getPaymentConfig();
  return NextResponse.json({
    success: true,
    data: {
      currency: 'VND',
      checkoutOpen: config.ok,
      plans: PLAN_IDS.map((id) => {
        const p = PLANS[id];
        return { ...p, perMonth: perMonth(p), savingPercent: savingPercent(p), freeMonths: freeMonths(p) };
      }),
      limits: { free: FREE_LIMITS, premium: PREMIUM_LIMITS },
      features: FEATURES,
    },
  });
}
