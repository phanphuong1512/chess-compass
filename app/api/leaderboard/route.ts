import { tk } from '@/lib/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { withStudyUser } from '@/lib/api/studyRoute';
import {
  getLeaderboard,
  getMyIdentity,
  LeaderboardNameError,
  loadBoard,
  type BoardLoader,
  setAvatarChoice,
  setLeaderboardName,
} from '@/lib/db/leaderboardRepository';
import { parseLeaderboardPeriod, periodStart } from '@/lib/progress/xp';
import { cached } from '@/lib/server/sharedCache';

export const dynamic = 'force-dynamic';

/**
 * The shared part of the board scans every player's review logs; it is rebuilt at most every
 * ten minutes per colo. Each caller's own row is still read fresh (getLeaderboard).
 */
const BOARD_TTL_MS = 10 * 60_000;
const cachedBoard: BoardLoader = (db, now, period) =>
  cached(`leaderboard:v1:${period}:${periodStart(period, now)}:${Math.floor(now / BOARD_TTL_MS)}`, BOARD_TTL_MS, () =>
    loadBoard(db, now, period)
  );

/** ?period=week|month|all picks the ranking window (default week). ?me=1 returns only the caller's own row: name, avatar, XP, level, streak and weekly rank (account card, profile, settings). */
export async function GET(request: NextRequest) {
  return withStudyUser('leaderboard GET', async ({ db, userId }) => {
    if (request.nextUrl.searchParams.get('me')) {
      const [identity, { me }] = await Promise.all([getMyIdentity(db, userId), getLeaderboard(db, userId, Date.now(), 'week', cachedBoard)]);
      return NextResponse.json(
        { success: true, data: { ...me, ...(identity ?? {}) } },
        { headers: { 'Cache-Control': 'private, max-age=60' } }
      );
    }
    return NextResponse.json(
      { success: true, data: await getLeaderboard(db, userId, Date.now(), parseLeaderboardPeriod(request.nextUrl.searchParams.get('period')), cachedBoard) },
      { headers: { 'Cache-Control': 'private, max-age=30' } }
    );
  });
}

/**
 * Body: { name?: string, avatar?: string }. name: 2-30 characters, unique; "" goes back to the
 * Google name. avatar: "google" or an animal id.
 */
export async function PUT(request: NextRequest) {
  return withStudyUser('leaderboard PUT', async ({ db, userId }) => {
    const body = (await request.json().catch(() => null)) as { name?: unknown; avatar?: unknown } | null;
    if (!body || (body.name === undefined && body.avatar === undefined)) {
      return NextResponse.json({ error: tk('Nothing to change') }, { status: 400 });
    }
    if (body.name !== undefined && body.name !== null && typeof body.name !== 'string') {
      return NextResponse.json({ error: tk('Missing name') }, { status: 400 });
    }
    try {
      if (body.avatar !== undefined) await setAvatarChoice(db, userId, body.avatar);
      if (body.name !== undefined) await setLeaderboardName(db, userId, body.name);
      return NextResponse.json({ success: true, data: await getMyIdentity(db, userId) });
    } catch (err) {
      if (err instanceof LeaderboardNameError) return NextResponse.json({ error: err.message }, { status: 400 });
      throw err;
    }
  });
}
