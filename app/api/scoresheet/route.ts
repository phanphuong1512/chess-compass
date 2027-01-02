import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { withStudyUser } from '@/lib/api/studyRoute';
import { getPaymentConfig } from '@/lib/billing/config';
import { limitsApplyTo } from '@/lib/billing/paymentRepository';
import { assertCanScan, recordScan, ScanRateLimitError } from '@/lib/billing/scanRepository';
import { readerRequest, rowsFromReader, SHEET_MODEL, validImages } from '@/lib/scoresheet/reading';

export const dynamic = 'force-dynamic';

interface AiBinding {
  run(model: string, input: unknown): Promise<unknown>;
}

async function getAi(): Promise<AiBinding | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return (env as { AI?: AiBinding }).AI ?? null;
  } catch {
    return null;
  }
}

/**
 * Body: { images: data URLs (1–2) }. Answers { rows }: the text of every cell, as written.
 * The photo is read and dropped; only the fact that a scan happened is stored, and only when it worked.
 */
export async function POST(request: NextRequest) {
  return withStudyUser('scoresheet POST', async ({ db, userId }) => {
    const images = validImages(await request.json());
    if (!images) return NextResponse.json({ error: 'Invalid images' }, { status: 400 });
    try {
      await assertCanScan(db, userId, !(await limitsApplyTo(db, userId, (await getPaymentConfig()).ok)));
    } catch (err) {
      if (err instanceof ScanRateLimitError) return NextResponse.json({ error: err.message }, { status: 429 });
      throw err;
    }
    const ai = await getAi();
    if (!ai) return NextResponse.json({ error: 'reader_unavailable' }, { status: 503 });
    let answer: unknown;
    try {
      answer = await ai.run(SHEET_MODEL, readerRequest(images));
    } catch (err) {
      console.error('scoresheet reader error:', err);
      return NextResponse.json({ error: 'reader_unavailable' }, { status: 503 });
    }
    const rows = rowsFromReader(answer);
    if (!rows) return NextResponse.json({ error: 'unreadable' }, { status: 422 });
    await recordScan(db, userId);
    return NextResponse.json({ success: true, data: { rows } });
  });
}
