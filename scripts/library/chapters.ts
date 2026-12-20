import { trackOpenings } from '../../lib/chess/openingPath';
import { nameChapters } from '../../lib/chess/chapterNaming';

/*
 * Chapters of a library course. Shared by build.ts (fresh builds) and rechapter.ts (offline
 * regrouping of the generated PGNs), so the Library lists the same chapters the course shows.
 * Names come from the line's own move order (lib/chess/openingPath.ts), never from the
 * position it ends in.
 */

export const OTHER_LINES = 'Other lines';

export interface ChapterNodeLike {
  ply: number; // half-moves played before this move
  san: string;
  fenAfter: string;
  nag?: string;
  comment?: string;
  reach: number;
  children: ChapterNodeLike[];
  parent: ChapterNodeLike | null;
}

export interface ChapterParams {
  chapterPly: number;
  minChapterLines: number;
}

export function leavesOf<N extends ChapterNodeLike>(n: N, out: N[] = []): N[] {
  if (n.children.length === 0) out.push(n);
  for (const c of n.children) leavesOf(c as N, out);
  return out;
}

export function pathOf<N extends ChapterNodeLike>(n: N): N[] {
  const out: N[] = [];
  for (let x: ChapterNodeLike | null = n; x && x.ply >= 0; x = x.parent) out.unshift(x as N);
  return out;
}

/** Chapter name of every leaf: by the line's move order, merged so that few, clear chapters remain. */
export function nameLeaves<N extends ChapterNodeLike>(
  leaves: N[],
  title: string,
  params: ChapterParams
): Map<N, string> {
  const paths = leaves.map((leaf) => {
    const path = pathOf(leaf);
    return trackOpenings(path.map((n) => ({ toFen: n.fenAfter, san: n.san }))).flatMap((o, i) =>
      o ? [{ ply: path[i].ply, name: o.name }] : []
    );
  });
  const names = nameChapters(paths, {
    fallback: title,
    other: OTHER_LINES,
    minLines: params.minChapterLines,
    chapterPly: params.chapterPly,
    genericTitle: title,
  });
  return new Map(leaves.map((leaf, i) => [leaf, names[i]]));
}

function formatMove(n: ChapterNodeLike, force: boolean): string {
  const num = Math.floor(n.ply / 2) + 1;
  const white = n.ply % 2 === 0;
  const san = n.san + (n.nag ?? '');
  if (white) return `${num}. ${san}`;
  return force ? `${num}... ${san}` : san;
}

function pgnText(start: ChapterNodeLike, include: Set<ChapterNodeLike>): string {
  const out: string[] = [];
  const kidsOf = (n: ChapterNodeLike) => n.children.filter((c) => include.has(c)).sort((a, b) => b.reach - a.reach);
  const ann = (n: ChapterNodeLike) => {
    if (n.comment) out.push(`{ ${n.comment.replace(/[{}]/g, '')} }`);
  };
  const emitLine = (n: ChapterNodeLike, force: boolean) => {
    out.push(formatMove(n, force));
    ann(n);
    const kids = kidsOf(n);
    if (kids.length) emitFrom(kids, !!n.comment);
  };
  const emitFrom = (kids: ChapterNodeLike[], force: boolean) => {
    const [main, ...alts] = kids;
    out.push(formatMove(main, force));
    ann(main);
    for (const a of alts) {
      out.push('(');
      emitLine(a, true);
      out.push(')');
    }
    const next = kidsOf(main);
    if (next.length) emitFrom(next, alts.length > 0 || !!main.comment);
  };
  emitFrom(kidsOf(start), false);
  return out.join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');
}

function wrap(text: string, width = 100): string {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if (line && line.length + w.length + 1 > width) {
      lines.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  return lines.join('\n');
}

/** Groups the course's leaves into named chapters and writes the multi-chapter PGN. */
export function chapterize<N extends ChapterNodeLike>(
  top: N,
  leaves: N[],
  title: string,
  params: ChapterParams
): { pgn: string; chapters: Array<{ name: string; leaves: N[]; reach: number }> } {
  const nameOf = nameLeaves(leaves, title, params);
  const groups = new Map<string, N[]>();
  for (const leaf of leaves) groups.set(nameOf.get(leaf)!, [...(groups.get(nameOf.get(leaf)!) ?? []), leaf]);
  const chapters = [...groups.entries()]
    .map(([name, ls]) => ({ name, leaves: ls, reach: ls.reduce((s, l) => s + l.reach, 0) }))
    .sort((a, b) => Number(a.name === OTHER_LINES) - Number(b.name === OTHER_LINES) || b.reach - a.reach);
  const parts: string[] = [];
  for (const ch of chapters) {
    const include = new Set<ChapterNodeLike>();
    for (const l of ch.leaves) for (const n of pathOf(l)) include.add(n);
    parts.push(
      `[Event "${ch.name.replace(/"/g, "'")}"]\n[Annotator "Chess Compass library"]\n\n${wrap(pgnText(top, include))} *`
    );
  }
  return { pgn: parts.join('\n\n') + '\n', chapters };
}
