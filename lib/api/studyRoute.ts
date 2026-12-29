import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getD1Database, type D1DatabaseLike } from '@/lib/db/d1';
import { RepertoireNotFoundError, StudyValidationError } from '@/lib/db/studyRepository';
import { PremiumRequiredError, premiumRequiredBody } from '@/lib/billing/errors';
import { DB_OUTAGE_HEADER, isDbOutageError, outageUntil } from '@/lib/db/outage';

type Handler = (ctx: { db: D1DatabaseLike; userId: string }) => Promise<NextResponse>;

function withNoStore(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store, private');
  return response;
}

/**
 * Wraps an /api/study/* handler: 401 without a session, 503 without D1,
 * 400/404 for validation and ownership errors, 402 PREMIUM_REQUIRED for a free-plan limit, 500 (no internal details) otherwise.
 */
export async function withStudyUser(label: string, handler: Handler): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) {
    return withNoStore(NextResponse.json({ error: 'unauthorized' }, { status: 401 }));
  }
  const db = await getD1Database();
  if (!db) {
    const res = NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
    res.headers.set(DB_OUTAGE_HEADER, new Date(Date.now() + 5 * 60_000).toISOString());
    return withNoStore(res);
  }
  try {
    return withNoStore(await handler({ db, userId: user.id }));
  } catch (err) {
    if (err instanceof RepertoireNotFoundError) {
      return withNoStore(
        NextResponse.json({ error: 'repertoire_not_found', repertoireId: err.repertoireId }, { status: 404 })
      );
    }
    if (err instanceof PremiumRequiredError) {
      return withNoStore(NextResponse.json(premiumRequiredBody(err), { status: 402 }));
    }
    if (err instanceof StudyValidationError || err instanceof SyntaxError) {
      return withNoStore(
        NextResponse.json({ error: err instanceof StudyValidationError ? err.message : 'Invalid JSON body' }, { status: 400 })
      );
    }
    if (isDbOutageError(err)) {
      const res = NextResponse.json({ error: 'db_unavailable' }, { status: 503 });
      res.headers.set(DB_OUTAGE_HEADER, new Date(outageUntil(err, Date.now())).toISOString());
      return withNoStore(res);
    }
    console.error(`${label} error:`, err);
    return withNoStore(NextResponse.json({ error: 'Internal error' }, { status: 500 }));
  }
}
