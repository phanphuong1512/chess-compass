import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import {
  deleteEdges,
  getGraph,
  getStudyRev,
  listCardsPage,
  listEdgesPage,
  recordMoves,
  updateEdges,
  type RevOut,
} from '@/lib/db/studyRepository';

export const dynamic = 'force-dynamic';

/**
 * - `?rev=N`: the graph revision, and whether it is still N (the app then keeps its copy).
 * - `?part=edges&repertoireId=…&after=<id>`: one page of moves with their positions.
 * - `?part=cards&after=<card id>`: one page of cards.
 * - no parameter (older clients) or `?repertoireId=…`: the whole graph at once.
 */
export async function GET(request: NextRequest) {
  return withStudyUser('study moves GET', async ({ db, userId }) => {
    const params = request.nextUrl.searchParams;
    const part = params.get('part');
    if (part === 'edges') {
      return NextResponse.json({
        success: true,
        data: await listEdgesPage(db, userId, params.get('repertoireId'), params.get('after'), params.get('limit')),
      });
    }
    if (part === 'cards') {
      return NextResponse.json({ success: true, data: await listCardsPage(db, userId, params.get('after'), params.get('limit')) });
    }
    if (params.has('rev')) {
      const rev = await getStudyRev(db, userId);
      return NextResponse.json({ success: true, data: { rev, unchanged: String(rev) === params.get('rev') } });
    }
    return NextResponse.json({ success: true, data: await getGraph(db, userId, params.get('repertoireId')) });
  });
}

/** Body: a single move `{ fromFen, toFen, san, repertoireId, annotation?, initialLearned? }`
 *  or a batch `{ moves: [...], repertoireId, initialLearned? }`. Moves must be legal. */
export async function POST(request: NextRequest) {
  return withStudyUser('study moves POST', async ({ db, userId }) => {
    const body = (await request.json()) ?? {};
    const initialLearned = Boolean(body.initialLearned);

    if (Array.isArray(body.moves)) {
      const rev: RevOut = {};
      const saved = await recordMoves(db, userId, body.repertoireId, body.moves, { initialLearned, returnEdges: false, rev });
      return NextResponse.json({ success: true, count: saved.length, rev: rev.value });
    }

    const rev: RevOut = {};
    const [edge] = await recordMoves(db, userId, body.repertoireId, [body], { initialLearned, rev });
    return NextResponse.json({
      success: true,
      rev: rev.value,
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
    const rev: RevOut = {};
    await updateEdges(db, userId, updates, rev);
    return NextResponse.json({ success: true, rev: rev.value });
  });
}

export async function DELETE(request: NextRequest) {
  return withStudyUser('study moves DELETE', async ({ db, userId }) => {
    const body = (await request.json()) ?? {};
    const rev: RevOut = {};
    const deletedCount = await deleteEdges(db, userId, body.repertoireId, body.edges, rev);
    return NextResponse.json({ success: true, deletedCount, rev: rev.value });
  });
}
