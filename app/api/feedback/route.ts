import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { validateFeedback } from '@/lib/feedback/validate';
import { FeedbackRateLimitError, insertFeedback } from '@/lib/db/feedbackRepository';

export const dynamic = 'force-dynamic';

/** Body: { category: 'bug' | 'idea' | 'other', message: string, page?: string } */
export async function POST(request: NextRequest) {
  return withStudyUser('feedback POST', async ({ db, userId }) => {
    const body = await request.json().catch(() => null);
    const parsed = validateFeedback(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    try {
      await insertFeedback(db, userId, parsed.value);
    } catch (err) {
      if (err instanceof FeedbackRateLimitError) {
        return NextResponse.json({ error: err.message }, { status: 429 });
      }
      throw err;
    }
    return NextResponse.json({ success: true, data: null }, { status: 201 });
  });
}
