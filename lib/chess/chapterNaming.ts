import { openingFamily } from './openingPath';

/*
 * Which chapter a line belongs to. One implementation for the app (chapterTree.ts, repertoires
 * the user builds or copies) and the library build (scripts/library/chapters.ts), so a course
 * shows the same chapters in the Library and after it is copied.
 */

/** "Sicilian Defense: Najdorf Variation, English Attack" → "Sicilian Defense: Najdorf Variation". */
export function chapterLevel(name: string): string {
  return name.includes(':') && name.includes(',') ? name.slice(0, name.indexOf(',')).trim() : name;
}

/** "Sicilian Defense: Najdorf Variation" → "Sicilian Defense"; null for a bare family name. */
export function parentName(name: string): string | null {
  if (name.includes(',')) return name.slice(0, name.lastIndexOf(',')).trim();
  if (name.includes(':')) return name.slice(0, name.indexOf(':')).trim();
  return null;
}

export interface NamedPly {
  ply: number;
  name: string;
}

export interface ChapterNamingOptions {
  /** Name for a line that enters no named opening. */
  fallback: string;
  /** Chapter that gathers lines that fit nowhere. */
  other: string;
  /** Chapters under this many lines merge into their parent name. */
  minLines: number;
  /** The chapter name comes from the deepest opening entered before this ply. */
  chapterPly: number;
  /** A name that says nothing about the lines (a course's own title): its lines go to `other`. */
  genericTitle?: string;
}

/**
 * Chapter name for every line, given the openings each line enters (in order, with their ply).
 *
 * - A line takes the deepest opening it enters before `chapterPly`, cut to the variation level;
 *   a line first named later starts from that first name.
 * - Chapters under `minLines` merge into their parent name (most specific first).
 * - A bare family name beside its own variations ("Sicilian Defense" next to "Sicilian Defense:
 *   Najdorf Variation") is "other lines" of a one-family course; in a course that holds several
 *   families it stays, so the lines remain under their own opening and never mix with another's.
 * - Left-over small chapters (even a single one) share `other`, as long as real chapters remain.
 */
export function nameChapters(paths: NamedPly[][], o: ChapterNamingOptions): string[] {
  const names = paths.map((path) => {
    let name = path[0]?.name ?? o.fallback;
    for (const p of path) if (p.ply < o.chapterPly) name = p.name;
    return chapterLevel(name);
  });
  const specificity = (n: string) => (n.match(/[,:]/g) ?? []).length;
  const counts = () => {
    const c = new Map<string, number>();
    for (const n of names) c.set(n, (c.get(n) ?? 0) + 1);
    return c;
  };

  for (let guard = 0; guard < 50; guard++) {
    const c = counts();
    const small = [...c.keys()].filter((n) => c.get(n)! < o.minLines && parentName(n));
    if (small.length === 0) break;
    const depth = Math.max(...small.map(specificity));
    const merge = new Set(small.filter((n) => specificity(n) === depth));
    names.forEach((n, i) => {
      if (merge.has(n)) names[i] = parentName(n)!;
    });
  }

  {
    const all = new Set(names);
    // Only families with a chapter of their own count: a stray transposition is not a second family.
    const sizes = counts();
    const families = new Set(
      [...all].filter((n) => n !== o.other && n !== o.fallback && sizes.get(n)! >= o.minLines).map(openingFamily)
    );
    const generic = new Set(
      [...all].filter(
        (n) =>
          n !== o.other &&
          (n === o.genericTitle ||
            (families.size <= 1 && !n.includes(':') && [...all].some((m) => m.startsWith(`${n}:`))))
      )
    );
    if (generic.size > 0 && generic.size < all.size) {
      names.forEach((n, i) => {
        if (generic.has(n)) names[i] = o.other;
      });
    }
  }

  {
    const c = counts();
    const small = new Set([...c.keys()].filter((n) => n !== o.other && c.get(n)! < o.minLines));
    const hasOther = c.has(o.other);
    // Even a single small chapter goes: a 2-line transposition ("Modern Defense" in a Sicilian
    // course) is not a chapter, and as a family of its own it would make every title long.
    if (small.size >= 1 && small.size + Number(hasOther) < c.size) {
      names.forEach((n, i) => {
        if (small.has(n)) names[i] = o.other;
      });
    }
  }
  return names;
}
