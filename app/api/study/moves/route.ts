import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import { deleteEdges, getGraph, recordMoves, updateEdges } from '@/lib/db/studyRepository';
import { limitsApplyTo } from '@/lib/billing/paymentRepository';
import { getPaymentConfig } from '@/lib/billing/config';
import { limitsFor } from '@/lib/billing/plans';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withStudyUser('study moves GET', async ({ db, userId }) => {
    const repertoireId = request.nextUrl.searchParams.get('repertoireId');
    return NextResponse.json({ success: true, data: await getGraph(db, userId, repertoireId) });
  });
}

/** Body: a single move `{ fromFen, toFen, san, repertoireId, annotation?, initialLearned? }`
 *  or a batch `{ moves: [...], repertoireId, initialLearned? }`. Moves must be legal. */
export async function POST(request: NextRequest) {
  return withStudyUser('study moves POST', async ({ db, userId }) => {
    const body = (await request.json()) ?? {};
    const initialLearned = Boolean(body.initialLearned);
    // Free plan: line cap checked on the server; Premium has none, and none applies before payments open.
    const limited = await limitsApplyTo(db, userId, (await getPaymentConfig()).ok);
    const lineLimit = limitsFor(!limited).lines;

    if (Array.isArray(body.moves)) {
      const saved = await recordMoves(db, userId, body.repertoireId, body.moves, { initialLearned, lineLimit });
      return NextResponse.json({ success: true, count: saved.length });
    }

    const [edge] = await recordMoves(db, userId, body.repertoireId, [body], { initialLearned, lineLimit });
    return NextResponse.json({
      success: true,
      data: {
        node: { id: edge?.toNodeId, fen: body.toFen, comments: '', annotations: [] },
        edge: edge ?? null,
      },
    });
  });
}

export async function PATCH(request: NextRequest) {
  return withStudyUser('study moves PATCH', async ({ db, userId }) => {
    const body = (await request.json()) ?? {};
    const updates = Array.isArray(body.updates) ? body.updates : [body];
    await updateEdges(db, userId, updates);
    return NextResponse.json({ success: true });
  });
}

export async function DELETE(request: NextRequest) {
  return withStudyUser('study moves DELETE', async ({ db, userId }) => {
    const body = (await request.json()) ?? {};
    const deletedCount = await deleteEdges(db, userId, body.repertoireId, body.edges);
    return NextResponse.json({ success: true, deletedCount });
  });
}
