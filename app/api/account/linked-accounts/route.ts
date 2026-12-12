import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import {
  isOnboarded,
  listLinkedAccounts,
  markOnboarded,
  replaceLinkedAccounts,
} from '@/lib/db/linkedAccountsRepository';

export const dynamic = 'force-dynamic';

/** The user's own Chess.com / Lichess accounts and whether they have been through onboarding. */
export async function GET() {
  return withStudyUser('linked-accounts GET', async ({ db, userId }) => {
    const [accounts, onboarded] = await Promise.all([listLinkedAccounts(db, userId), isOnboarded(db, userId)]);
    return NextResponse.json({ success: true, data: { accounts, onboarded } });
  });
}

/**
 * Body: { accounts?: Array<{ platform, username }>, onboarded?: true }.
 * `accounts` replaces the whole list (invalid or duplicate entries are dropped, at most 10 kept);
 * `onboarded: true` records that onboarding was finished or skipped.
 */
export async function PUT(request: NextRequest) {
  return withStudyUser('linked-accounts PUT', async ({ db, userId }) => {
    const body = (await request.json()) as { accounts?: unknown; onboarded?: unknown } | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    }
    if (body.accounts !== undefined && !Array.isArray(body.accounts)) {
      return NextResponse.json({ error: 'accounts must be a list' }, { status: 400 });
    }
    const accounts =
      body.accounts !== undefined
        ? await replaceLinkedAccounts(db, userId, body.accounts)
        : await listLinkedAccounts(db, userId);
    if (body.onboarded === true) await markOnboarded(db, userId);
    return NextResponse.json({ success: true, data: { accounts, onboarded: await isOnboarded(db, userId) } });
  });
}
