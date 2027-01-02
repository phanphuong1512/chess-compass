import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getD1Database } from '@/lib/db/d1';
import { getUserPlan } from '@/lib/billing/paymentRepository';
import { getUnseenNotice, type UserNotice } from '@/lib/db/noticeRepository';
import { getPaymentConfig } from '@/lib/billing/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  let plan = { plan: 'free', premiumExpiresAt: null as string | null, isPremium: false, isLifetime: false };
  let notice: UserNotice | null = null;
  if (user) {
    const db = await getD1Database();
    if (db) {
      try {
        const p = await getUserPlan(db, user.id);
        plan = { ...p, premiumExpiresAt: p.premiumExpiresAt ? new Date(p.premiumExpiresAt).toISOString() : null };
      } catch {
        // users.plan missing (migration 0004 not applied yet): report the free plan
      }
      try {
        notice = await getUnseenNotice(db, user.id);
      } catch {
        // user_notices missing (migration 0017 not applied yet): no message
      }
    }
  }
  // Free-plan limits only bind once payments are open; before that everyone is unlimited.
  const limited = user ? (await getPaymentConfig()).ok && !plan.isPremium : false;
  return NextResponse.json(
    {
      success: true,
      user: user ? { ...user, ...plan, limited, notice } : null,
    },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
}
