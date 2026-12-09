import type { ChessColor } from '@/types/chess';
import type { LibraryCatalogEntry } from './library/types';
import { LIBRARY_CATALOG, LIBRARY_LOADERS } from './library/generated/catalog';

/**
 * Library courses. Figures come from the generated catalogue; the PGN of a course is loaded
 * on demand with loadCoursePgn so the pages that list courses stay small.
 * Courses are built by scripts/library/build.ts from the Lichess Masters database.
 */
export interface LibraryCourse extends LibraryCatalogEntry {
  color: ChessColor;
}

/** Courses in display order: White first, then by size. */
export const MASTER_COURSES: LibraryCourse[] = [...LIBRARY_CATALOG].sort(
  (a, b) => (a.color === b.color ? b.lines - a.lines : a.color === 'white' ? -1 : 1)
);

const pgnCache = new Map<string, Promise<string>>();

export function loadCoursePgn(id: string): Promise<string> {
  const loader = LIBRARY_LOADERS[id];
  if (!loader) return Promise.reject(new Error(`Unknown course ${id}`));
  let p = pgnCache.get(id);
  if (!p) {
    p = loader();
    pgnCache.set(id, p);
    p.catch(() => pgnCache.delete(id));
  }
  return p;
}

/** Every course with its PGN, for views that search all courses (the Explorer). */
export async function loadAllCourses(): Promise<Array<LibraryCourse & { pgn: string }>> {
  return Promise.all(MASTER_COURSES.map(async (c) => ({ ...c, pgn: await loadCoursePgn(c.id) })));
}
