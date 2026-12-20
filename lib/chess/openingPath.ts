import { lookupOpeningByFen } from './openings';

/*
 * Names a line by the way it starts, not by the position it ends in.
 *
 * The ECO book is a graph of positions, so a position that several move orders reach carries one
 * name whichever way it was reached: a Slav (1.d4 d5 2.c4 c6 3.Nf3 e6) lands on "English Opening:
 * Agincourt Defense", and 5.Bg5 ... 8.Rd1 on "Queen's Gambit Declined: Orthodox Defense". Naming by
 * position alone told learners of a Slav that they were studying something else.
 *
 * The first specific opening a line enters fixes its family. Later names count only inside that
 * family (Slav -> Semi-Slav -> Czech Variation); a name of another family is a transposition and
 * never renames the line. Generic names (Queen's Pawn Game, Réti ...) fix nothing and give way to
 * the first specific one, so 1.Nf3 d5 2.d4 ... can still become a Queen's Gambit Declined.
 */

export interface PathOpening {
  eco: string;
  name: string;
}

export interface PathMove {
  toFen: string;
  /** Needed to tell which side's first move started the line; optional for position-only callers. */
  san?: string;
}

/**
 * Openings that only say how the game started. Any specific name may replace them, and they never
 * count as a transposition. Whole families, or (bare) the family name alone.
 */
const GENERIC_FAMILIES = new Set([
  'starting position',
  "queen's pawn game",
  "king's pawn game",
  "king's knight opening",
  'indian defense',
  'zukertort opening',
  'réti opening',
  'reti opening',
  "van 't kruijs opening",
]);
const GENERIC_WHEN_BARE = new Set(["queen's gambit", 'english opening']);

export const isGenericOpening = (name: string) => {
  const n = name.trim().toLowerCase();
  return GENERIC_WHEN_BARE.has(n) || GENERIC_FAMILIES.has(n.split(':')[0].trim());
};

/** Family of a name: the text before ":" with the Semi- prefix folded into its parent. */
export function openingFamily(name: string): string {
  return name.split(':')[0].trim().replace(/^semi-/i, '').toLowerCase();
}

function sameFamily(a: string, b: string): boolean {
  const fa = openingFamily(a);
  const fb = openingFamily(b);
  return fa === fb || fb.startsWith(`${fa} `) || fa.startsWith(`${fb} `);
}

/**
 * Openings defined by one first move. The ECO book also gives their names to positions other move
 * orders reach ("English Opening: Agincourt Defense" after 1.Nf3 d5 2.c4 e6, "Van Geet Opening"
 * after 1.e4 e6 2.Nc3 d5, "Scandinavian Defense" after 1.e4 c6 2.c4 d5 3.exd5). They name a line
 * only when it began with that move: White's first move, or Black's reply to 1.e4.
 */
const FIRST_MOVE_FAMILIES: Record<string, { ply: number; san: string }> = {
  'english opening': { ply: 0, san: 'c4' },
  'van geet opening': { ply: 0, san: 'Nc3' },
  'mieses opening': { ply: 0, san: 'd3' },
  'hungarian opening': { ply: 0, san: 'g3' },
  'nimzo-larsen attack': { ply: 0, san: 'b3' },
  'bird opening': { ply: 0, san: 'f4' },
  'polish opening': { ply: 0, san: 'b4' },
  'grob opening': { ply: 0, san: 'g4' },
  'scandinavian defense': { ply: 1, san: 'd5' },
  'nimzowitsch defense': { ply: 1, san: 'Nc6' },
  'caro-kann defense': { ply: 1, san: 'c6' },
  'french defense': { ply: 1, san: 'e6' },
  'sicilian defense': { ply: 1, san: 'c5' },
  'alekhine defense': { ply: 1, san: 'Nf6' },
};

/** Defenses whose first move settles the line for good: once played, no other family names it. */
const SETTLED_BY_FIRST_MOVE = new Set([
  'sicilian defense',
  'french defense',
  'caro-kann defense',
  'scandinavian defense',
  'alekhine defense',
]);

function isForeignFirstMove(name: string, moves: ReadonlyArray<PathMove>): boolean {
  const owner = FIRST_MOVE_FAMILIES[openingFamily(name)];
  if (!owner || !moves[0]?.san) return false;
  // Defenses are only told apart after 1.e4: 1.d4 d5 2.e4 e6 is a French by any name.
  if (owner.ply === 1 && moves[0].san !== 'e4') return false;
  const played = moves[owner.ply]?.san;
  return played !== undefined && played !== owner.san;
}

/**
 * One entry per move of the line: the opening that move newly enters, or null when it enters
 * none (or only a transposition into another family, see `transpositionNotes`).
 */
export function trackOpenings(moves: ReadonlyArray<PathMove>): Array<PathOpening | null> {
  // Chapter trees and lessons ask for the same line many times; a line's moves never change.
  const cached = trackCache.get(moves);
  if (cached) return cached;
  const out: Array<PathOpening | null> = [];
  let current: PathOpening | null = null;
  moves.forEach((m, i) => {
    const hit = lookupOpeningByFen(m.toFen);
    let accepted: PathOpening | null = null;
    if (hit && hit.name !== current?.name && !isForeignFirstMove(hit.name, moves)) {
      if (!current || isGenericOpening(current.name)) {
        accepted = hit;
      } else if (
        !isGenericOpening(hit.name) &&
        (sameFamily(current.name, hit.name) || (i < 6 && !SETTLED_BY_FIRST_MOVE.has(openingFamily(current.name))))
      ) {
        accepted = hit;
      }
    }
    if (accepted) {
      current = accepted;
    }
    out.push(accepted);
  });
  trackCache.set(moves, out);
  return out;
}

const trackCache = new WeakMap<ReadonlyArray<PathMove>, Array<PathOpening | null>>();

/** The opening `next` enters when played after `path`, or null when it enters none of its own. */
export function openingAfterMove(path: ReadonlyArray<PathMove>, next: PathMove): PathOpening | null {
  const tracked = trackOpenings([...path, next]);
  return tracked[tracked.length - 1];
}

/** The line's name: the last opening it entered, or null when it entered none. */
export function pathOpening(moves: ReadonlyArray<PathMove>): PathOpening | null {
  const tracked = trackOpenings(moves);
  for (let i = tracked.length - 1; i >= 0; i--) if (tracked[i]) return tracked[i];
  return null;
}

/**
 * Per move: the name of another opening family whose position the line transposes into at that
 * move, once per opening. Null elsewhere. Used for a note only; it never renames the line.
 */
export function transpositionNotes(moves: ReadonlyArray<PathMove>): Array<string | null> {
  const tracked = trackOpenings(moves);
  const out: Array<string | null> = [];
  let current: PathOpening | null = null;
  let noted: string | null = null;
  moves.forEach((m, i) => {
    if (tracked[i]) current = tracked[i];
    const hit = lookupOpeningByFen(m.toFen);
    let note: string | null = null;
    if (
      current &&
      hit &&
      !isGenericOpening(current.name) &&
      !isGenericOpening(hit.name) &&
      !isForeignFirstMove(hit.name, moves) &&
      !sameFamily(current.name, hit.name) &&
      hit.name !== noted
    ) {
      note = hit.name;
      noted = hit.name;
    }
    out.push(note);
  });
  return out;
}
