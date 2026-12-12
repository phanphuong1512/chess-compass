import type { Locale } from '@/lib/i18n';
import { COURSE_TEXT_VI, COURSE_TITLE_VI, IDEA_VI } from './vi';

/** Added by scripts/library/build.ts after any idea on a node that transposes. */
export const TRANSPOSITION_NOTE = 'Transposes to a position covered in another line of this course.';
const TRANSPOSITION_NOTE_VI = 'Chuyển về một thế cờ đã có ở biến khác trong khoá học này.';

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const IDEAS = new Map(Object.entries(IDEA_VI).map(([en, vi]) => [norm(en), vi]));
const IDEAS_EN = new Map(Object.entries(IDEA_VI).map(([en, vi]) => [norm(vi), en]));

/** A course's description and summary in the given language (English when there is no translation). */
export function courseText(
  course: { id: string; description: string; summary: string },
  locale: Locale
): { description: string; summary: string } {
  const vi = locale === 'vi' ? COURSE_TEXT_VI[course.id] : undefined;
  return vi ?? { description: course.description, summary: course.summary };
}

/**
 * A course title for display. Opening names stay as they are; titles such as "White vs French"
 * are translated. The English title stays the course's identity (repertoire names, family matching).
 */
export function courseTitle(course: { id: string; title: string }, locale: Locale): string {
  return (locale === 'vi' && COURSE_TITLE_VI[course.id]) || course.title;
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

/** One PGN comment in English, or null when part of it is not a translated library note. */
export function commentEn(comment: string): string | null {
  let text = norm(comment);
  let tail = '';
  if (text.endsWith(TRANSPOSITION_NOTE_VI)) {
    text = text.slice(0, -TRANSPOSITION_NOTE_VI.length).trim();
    tail = TRANSPOSITION_NOTE;
  }
  const head = text ? IDEAS_EN.get(text) : '';
  if (head === undefined) return null;
  return [head, tail].filter(Boolean).join(' ');
}

/**
 * Translates a stored library idea comment at render time to the active UI locale (`vi` or `en`),
 * leaving user-written notes unchanged.
 */
export function localizeComment(comment: string | null | undefined, locale: Locale): string | undefined {
  if (!comment) return undefined;
  const translated = locale === 'vi' ? commentVi(comment) : commentEn(comment);
  return translated ?? comment;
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
