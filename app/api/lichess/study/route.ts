import { tk } from '@/lib/i18n';
import { lichessRequestHeaders } from '@/lib/api/lichess';
import { lichessStudyPgnUrl, parseLichessStudyUrl } from '@/lib/api/lichessStudy';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get('url')?.trim() || '';

  if (!rawUrl) {
    return NextResponse.json({ error: tk('Missing Lichess study URL') }, { status: 400 });
  }

  const ref = parseLichessStudyUrl(rawUrl);
  if (!ref) {
    return NextResponse.json(
      { error: tk('Invalid Lichess study URL format. Expected https://lichess.org/study/XXXXXXXX') },
      { status: 400 }
    );
  }

  const apiUrl = lichessStudyPgnUrl(ref);
  const clientToken = request.headers.get('x-lichess-token')?.trim() || '';
  const headers = lichessRequestHeaders({
    Accept: 'application/x-chess-pgn, text/plain',
    ...(clientToken ? { Authorization: `Bearer ${clientToken}` } : {}),
  });

  try {
    const res = await fetch(apiUrl, {
      headers,
      signal: AbortSignal.timeout(20_000),
    });

    if (res.status === 404 || res.status === 403 || res.status === 401) {
      return NextResponse.json(
        { error: tk('Study not found or is private. Make sure the Lichess study is Public or Unlisted.') },
        { status: res.status }
      );
    }

    if (res.status === 429) {
      return NextResponse.json(
        { error: tk('Lichess is rate-limiting requests right now. Wait a moment and try again.') },
        { status: 429 }
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: tk('Lichess could not return the study. Try again later.') },
        { status: res.status }
      );
    }

    const pgn = await res.text();
    if (!pgn.trim()) {
      return NextResponse.json(
        { error: tk('This Lichess study has no moves or chapters to import.') },
        { status: 422 }
      );
    }

    return NextResponse.json({ success: true, pgn, studyId: ref.studyId, chapterId: ref.chapterId });
  } catch (err) {
    console.error('Lichess study fetch error:', err);
    return NextResponse.json(
      { error: tk('Could not load the Lichess study.') },
      { status: 502 }
    );
  }
}
