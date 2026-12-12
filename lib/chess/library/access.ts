import type { LibraryCatalogEntry } from './types';

export type LibrarySectionId = 'popular' | 'white-e4' | 'white-other' | 'black-e4' | 'black-other';

export interface LibrarySection<T> {
  id: LibrarySectionId;
  courses: T[];
}

export type OpeningGroup = 'open' | 'semi-open' | 'closed' | 'flank';
export type CourseDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface LibraryFilterState {
  side: 'all' | 'white' | 'black';
  difficulty: 'all' | CourseDifficulty;
  group: 'all' | OpeningGroup;
  query: string;
}

const COURSE_DIFFICULTY: Record<string, CourseDifficulty> = {
  course_italian: 'beginner',
  course_vienna: 'beginner',
  course_caro_kann: 'beginner',
  course_queens_gambit: 'beginner',
  course_english: 'intermediate',
  course_nimzo_indian: 'intermediate',
  course_sicilian_classical: 'advanced',
  course_catalan: 'advanced',
  course_kings_indian: 'advanced',
};

/** Opening family group derived from the defining first moves (Open, Semi-open, Closed, Flank). */
export function openingGroupOf(course: Pick<LibraryCatalogEntry, 'firstMoves'>): OpeningGroup {
  const [first, second] = course.firstMoves;
  if (first === 'e4') {
    return !second || second === 'e5' ? 'open' : 'semi-open';
  }
  if (first === 'd4') return 'closed';
  return 'flank';
}

/** Course difficulty tier for filtering and the 1–3 diamond indicator on course tiles. */
export function difficultyOf(course: Pick<LibraryCatalogEntry, 'id' | 'lines' | 'maxDepth'>): CourseDifficulty {
  const mapped = COURSE_DIFFICULTY[course.id];
  if (mapped) return mapped;
  if (course.lines >= 150 || course.maxDepth >= 14) return 'advanced';
  if (course.lines >= 90 || course.maxDepth >= 11) return 'intermediate';
  return 'beginner';
}

export function difficultyLevel(d: CourseDifficulty): 1 | 2 | 3 {
  return d === 'advanced' ? 3 : d === 'intermediate' ? 2 : 1;
}

/** Filter catalog courses across side, difficulty, opening group, and free-text query. */
export function filterLibraryCourses<
  T extends Pick<
    LibraryCatalogEntry,
    'id' | 'title' | 'color' | 'moves' | 'firstMoves' | 'description' | 'lines' | 'maxDepth' | 'chapters'
  >,
>(
  courses: T[],
  filters: LibraryFilterState,
  textFor?: (course: T) => { description: string }
): T[] {
  const q = filters.query.trim().toLowerCase();
  return courses.filter((c) => {
    if (filters.side !== 'all' && c.color !== filters.side) return false;
    if (filters.difficulty !== 'all' && difficultyOf(c) !== filters.difficulty) return false;
    if (filters.group !== 'all' && openingGroupOf(c) !== filters.group) return false;
    if (!q) return true;
    const desc = (textFor ? textFor(c).description : c.description).toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      desc.includes(q) ||
      c.moves.toLowerCase().includes(q) ||
      c.chapters.some((ch) => ch.name.toLowerCase().includes(q))
    );
  });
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
