import type { Locale } from '@/lib/i18n';
import { COURSE_TEXT_VI, IDEA_VI } from './vi';

/** Added by scripts/library/build.ts after any idea on a node that transposes. */
export const TRANSPOSITION_NOTE = 'Transposes to a position covered in another line of this course.';
const TRANSPOSITION_NOTE_VI = 'Chuyển về một thế cờ đã có ở biến khác trong khoá học này.';

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const IDEAS = new Map(Object.entries(IDEA_VI).map(([en, vi]) => [norm(en), vi]));

/** A course's description and summary in the given language (English when there is no translation). */
export function courseText(
  course: { id: string; description: string; summary: string },
  locale: Locale
): { description: string; summary: string } {
  const vi = locale === 'vi' ? COURSE_TEXT_VI[course.id] : undefined;
  return vi ?? { description: course.description, summary: course.summary };
}

/** One PGN comment in Vietnamese, or null when part of it has no translation. */
export function commentVi(comment: string): string | null {
  let text = norm(comment);
  let tail = '';
  if (text.endsWith(TRANSPOSITION_NOTE)) {
    text = text.slice(0, -TRANSPOSITION_NOTE.length).trim();
    tail = TRANSPOSITION_NOTE_VI;
  }
  const head = text ? IDEAS.get(text) : '';
  if (head === undefined) return null;
  return [head, tail].filter(Boolean).join(' ');
}

/**
 * The course PGN with its comments in the given language. A comment without a translation keeps
 * its English text, so nothing is lost; the library test checks that none is left over.
 */
export function localizeCoursePgn(pgn: string, locale: Locale): string {
  if (locale !== 'vi') return pgn;
  return pgn.replace(/\{([^}]*)\}/g, (whole, body: string) => {
    const vi = commentVi(body);
    return vi === null ? whole : `{ ${vi} }`;
  });
}
