import type { LibraryCatalogEntry } from './types';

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
