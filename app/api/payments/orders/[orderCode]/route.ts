import { NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { getOrderStatus } from '@/lib/billing/paymentRepository';

export const dynamic = 'force-dynamic';

/** The order's status, for its owner only (404 for anyone else). */
export async function GET(_request: Request, { params }: { params: Promise<{ orderCode: string }> }) {
  const { orderCode } = await params;
  return withStudyUser('payments order GET', async ({ db, userId }) => {
    const status = await getOrderStatus(db, userId, orderCode);
    if (!status) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    return NextResponse.json({ success: true, data: status });
  });
}
