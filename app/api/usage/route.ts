import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { limitsApplyTo } from '@/lib/billing/paymentRepository';
import { getPaymentConfig } from '@/lib/billing/config';
import { getLineCount, getUsage, isUsageKind, normaliseSubject, recordUsage } from '@/lib/billing/usageRepository';
import { limitsFor } from '@/lib/billing/plans';
import { StudyValidationError } from '@/lib/db/studyRepository';

export const dynamic = 'force-dynamic';

/** This month's counted uses and limits, plus the repertoire line count against its cap. */
export async function GET() {
  return withStudyUser('usage GET', async ({ db, userId }) => {
    const unlimited = !(await limitsApplyTo(db, userId, (await getPaymentConfig()).ok));
    const [monthly, lines] = await Promise.all([getUsage(db, userId, unlimited), getLineCount(db, userId)]);
    return NextResponse.json({
      success: true,
      data: { monthly, lines: { used: lines, limit: limitsFor(unlimited).lines } },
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
    const unlimited = !(await limitsApplyTo(db, userId, (await getPaymentConfig()).ok));
    return NextResponse.json({ success: true, data: await recordUsage(db, userId, body.kind, subject, unlimited) });
  });
}
