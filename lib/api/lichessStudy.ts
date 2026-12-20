/**
 * Lichess study URL parsing and PGN endpoint builder.
 * Supports standard study URLs, chapter URLs, .pgn export URLs, /api/study URLs,
 * and bare 8-character study IDs (with optional 8-character chapter ID).
 */

export interface LichessStudyRef {
  studyId: string;
  chapterId?: string;
}

const STUDY_URL_RE =
  /^(?:https?:\/\/)?(?:(?:www\.)?lichess\.org\/(?:api\/)?study\/)?([A-Za-z0-9]{8})(?:\/([A-Za-z0-9]{8}))?(?:\.pgn)?\/?(?:[?#].*)?$/;

export function parseLichessStudyUrl(rawUrl: string): LichessStudyRef | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const match = trimmed.match(STUDY_URL_RE);
  if (!match) return null;
  return {
    studyId: match[1],
    ...(match[2] ? { chapterId: match[2] } : {}),
  };
}

export function lichessStudyPgnUrl(ref: LichessStudyRef): string {
  return ref.chapterId
    ? `https://lichess.org/api/study/${ref.studyId}/${ref.chapterId}.pgn`
    : `https://lichess.org/api/study/${ref.studyId}.pgn`;
}
