import type { LibraryCatalogEntry } from './types';

/**
 * Library access on the free plan: the first chapters of each course are open, the rest need
 * Premium. Pure functions so the gate is the same in the list, the detail page and the copy.
 */
export const FREE_CHAPTERS = 3;

export interface ChapterAccess {
  name: string;
  lines: number;
  /** 1-based position in the course. */
  index: number;
  free: boolean;
}

export function chapterAccess(course: Pick<LibraryCatalogEntry, 'chapters'>): ChapterAccess[] {
  return course.chapters.map((ch, i) => ({ ...ch, index: i + 1, free: i < FREE_CHAPTERS }));
}

export function freeChapterNames(course: Pick<LibraryCatalogEntry, 'chapters'>): Set<string> {
  return new Set(chapterAccess(course).filter((c) => c.free).map((c) => c.name));
}

/** Lines a free user gets when copying the course. */
export function freeLineCount(course: Pick<LibraryCatalogEntry, 'chapters'>): number {
  return chapterAccess(course).reduce((s, c) => s + (c.free ? c.lines : 0), 0);
}

/**
 * Keeps the PGN games whose [Event] header names an allowed chapter. Each course chapter is one
 * game, so this drops whole chapters and never cuts a line in half.
 */
export function filterPgnByChapters(pgn: string, allowed: Set<string>): string {
  const games = pgn.split(/(?=^\[Event ")/m).filter((g) => g.trim());
  return games
    .filter((g) => {
      const m = /^\[Event "((?:[^"\\]|\\.)*)"\]/m.exec(g);
      return m ? allowed.has(m[1].replace(/\\(.)/g, '$1')) : false;
    })
    .map((g) => g.trimEnd())
    .join('\n\n');
}

export type LibrarySectionId = 'popular' | 'white-e4' | 'white-other' | 'black-e4' | 'black-other';

export interface LibrarySection<T> {
  id: LibrarySectionId;
  courses: T[];
}

/**
 * Rows of the library: the most played courses first, then each side split by the first move
 * (1.e4 against everything else). A course sits in its own side's row only.
 */
export function librarySections<T extends Pick<LibraryCatalogEntry, 'color' | 'firstMoves' | 'masterGames'>>(
  courses: T[],
  popular = 6
): LibrarySection<T>[] {
  const byGames = [...courses].sort((a, b) => b.masterGames - a.masterGames);
  const e4 = (c: T) => c.firstMoves[0] === 'e4';
  const rows: LibrarySection<T>[] = [
    { id: 'popular', courses: byGames.slice(0, popular) },
    { id: 'white-e4', courses: byGames.filter((c) => c.color === 'white' && e4(c)) },
    { id: 'white-other', courses: byGames.filter((c) => c.color === 'white' && !e4(c)) },
    { id: 'black-e4', courses: byGames.filter((c) => c.color === 'black' && e4(c)) },
    { id: 'black-other', courses: byGames.filter((c) => c.color === 'black' && !e4(c)) },
  ];
  return rows.filter((r) => r.courses.length > 0);
}
