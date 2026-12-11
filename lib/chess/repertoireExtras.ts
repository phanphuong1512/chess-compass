import { lookupOpeningByFen } from './openings';
import type { RepertoireLine } from './repertoireTree';

/*
 * Master games and tactics for one repertoire: which opening family it belongs to, which positions
 * to ask the Lichess Masters database about, how to merge the answers, and the per-repertoire
 * progress kept in the browser. Pure apart from the storage helpers, which take a Storage.
 */

export const MASTER_GAMES_MAX = 20;
export const TACTICS_GOAL = 20;
const CACHE_DAYS = 7;

/** "Caro-Kann Defense: Advance Variation, Short Variation" → "Caro-Kann Defense". */
export function openingFamily(name: string): string {
  return name.split(':')[0].trim();
}

/** Lichess puzzle angle for an opening family: "King's Indian Defense" → "Kings_Indian_Defense". */
export function puzzleOpeningKey(family: string): string {
  return family
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’.]/g, '')
    .trim()
    .replace(/\s+/g, '_');
}

/** Accepted puzzle opening keys (the API route validates with this). */
export const PUZZLE_OPENING_KEY = /^[A-Za-z][A-Za-z_-]{2,60}$/;

/** Number of leading moves every line shares. */
function sharedPlies(lines: RepertoireLine[]): number {
  if (lines.length === 0) return 0;
  let n = Math.min(...lines.map((l) => l.moves.length));
  for (let i = 0; i < n; i++) {
    const san = lines[0].moves[i].san;
    if (lines.some((l) => l.moves[i].san !== san)) return i;
  }
  return n;
}

/**
 * The repertoire's opening family: the deepest ECO name on the moves all lines share, else the
 * family most lines reach in their first 16 moves, else null.
 */
export function repertoireFamily(lines: RepertoireLine[]): string | null {
  if (lines.length === 0) return null;
  const shared = sharedPlies(lines);
  let trunk: string | null = null;
  for (const m of lines[0].moves.slice(0, shared)) {
    const o = lookupOpeningByFen(m.toFen);
    if (o) trunk = o.name;
  }
  if (trunk) return openingFamily(trunk);
  const counts = new Map<string, number>();
  for (const l of lines) {
    let hit: string | null = null;
    for (const m of l.moves.slice(0, 16)) {
      const o = lookupOpeningByFen(m.toFen);
      if (o) hit = o.name;
    }
    if (hit) counts.set(openingFamily(hit), (counts.get(openingFamily(hit)) ?? 0) + 1);
  }
  let best: string | null = null;
  for (const [k, v] of counts) if (!best || v > counts.get(best)!) best = k;
  return best;
}

/** FENs to ask the Masters database about: the end of the shared trunk, then each chapter's position. */
export function masterQueryFens(lines: RepertoireLine[], chapterFens: string[]): string[] {
  const out: string[] = [];
  const shared = sharedPlies(lines);
  if (shared > 0) out.push(lines[0].moves[shared - 1].toFen);
  for (const f of chapterFens) if (f && !out.includes(f)) out.push(f);
  return out.slice(0, 8);
}

export interface MasterGameRef {
  id: string;
  white: string;
  black: string;
  whiteRating: number | null;
  blackRating: number | null;
  year: number | null;
  /** '1-0' | '0-1' | '½-½' */
  result: string;
}

/** Reads one `topGames` entry of the Lichess Masters explorer; null when malformed. */
export function parseTopGame(raw: unknown): MasterGameRef | null {
  if (!raw || typeof raw !== 'object') return null;
  const g = raw as Record<string, unknown>;
  const side = (s: unknown) => (s && typeof s === 'object' ? (s as Record<string, unknown>) : {});
  const w = side(g.white);
  const b = side(g.black);
  if (typeof g.id !== 'string' || !/^[A-Za-z0-9]{8}$/.test(g.id)) return null;
  if (typeof w.name !== 'string' || typeof b.name !== 'string') return null;
  return {
    id: g.id,
    white: w.name,
    black: b.name,
    whiteRating: typeof w.rating === 'number' ? w.rating : null,
    blackRating: typeof b.rating === 'number' ? b.rating : null,
    year: typeof g.year === 'number' ? g.year : null,
    result: g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : '½-½',
  };
}

/** Takes games from each position in turn, so every chapter is represented; no duplicates. */
export function mergeRoundRobin(perPosition: MasterGameRef[][], max = MASTER_GAMES_MAX): MasterGameRef[] {
  const seen = new Set<string>();
  const out: MasterGameRef[] = [];
  const longest = Math.max(0, ...perPosition.map((l) => l.length));
  for (let i = 0; i < longest && out.length < max; i++) {
    for (const list of perPosition) {
      const g = list[i];
      if (!g || seen.has(g.id)) continue;
      seen.add(g.id);
      out.push(g);
      if (out.length >= max) break;
    }
  }
  return out;
}

/** Index of the first game move (0-based ply) the repertoire does not contain, or null if it never leaves. */
export function leavesRepertoireAt(
  sans: string[],
  fens: string[],
  prepared: (fen: string) => string[]
): number | null {
  for (let i = 0; i < sans.length; i++) {
    const options = prepared(fens[i]);
    if (!options.includes(sans[i])) return i;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Progress, per repertoire, in this browser.
// ---------------------------------------------------------------------------

export interface ExtrasProgress {
  read: string[];
  solved: string[];
}

const progressKey = (repId: string) => `cc_rep_extras:${repId}`;
const gamesKey = (repId: string) => `cc_rep_masters:${repId}`;

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 500) : []);

export function loadExtrasProgress(store: Pick<Storage, 'getItem'>, repId: string): ExtrasProgress {
  try {
    const raw = JSON.parse(store.getItem(progressKey(repId)) || 'null') as Record<string, unknown> | null;
    return { read: strings(raw?.read), solved: strings(raw?.solved) };
  } catch {
    return { read: [], solved: [] };
  }
}

export function addToProgress(
  store: Pick<Storage, 'getItem' | 'setItem'>,
  repId: string,
  kind: keyof ExtrasProgress,
  id: string
): ExtrasProgress {
  const p = loadExtrasProgress(store, repId);
  if (!p[kind].includes(id)) p[kind] = [...p[kind], id];
  try {
    store.setItem(progressKey(repId), JSON.stringify(p));
  } catch {}
  return p;
}

/** Cached master game list for a repertoire; null when missing, stale, or built from other positions. */
export function loadCachedGames(
  store: Pick<Storage, 'getItem'>,
  repId: string,
  signature: string,
  now = Date.now()
): MasterGameRef[] | null {
  try {
    const raw = JSON.parse(store.getItem(gamesKey(repId)) || 'null') as { at?: number; sig?: string; games?: unknown[] } | null;
    if (!raw || raw.sig !== signature || typeof raw.at !== 'number') return null;
    if (now - raw.at > CACHE_DAYS * 86_400_000) return null;
    const games = (raw.games ?? []).map(parseCached).filter((g): g is MasterGameRef => g !== null);
    return games;
  } catch {
    return null;
  }
}

function parseCached(v: unknown): MasterGameRef | null {
  if (!v || typeof v !== 'object') return null;
  const g = v as Record<string, unknown>;
  if (typeof g.id !== 'string' || typeof g.white !== 'string' || typeof g.black !== 'string') return null;
  return {
    id: g.id,
    white: g.white,
    black: g.black,
    whiteRating: typeof g.whiteRating === 'number' ? g.whiteRating : null,
    blackRating: typeof g.blackRating === 'number' ? g.blackRating : null,
    year: typeof g.year === 'number' ? g.year : null,
    result: typeof g.result === 'string' ? g.result : '½-½',
  };
}

export function saveCachedGames(
  store: Pick<Storage, 'setItem'>,
  repId: string,
  signature: string,
  games: MasterGameRef[],
  now = Date.now()
): void {
  try {
    store.setItem(gamesKey(repId), JSON.stringify({ at: now, sig: signature, games }));
  } catch {}
}
