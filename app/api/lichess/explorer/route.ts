import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const EXPLORER_BASE = 'https://explorer.lichess.ovh';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const fen = searchParams.get('fen');
  const mode = searchParams.get('mode') || 'lichess'; // 'lichess' | 'masters' | 'player'

  if (!fen) {
    return NextResponse.json({ error: 'Missing fen parameter' }, { status: 400 });
  }

  if (fen.length > 120) {
    return NextResponse.json({ error: 'Invalid fen parameter' }, { status: 400 });
  }

  // Token resolution: 1. the user's own token in the 'x-lichess-token' header,
  // 2. the server's LICHESS_API_TOKEN, lent to signed-in users only.
  const clientToken = request.headers.get('x-lichess-token')?.trim() || '';
  let token = clientToken;
  if (!token && process.env.LICHESS_API_TOKEN && (await getCurrentUser())) {
    token = process.env.LICHESS_API_TOKEN;
  }

  // Build target URL
  const targetParams = new URLSearchParams();
  for (const [key, value] of searchParams.entries()) {
    if (key !== 'mode' && key !== 'token' && value.length <= 200) {
      targetParams.set(key, value);
    }
  }

  const endpoint = mode === 'masters' ? 'masters' : mode === 'player' ? 'player' : 'lichess';
  const targetUrl = `${EXPLORER_BASE}/${endpoint}?${targetParams.toString()}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': 'ChessCompass/1.0 (chess-compass)',
  };

  if (token) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  try {
    // No shared server cache: responses may be fetched with a user's own token.
    const upstreamRes = await fetch(targetUrl, {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    });

    if (upstreamRes.status === 401) {
      return NextResponse.json(
        {
          error: 'unauthorized',
          message: 'Lichess Opening Explorer requires a Personal Access Token.',
          hint: 'Generate a free token at https://lichess.org/account/oauth/token with no special scopes.',
        },
        { status: 401 }
      );
    }

    if (!upstreamRes.ok) {
      const errText = await upstreamRes.text().catch(() => '');
      return NextResponse.json(
        { error: `Upstream error ${upstreamRes.status}`, details: errText.slice(0, 300) },
        { status: upstreamRes.status }
      );
    }

    const data = await upstreamRes.json();
    return NextResponse.json(data, {
      // Opening stats barely move: let this browser reuse an answer for 10 minutes, so stepping
      // back and forth through a line does not call the worker again. Private: never shared.
      headers: { 'Cache-Control': 'private, max-age=600', Vary: 'x-lichess-token' },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: 'Network error contacting Lichess Explorer',
      },
      { status: 502 }
    );
  }
}
