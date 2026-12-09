/**
 * Opening explorer: what the user's repertoire, their review history, the move database
 * and the library courses say about one position. Pure functions, no React.
 */
import type { ExplorerResult, FSRSCard } from '@/types/chess';
import { fenToNodeId } from './dag';
import type { RepertoireLine } from './repertoireTree';
import { parseChapterTree, splitPgnIntoChapters, type ParsedMoveNode } from './pgnParser';

export type LineStatus = 'unlearned' | 'clean' | 'shaky' | 'weak';

export interface RepLine {
  line: RepertoireLine;
  repertoireId: string;
  repertoireName: string;
}

export interface LineReview {
  status: LineStatus;
  /** Cards on the line that have been reviewed at least once. */
  learned: number;
  /** Cards on the line. */
  cards: number;
  reps: number;
  lapses: number;
}

/** Pass rate below this (as a share of reviews) marks a line as weak. */
export const WEAK_PASS_RATE = 0.6;

/**
 * Review state of one line from the cards on its positions.
 * Unlearned until every card has been reviewed; then clean (never missed), shaky
 * (missed, but passed 60%+ of reviews) or weak (passed under 60%).
 */
export function reviewLine(
  line: RepertoireLine,
  cardsByNode: Map<string, FSRSCard>,
  /** The repertoire side: only its own moves are drilled, so only their cards count. */
  side?: 'white' | 'black'
): LineReview {
  let cards = 0;
  let learned = 0;
  let reps = 0;
  let lapses = 0;
  const ids = side
    ? line.moves.filter((m) => m.isWhite === (side === 'white')).map((m) => fenToNodeId(m.toFen))
    : line.nodeIds;
  for (const id of ids) {
    const c = cardsByNode.get(id);
    if (!c) continue;
    cards++;
    if (c.reps > 0) learned++;
    reps += c.reps;
    lapses += c.lapses;
  }
  let status: LineStatus = 'unlearned';
  if (cards > 0 && learned === cards) {
    if (lapses === 0) status = 'clean';
    else status = reps > 0 && 1 - lapses / reps >= WEAK_PASS_RATE ? 'shaky' : 'weak';
  }
  return { status, learned, cards, reps, lapses };
}

/** Index of the move played from `nodeId` in the line, or -1 when the line does not leave from there. */
function moveIndexFrom(line: RepertoireLine, nodeId: string): number {
  return line.moves.findIndex((m) => fenToNodeId(m.fromFen) === nodeId);
}

/** Lines that pass through the position (start there, cross it or end on it). */
export function linesThrough(lines: RepLine[], fen: string): RepLine[] {
  const id = fenToNodeId(fen);
  return lines.filter(
    (l) => moveIndexFrom(l.line, id) >= 0 || (l.line.moves.length > 0 && fenToNodeId(l.line.moves[l.line.moves.length - 1].toFen) === id)
  );
}

export interface RepMove {
  san: string;
  uci: string;
  lines: number;
  repertoires: string[];
}

/** The user's moves from this position across their lines, most lines first. */
export function repertoireMovesAt(lines: RepLine[], fen: string): RepMove[] {
  const id = fenToNodeId(fen);
  const map = new Map<string, RepMove>();
  for (const l of lines) {
    const i = moveIndexFrom(l.line, id);
    if (i < 0) continue;
    const m = l.line.moves[i];
    const row = map.get(m.san) ?? { san: m.san, uci: m.uci, lines: 0, repertoires: [] };
    row.lines++;
    if (!row.repertoires.includes(l.repertoireName)) row.repertoires.push(l.repertoireName);
    map.set(m.san, row);
  }
  return [...map.values()].sort((a, b) => b.lines - a.lines);
}

export interface MoveRow {
  san: string;
  uci: string;
  /** Lines of the user's repertoire that play this move here. */
  yourLines: number;
  repertoires: string[];
  /** Database games with this move, and its share of all games here. */
  games: number;
  share: number | null;
  white: number;
  draws: number;
  black: number;
}

/** One table of moves: the user's repertoire moves first, then the database moves. */
export function mergeMoveRows(rep: RepMove[], db: ExplorerResult | null): MoveRow[] {
  const total = db ? db.moves.reduce((s, m) => s + m.white + m.draws + m.black, 0) : 0;
  const dbBySan = new Map((db?.moves ?? []).map((m) => [m.san, m]));
  const rows: MoveRow[] = [];
  const seen = new Set<string>();
  const fromDb = (san: string) => {
    const m = dbBySan.get(san);
    const games = m ? m.white + m.draws + m.black : 0;
    return {
      games,
      share: m && total > 0 ? Math.round((games / total) * 1000) / 10 : null,
      white: m?.white ?? 0,
      draws: m?.draws ?? 0,
      black: m?.black ?? 0,
    };
  };
  for (const r of rep) {
    seen.add(r.san);
    rows.push({ san: r.san, uci: r.uci, yourLines: r.lines, repertoires: r.repertoires, ...fromDb(r.san) });
  }
  for (const m of db?.moves ?? []) {
    if (seen.has(m.san)) continue;
    rows.push({ san: m.san, uci: m.uci, yourLines: 0, repertoires: [], ...fromDb(m.san) });
  }
  return rows;
}

export interface LineTreeNode {
  /** SAN path from the explored position to this node. */
  path: string[];
  san: string;
  lines: number;
  status: Record<LineStatus, number>;
  reps: number;
  lapses: number;
  learned: number;
  cards: number;
  children: LineTreeNode[];
}

const emptyStatus = (): Record<LineStatus, number> => ({ unlearned: 0, clean: 0, shaky: 0, weak: 0 });

/**
 * Tree of the user's lines from the explored position onward, `maxDepth` plies deep.
 * Every node counts the lines through it and their review state.
 */
export function buildLineTree(
  lines: RepLine[],
  fen: string,
  review: (l: RepLine) => LineReview,
  cardsByNode: Map<string, FSRSCard> = new Map(),
  maxDepth = 8,
  /** The repertoire side: only its own positions are counted as cards to learn. */
  side?: 'white' | 'black'
): LineTreeNode {
  const id = fenToNodeId(fen);
  const blank = (path: string[], san: string): LineTreeNode => ({
    path,
    san,
    lines: 0,
    status: emptyStatus(),
    reps: 0,
    lapses: 0,
    learned: 0,
    cards: 0,
    children: [],
  });
  const root = blank([], '');
  // Positions under each branch, counted once even when many lines share them.
  const positions = new Map<LineTreeNode, Set<string>>();
  const add = (node: LineTreeNode, r: LineReview, ids: string[]) => {
    node.lines++;
    node.status[r.status]++;
    const set = positions.get(node) ?? new Set<string>();
    ids.forEach((x) => set.add(x));
    positions.set(node, set);
  };
  for (const l of lines) {
    const start = moveIndexFrom(l.line, id);
    if (start < 0) continue;
    const r = review(l);
    const ids = l.line.moves
      .slice(start)
      .filter((m) => !side || m.isWhite === (side === 'white'))
      .map((m) => fenToNodeId(m.toFen));
    add(root, r, ids);
    let node = root;
    for (const m of l.line.moves.slice(start, start + maxDepth)) {
      let child = node.children.find((c) => c.san === m.san);
      if (!child) {
        child = blank([...node.path, m.san], m.san);
        node.children.push(child);
      }
      add(child, r, ids);
      node = child;
    }
  }
  for (const [node, set] of positions) {
    for (const nid of set) {
      const c = cardsByNode.get(nid);
      if (!c) continue;
      node.cards++;
      if (c.reps > 0) node.learned++;
      node.reps += c.reps;
      node.lapses += c.lapses;
    }
  }
  const sort = (n: LineTreeNode) => {
    n.children.sort((a, b) => b.lines - a.lines);
    n.children.forEach(sort);
  };
  sort(root);
  return root;
}

/** The status that best describes a group of lines: any weak line wins, then shaky, clean, unlearned. */
export function dominantStatus(s: Record<LineStatus, number>): LineStatus {
  if (s.weak > 0) return 'weak';
  if (s.shaky > 0) return 'shaky';
  if (s.clean > 0 && s.unlearned === 0) return 'clean';
  if (s.clean > 0) return s.clean >= s.unlearned ? 'clean' : 'unlearned';
  return 'unlearned';
}

export interface CourseSource {
  id: string;
  title: string;
  color: 'white' | 'black';
  pgn: string;
}

export interface CourseHit {
  id: string;
  title: string;
  color: 'white' | 'black';
  /** Lines of the course that pass through this position. */
  lines: number;
  /** Moves the course plays from here, most chapters first. */
  next: Array<{ san: string; lines: number }>;
}

interface CourseIndexEntry {
  lines: number;
  next: Map<string, number>;
}

const indexCache = new Map<string, Map<string, CourseIndexEntry>>();

/** Per position of a course: how many of its lines pass through, and which moves they play next. */
function courseIndex(c: CourseSource): Map<string, CourseIndexEntry> {
  const key = `${c.id}:${c.pgn.length}`;
  const hit = indexCache.get(key);
  if (hit) return hit;
  const index = new Map<string, CourseIndexEntry>();
  const entry = (id: string) => {
    let e = index.get(id);
    if (!e) {
      e = { lines: 0, next: new Map() };
      index.set(id, e);
    }
    return e;
  };
  // Lines are distinct move sequences: a line repeated in two chapters counts once.
  const seen = new Set<string>();
  for (const ch of splitPgnIntoChapters(c.pgn)) {
    let nodes: ParsedMoveNode[];
    try {
      nodes = parseChapterTree(ch.body).allNodes;
    } catch {
      continue;
    }
    const byId = new Map(nodes.map((n) => [n.id, n]));
    for (const leaf of nodes.filter((n) => n.children.length === 0)) {
      const path: ParsedMoveNode[] = [];
      for (let n: ParsedMoveNode | undefined = leaf; n; n = n.parentId ? byId.get(n.parentId) : undefined) path.unshift(n);
      const sig = path.map((n) => n.san).join(' ');
      if (seen.has(sig)) continue;
      seen.add(sig);
      const touched = new Set<string>();
      for (const n of path) {
        const before = fenToNodeId(n.fenBefore);
        const after = fenToNodeId(n.fenAfter);
        const e = entry(before);
        if (!touched.has(before)) {
          e.lines++;
          touched.add(before);
        }
        e.next.set(n.san, (e.next.get(n.san) ?? 0) + 1);
        if (!touched.has(after)) {
          entry(after).lines++;
          touched.add(after);
        }
      }
    }
  }
  indexCache.set(key, index);
  return index;
}

/** Library courses that reach the position, with the number of lines through it and their next moves. */
export function coursesAt(courses: CourseSource[], fen: string): CourseHit[] {
  const id = fenToNodeId(fen);
  const hits: CourseHit[] = [];
  for (const c of courses) {
    const e = courseIndex(c).get(id);
    if (!e || e.lines === 0) continue;
    hits.push({
      id: c.id,
      title: c.title,
      color: c.color,
      lines: e.lines,
      next: [...e.next.entries()].map(([san, n]) => ({ san, lines: n })).sort((a, b) => b.lines - a.lines),
    });
  }
  return hits.sort((a, b) => b.lines - a.lines);
}
