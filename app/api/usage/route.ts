import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { getUserPlan } from '@/lib/billing/paymentRepository';
import { getLineCount, getUsage, isUsageKind, normaliseSubject, recordUsage } from '@/lib/billing/usageRepository';
import { limitsFor } from '@/lib/billing/plans';
import { StudyValidationError } from '@/lib/db/studyRepository';

export const dynamic = 'force-dynamic';

/** This month's counted uses and limits, plus the repertoire line count against its cap. */
export async function GET() {
  return withStudyUser('usage GET', async ({ db, userId }) => {
    const plan = await getUserPlan(db, userId);
    const [monthly, lines] = await Promise.all([getUsage(db, userId, plan.isPremium), getLineCount(db, userId)]);
    return NextResponse.json({
      success: true,
      data: { monthly, lines: { used: lines, limit: limitsFor(plan.isPremium).lines } },
    });
  });
}

/**
 * Body: { kind: 'scout' | 'game_review', subject }. Call before running a scout or a game review;
 * 402 PREMIUM_REQUIRED when a free user is past this month's limit.
 */
export async function POST(request: NextRequest) {
  return withStudyUser('usage POST', async ({ db, userId }) => {
    const body = (await request.json()) ?? {};
    const subject = normaliseSubject(body.subject);
    if (!isUsageKind(body.kind) || !subject) throw new StudyValidationError('Invalid usage');
    const plan = await getUserPlan(db, userId);
    return NextResponse.json({ success: true, data: await recordUsage(db, userId, body.kind, subject, plan.isPremium) });
  });
}
