import type { FSRSCard } from '@/types/chess';
import { isCardDueForReview } from '@/lib/fsrs/scheduler';
import { fenToNodeId } from './dag';
import { lookupOpeningByFen } from './openings';
import type { LineMove, RepertoireLine } from './repertoireTree';
import { tk } from '@/lib/i18n';

/** Chapter name for lines that fit no named opening; translate it where it is shown. */
export const OTHER_LINES = tk('Other lines');

/*
 * Chapters and sub-variations of a repertoire, the way course sites (ChessAtlas, Chessbook)
 * present them: a chapter is a named opening family, and inside it every point where the
 * opponent (or you) has more than one move starts a sub-variation with its own lines,
 * progress and Review / Learn action. Pure: works on lines + cards, no React.
 */

export type ProgressStatus = 'new' | 'learning' | 'due' | 'mastered';

export interface Progress {
  /** Your moves (positions to learn) in these lines. */
  total: number;
  learned: number;
  due: number;
  status: ProgressStatus;
  percent: number;
}

export interface VariationNode {
  id: string;
  /** The move that starts this variation, numbered: "5...d6". */
  label: string;
  /** Opening name reached inside this variation, below the chapter's: "English Attack". */
  name: string | null;
  /** Moves before the variation, numbered, from move 1. */
  prefix: string;
  /** Moves of the variation until its next branch point, numbered. */
  moves: string;
  fen: string;
  lastMove: [string, string];
  lines: RepertoireLine[];
  /** Leaf node ids, to start training on exactly these lines. */
  leafIds: string[];
  progress: Progress;
  children: VariationNode[];
}

export interface ChapterNode {
  id: string;
  /** Short name, e.g. "Najdorf Variation, English Attack". */
  title: string;
  /** Full opening name with ECO, e.g. "B90 Sicilian Defense: Najdorf Variation, English Attack". */
  subtitle: string;
  /** The moves that define the chapter after the repertoire's common start: "6.Be3 e5". */
  keyMoves: string;
  fen: string;
  lastMove?: [string, string];
  lines: RepertoireLine[];
  leafIds: string[];
  progress: Progress;
  variations: VariationNode[];
}

const CHAPTER_PLY = 16;
const MIN_CHAPTER_LINES = 3;

/** Full-move number from the position before the move (reliable even when FENs lack counters). */
function moveNo(m: LineMove, ply?: number): number {
  if (ply !== undefined) return Math.floor(ply / 2) + 1;
  const n = Number(m.fromFen.split(' ')[5]);
  return Number.isFinite(n) && n > 0 ? n : m.moveNumber;
}

/** Numbered SAN, e.g. "5...d6 6.Be3". `startPly` = plies played before the first move. */
export function formatMoves(moves: LineMove[], startPly?: number): string {
  const out: string[] = [];
  moves.forEach((m, i) => {
    const n = moveNo(m, startPly === undefined ? undefined : startPly + i);
    if (m.isWhite) out.push(`${n}.${m.san}`);
    else if (i === 0) out.push(`${n}...${m.san}`);
    else out.push(m.san);
  });
  return out.join(' ');
}

/** Chapters are systems: "Sicilian Defense: Najdorf Variation, English Attack" → "…: Najdorf Variation". */
export function chapterLevel(name: string): string {
  return name.includes(':') && name.includes(',') ? name.slice(0, name.indexOf(',')).trim() : name;
}

/** The part of `full` below `parent`: ("…Najdorf Variation, English Attack", "…Najdorf Variation") → "English Attack". */
function subName(full: string, parent: string | null): string {
  if (parent && full.startsWith(parent)) {
    const rest = full.slice(parent.length).replace(/^[,:]\s*/, '').trim();
    if (rest) return rest;
  }
  return full.includes(':') ? full.slice(full.indexOf(':') + 1).trim() : full;
}

function parentName(name: string): string | null {
  if (name.includes(',')) return name.slice(0, name.lastIndexOf(',')).trim();
  if (name.includes(':')) return name.slice(0, name.indexOf(':')).trim();
  return null;
}

function progressOf(
  lines: RepertoireLine[],
  color: 'white' | 'black',
  cards: Map<string, FSRSCard>,
  now: number
): Progress {
  const ours = new Set<string>();
  for (const l of lines) for (const m of l.moves) if (m.isWhite === (color === 'white')) ours.add(fenToNodeId(m.toFen));
  let learned = 0;
  let due = 0;
  for (const id of ours) {
    const c = cards.get(id);
    if (!c || c.reps === 0) continue;
    learned++;
    if (isCardDueForReview(c, now)) due++;
  }
  const total = ours.size;
  const status: ProgressStatus =
    learned === 0 ? 'new' : due > 0 ? 'due' : learned >= total ? 'mastered' : 'learning';
  return { total, learned, due, status, percent: total ? Math.round((learned / total) * 100) : 0 };
}

function commonPrefix(lines: RepertoireLine[]): number {
  if (lines.length === 0) return 0;
  let n = Math.min(...lines.map((l) => l.moves.length));
  for (let i = 0; i < n; i++) {
    const san = lines[0].moves[i].san;
    if (lines.some((l) => l.moves[i].san !== san)) {
      n = i;
      break;
    }
  }
  return n;
}

function uciSquares(m: LineMove): [string, string] {
  return [m.uci.slice(0, 2), m.uci.slice(2, 4)];
}

/**
 * A name for a variation whose own moves reach no named position: the first new opening name each
 * line reaches in the next few moves, used only when every line of the group reaches the same one.
 */
function sharedNameAhead(group: RepertoireLine[], from: number, parentOpening: string | null, plies = 4): string | null {
  let shared: string | null = null;
  for (const l of group) {
    let hit: string | null = null;
    for (const m of l.moves.slice(from, from + plies)) {
      const o = lookupOpeningByFen(m.toFen);
      // Only a name more specific than the parent's, so a transposition never renames the branch.
      if (o && o.name !== parentOpening && (!parentOpening || o.name.startsWith(parentOpening))) {
        hit = o.name;
        break;
      }
    }
    if (!hit || (shared && hit !== shared)) return null;
    shared = hit;
  }
  return shared;
}

/** Sub-variations of `lines` that all share their first `depth` moves. */
function variationsAt(
  lines: RepertoireLine[],
  depth: number,
  color: 'white' | 'black',
  cards: Map<string, FSRSCard>,
  now: number,
  parentOpening: string | null
): VariationNode[] {
  const groups = new Map<string, RepertoireLine[]>();
  for (const l of lines) {
    const m = l.moves[depth];
    if (!m) continue;
    const g = groups.get(m.san) ?? [];
    g.push(l);
    groups.set(m.san, g);
  }
  if (groups.size < 2) {
    // No branch here: walk on until lines split (or end).
    const [only] = groups.values();
    if (!only || only.length < 2) return [];
    return variationsAt(only, depth + 1, color, cards, now, parentOpening);
  }
  const out: VariationNode[] = [];
  for (const group of groups.values()) {
    const first = group[0].moves[depth];
    const end = Math.max(depth + 1, commonPrefix(group));
    const startMoves = group[0].moves.slice(0, depth);
    const ownMoves = group[0].moves.slice(depth, end);
    let opening: string | null = null;
    for (const m of ownMoves) {
      const o = lookupOpeningByFen(m.toFen);
      if (o) opening = o.name;
    }
    let named = opening && opening !== parentOpening ? opening : null;
    if (!named) named = sharedNameAhead(group, end, parentOpening);
    out.push({
      id: `${fenToNodeId(first.fromFen)}|${first.san}`,
      label: formatMoves([first], depth),
      name: named ? subName(named, parentOpening) : null,
      prefix: formatMoves(startMoves, 0),
      moves: formatMoves(ownMoves, depth),
      fen: first.toFen,
      lastMove: uciSquares(first),
      lines: group,
      leafIds: group.map((l) => l.leafNodeId),
      progress: progressOf(group, color, cards, now),
      children: group.length > 1 ? variationsAt(group, end, color, cards, now, named ?? parentOpening) : [],
    });
  }
  return out.sort((a, b) => b.lines.length - a.lines.length);
}

/** Groups a repertoire's lines into named chapters with nested sub-variations. */
export function buildChapterTree(
  lines: RepertoireLine[],
  color: 'white' | 'black',
  cards: FSRSCard[],
  now: number = Date.now()
): ChapterNode[] {
  if (lines.length === 0) return [];
  const cardMap = new Map<string, FSRSCard>();
  for (const c of cards) cardMap.set(c.nodeId, c);

  // Name every line by the deepest known opening on it within the first moves.
  const named = new Map<RepertoireLine, { name: string; eco: string }>();
  for (const l of lines) {
    let hit: { name: string; eco: string } = { name: OTHER_LINES, eco: '' };
    l.moves.slice(0, CHAPTER_PLY).forEach((m) => {
      const o = lookupOpeningByFen(m.toFen);
      if (o) hit = { name: chapterLevel(o.name), eco: o.eco };
    });
    named.set(l, hit);
  }
  // Small groups merge into their parent opening name, most specific names first, so
  // "Alapin, Smith-Morra Declined" joins "Alapin" before "Alapin" is judged on its size.
  const specificity = (n: string) => (n.match(/[,:]/g) ?? []).length;
  for (let guard = 0; guard < 50; guard++) {
    const counts = new Map<string, number>();
    for (const v of named.values()) counts.set(v.name, (counts.get(v.name) ?? 0) + 1);
    const small = [...counts.keys()].filter((n) => counts.get(n)! < MIN_CHAPTER_LINES && parentName(n));
    if (small.length === 0) break;
    const depth = Math.max(...small.map(specificity));
    const merge = new Set(small.filter((n) => specificity(n) === depth));
    for (const [l, v] of named) if (merge.has(v.name)) named.set(l, { name: parentName(v.name)!, eco: v.eco });
  }
  // Small chapters with no parent name (transpositions into other openings) share one chapter,
  // as long as real chapters remain.
  {
    const counts = new Map<string, number>();
    for (const v of named.values()) counts.set(v.name, (counts.get(v.name) ?? 0) + 1);
    const small = new Set([...counts.keys()].filter((n) => counts.get(n)! < MIN_CHAPTER_LINES));
    if (small.size >= 2 && small.size < counts.size) {
      for (const [l, v] of named) if (small.has(v.name)) named.set(l, { name: OTHER_LINES, eco: '' });
    }
  }
  const groups = new Map<string, RepertoireLine[]>();
  for (const l of lines) {
    const k = named.get(l)!.name;
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  const root = commonPrefix(lines);

  const chapters: ChapterNode[] = [];
  for (const [name, group] of groups) {
    const shared = commonPrefix(group);
    const key = group[0].moves.slice(Math.min(root, shared), shared);
    const last = group[0].moves[shared - 1];
    const ecos = group.map((l) => named.get(l)!.eco).filter(Boolean).sort();
    const short = name.includes(':') ? name.slice(name.indexOf(':') + 1).trim() : name;
    chapters.push({
      id: `chapter|${name}`,
      title: short,
      subtitle: `${ecos[0] ? `${ecos[0]} ` : ''}${name}`,
      keyMoves: formatMoves(key.slice(-6), shared - Math.min(6, key.length)),
      fen: last ? last.toFen : group[0].moves[0]?.fromFen ?? '',
      lastMove: last ? uciSquares(last) : undefined,
      lines: group,
      leafIds: group.map((l) => l.leafNodeId),
      progress: progressOf(group, color, cardMap, now),
      variations: group.length > 1 ? variationsAt(group, shared, color, cardMap, now, name) : [],
    });
  }
  // Biggest chapters first, keeping the main line families on top.
  return chapters.sort(
    (a, b) => Number(a.title === OTHER_LINES) - Number(b.title === OTHER_LINES) || b.lines.length - a.lines.length
  );
}

/** Total of a variation node and its descendants, for "N sub-variations" toggles. */
export function countVariations(nodes: VariationNode[]): number {
  return nodes.reduce((s, n) => s + 1 + countVariations(n.children), 0);
}
