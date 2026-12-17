import { tk } from '@/lib/i18n';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get('url')?.trim() || '';

  if (!rawUrl) {
    return NextResponse.json({ error: tk('Missing Lichess study URL') }, { status: 400 });
  }

  // Extract studyId (and optional chapterId) from URLs like:
  // https://lichess.org/study/abcdefgh or https://lichess.org/study/abcdefgh/ijklmnop or bare 8-char ID
  const match = rawUrl.match(/^(?:https?:\/\/)?(?:(?:www\.)?lichess\.org\/study\/)?([A-Za-z0-9]{8})(?:\/([A-Za-z0-9]{8}))?\/?(?:[?#].*)?$/);
  if (!match) {
    return NextResponse.json(
      { error: tk('Invalid Lichess study URL format. Expected https://lichess.org/study/XXXXXXXX') },
      { status: 400 }
    );
  }

  const studyId = match[1];
  const chapterId = match[2];
  const apiUrl = chapterId
    ? `https://lichess.org/api/study/${studyId}/${chapterId}.pgn`
    : `https://lichess.org/api/study/${studyId}.pgn`;

  try {
    const res = await fetch(apiUrl, {
      headers: {
        Accept: 'application/x-chess-pgn, text/plain',
        'User-Agent': 'ChessCompass/1.0',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (res.status === 404 || res.status === 403) {
      return NextResponse.json(
        { error: tk('Study not found or is private. Make sure the Lichess study is Public or Unlisted.') },
        { status: res.status }
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: tk('Lichess could not return the study. Try again later.') },
        { status: res.status }
      );
    }

    const pgn = await res.text();
    return NextResponse.json({ success: true, pgn, studyId, chapterId });
  } catch (err) {
    console.error('Lichess study fetch error:', err);
    return NextResponse.json(
      { error: tk('Could not load the Lichess study.') },
      { status: 502 }
    );
  }
}
