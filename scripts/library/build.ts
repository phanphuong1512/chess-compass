/**
 * Builds the opening library from course specs + the Lichess Masters database + cloud evals.
 *
 *   npx tsx scripts/library/build.ts            # every course
 *   npx tsx scripts/library/build.ts najdorf    # one or more ids (substring match)
 *
 * Writes lib/chess/library/generated/<id>.ts (PGN), catalog.ts (figures + loaders) and
 * scripts/library/reports/<id>.md (every repertoire decision, engine flags). Network is only
 * used on a cache miss; see sources.ts.
 */
import { Chess } from 'chess.js';
import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { masters, cloudEval, pvScore, stopEngine, type MastersResult, type CloudEval } from './sources';
import type { CourseSpec } from './types';

const ROOT = join(import.meta.dirname, '..', '..');
const OUT_DIR = join(ROOT, 'lib', 'chess', 'library', 'generated');
const REPORT_DIR = join(import.meta.dirname, 'reports');

/** A master move within this many centipawns of the engine's best is accepted. */
const TOLERANCE_CP = 35;
/** A spec choice this much worse than the engine's best stops the build. */
const SPEC_BLUNDER_CP = 120;
const MIN_ENGINE_DEPTH = 15;
const OTHER_LINES = 'Other lines';

interface TreeNode {
  ply: number; // half-moves played before this move
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  ours: boolean; // this move is played by the repertoire side
  reach: number;
  /** Weight of this branch for coverage: 1, split evenly at each `systems` position. */
  share: number;
  opening?: string;
  comment?: string;
  nag?: string;
  transposition?: boolean;
  deadEnd?: boolean;
  children: TreeNode[];
  parent: TreeNode | null;
  /** Engine eval of the position after this move, repertoire side's view, if known. */
  evalOurs?: number;
}

const posKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

function resolvePath(path: string, what: string): { fenBefore: string; san: string; fenAfter: string } {
  const chess = new Chess();
  const sans = path.trim().split(/\s+/);
  let fenBefore = chess.fen();
  let san = '';
  for (const s of sans) {
    fenBefore = chess.fen();
    try {
      san = chess.move(s).san;
    } catch {
      throw new Error(`${what}: illegal move "${s}" in path "${path}"`);
    }
  }
  return { fenBefore, san, fenAfter: chess.fen() };
}

function positionOf(path: string, what: string): string {
  if (!path.trim()) return posKey(new Chess().fen());
  return posKey(resolvePath(path, what).fenAfter);
}

interface Report {
  lines: string[];
  warnings: string[];
}

function games(m: { white: number; draws: number; black: number }) {
  return m.white + m.draws + m.black;
}

async function buildTree(spec: CourseSpec, report: Report) {
  const ourTurn = spec.color === 'white' ? 'w' : 'b';
  const sign = spec.color === 'white' ? 1 : -1;

  const choices = new Map<string, string>();
  for (const [path, san] of Object.entries(spec.choices ?? {})) {
    const key = positionOf(path, `choice "${path}"`);
    const chess = new Chess(key + ' 0 1');
    try {
      choices.set(key, chess.move(san).san);
    } catch {
      throw new Error(`choice "${path}": ${san} is illegal`);
    }
  }
  const exclude = new Map<string, Set<string>>();
  for (const [path, sans] of Object.entries(spec.exclude ?? {})) exclude.set(positionOf(path, 'exclude'), new Set(sans));
  const include = new Map<string, Set<string>>();
  for (const [path, sans] of Object.entries(spec.include ?? {})) include.set(positionOf(path, 'include'), new Set(sans));
  const systems = new Map<string, string[]>();
  for (const [path, sans] of Object.entries(spec.systems ?? {})) {
    const key = positionOf(path, `system "${path}"`);
    systems.set(
      key,
      sans.map((san) => {
        try {
          return new Chess(key + ' 0 1').move(san).san;
        } catch {
          throw new Error(`system "${path}": ${san} is illegal`);
        }
      })
    );
  }

  // Root chain.
  const chess = new Chess();
  const top: TreeNode = {
    ply: -1, san: '', uci: '', fenBefore: '', fenAfter: chess.fen(), ours: false, reach: 1, share: 1, children: [], parent: null,
  };
  let cur = top;
  for (const [i, s] of spec.root.entries()) {
    const fenBefore = chess.fen();
    const mv = chess.move(s);
    const node: TreeNode = {
      ply: i, san: mv.san, uci: mv.from + mv.to + (mv.promotion ?? ''), fenBefore, fenAfter: chess.fen(),
      ours: fenBefore.split(' ')[1] === ourTurn, reach: 1, share: 1, children: [], parent: cur,
    };
    cur.children.push(node);
    cur = node;
  }
  const rootMasters = await masters(cur.fenAfter);
  const rootGames = rootMasters ? games(rootMasters) : 0;

  const visited = new Set<string>();
  let uncovered = 0;
  const p = spec.params;

  const choose = async (fen: string, m: MastersResult | null, ce: CloudEval | null, label: string, override?: string) => {
    const key = posKey(fen);
    const sanOf = (uci: string) => {
      try {
        return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
      } catch {
        return null;
      }
    };
    // Compare by SAN: Lichess writes castling as king-takes-rook (e1h1), engines as e1g1.
    const pvOurs = new Map<string, number>();
    if (ce) for (const pv of ce.pvs) {
      const san = sanOf(pv.moves.split(' ')[0]);
      if (san && !pvOurs.has(san)) pvOurs.set(san, sign * pvScore(pv));
    }
    const best = pvOurs.size ? Math.max(...pvOurs.values()) : undefined;
    const bestSan = ce?.pvs[0] ? sanOf(ce.pvs[0].moves.split(' ')[0]) : null;
    const deep = !!ce && ce.depth >= MIN_ENGINE_DEPTH;
    const cands = (m?.moves ?? []).map((x) => ({ ...x, n: games(x) })).sort((a, b) => b.n - a.n);
    const topMove = cands[0];
    const pick = (san: string, source: string) => {
      const mv = new Chess(fen).move(san);
      const uci = mv.from + mv.to + (mv.promotion ?? '');
      const cand = cands.find((c) => c.san === mv.san);
      const ev = pvOurs.get(mv.san);
      report.lines.push(
        `| ${label} | **${mv.san}** | ${source} | ${cand?.n ?? 0} | ${ev ?? '–'} | ${best ?? '–'}${bestSan && bestSan !== mv.san ? ` (${bestSan})` : ''} |`
      );
      return { san: mv.san, uci, opening: cand?.opening?.name, evalOurs: ev };
    };

    const forced = override ?? choices.get(key);
    if (forced) {
      if (deep && best !== undefined && ce!.pvs.length >= 3) {
        const ev = pvOurs.get(forced);
        if (ev !== undefined && best - ev >= SPEC_BLUNDER_CP && spec.allowDubious) {
          report.warnings.push(`${label}: spec choice ${forced} is ${best - ev}cp worse than ${bestSan} (kept: gambit course)`);
        } else if (ev !== undefined && best - ev >= SPEC_BLUNDER_CP) {
          throw new Error(`${label}: spec choice ${forced} is ${best - ev}cp worse than ${bestSan} (depth ${ce!.depth})`);
        }
        if (ev === undefined) report.warnings.push(`${label}: spec choice ${forced} is outside the engine's top ${ce!.pvs.length}`);
      }
      return pick(forced, 'spec');
    }
    if (!topMove && !bestSan) return null;
    if (!deep || best === undefined) return topMove ? pick(topMove.san, ce ? 'masters (shallow eval)' : 'masters consensus') : null;
    const floor = Math.max(3, topMove ? topMove.n * 0.05 : 0);
    const ok = cands.filter((c) => c.n >= floor && pvOurs.has(c.san) && best - pvOurs.get(c.san)! <= TOLERANCE_CP);
    if (ok.length) return pick(ok[0].san, ok[0] === topMove ? 'masters' : 'masters, engine-checked');
    if (!bestSan) return null;
    if (topMove) report.warnings.push(`${label}: masters' ${topMove.san} replaced by engine ${bestSan}`);
    return pick(bestSan, 'engine');
  };

  const label = (n: TreeNode) => {
    const sans: string[] = [];
    for (let x: TreeNode | null = n; x && x.ply >= 0; x = x.parent) sans.unshift(x.san);
    return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}.${s}` : s)).join(' ');
  };

  const visit = async (node: TreeNode, parentEval: number | undefined): Promise<void> => {
    const fen = node.fenAfter;
    const key = posKey(fen);
    if (visited.has(key)) {
      node.transposition = true;
      return;
    }
    visited.add(key);
    const side = fen.split(' ')[1];
    const ply = node.ply + 1;

    if (side === ourTurn) {
      const m = await masters(fen);
      // A move masters agree on (≥300 games, ≥60% of the position's games) is established theory;
      // the engine is consulted everywhere else.
      const mTotal = m ? games(m) : 0;
      const mTop = m?.moves.length ? Math.max(...m.moves.map(games)) : 0;
      const consensus = !choices.has(key) && !systems.has(key) && mTop >= 300 && mTop >= 0.6 * mTotal;
      const ce = consensus ? null : await cloudEval(fen);
      if (ce && ce.depth >= MIN_ENGINE_DEPTH && parentEval !== undefined && !node.ours && node.ply >= spec.root.length) {
        const bestNow = Math.max(...ce.pvs.map((pv) => sign * pvScore(pv)));
        const gain = bestNow - parentEval;
        if (gain >= 150) node.nag = '?';
        else if (gain >= 70) node.nag = '?!';
      }
      const sys = systems.get(key);
      const picks = [];
      for (const s of sys ?? [undefined]) {
        const c = await choose(fen, m, ce, label(node) || 'start', s);
        if (c) picks.push(c);
      }
      if (picks.length === 0) {
        node.deadEnd = true;
        return;
      }
      for (const c of picks) {
        const mv = new Chess(fen).move(c.san);
        const child: TreeNode = {
          ply, san: c.san, uci: c.uci, fenBefore: fen, fenAfter: mv.after, ours: true, reach: node.reach,
          share: node.share / picks.length, opening: c.opening, children: [], parent: node, evalOurs: c.evalOurs,
        };
        node.children.push(child);
        await visit(child, c.evalOurs);
      }
      return;
    }

    // Never stop in the middle of an exchange: after our capture or check, see the reply through.
    const tactical = /[x+]/.test(node.parent?.san ?? '') || /[x+]/.test(node.san);
    if (ply >= p.maxPly && !(tactical && ply < p.maxPly + 4)) return;
    const m = await masters(fen);
    const total = m ? games(m) : 0;
    const ex = exclude.get(key);
    const inc = include.get(key);
    const kids: TreeNode[] = [];
    if (!m || total < p.minGames) {
      if (!p.engineReplies) return;
      const ce = await cloudEval(fen);
      if (!ce || ce.depth < MIN_ENGINE_DEPTH || ce.pvs.length === 0) return;
      const replies: Array<{ san: string; uci: string; score: number }> = [];
      for (const pv of ce.pvs) {
        const uci = pv.moves.split(' ')[0];
        let san: string;
        try {
          san = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
        } catch {
          continue;
        }
        if (ex?.has(san) || replies.some((r) => r.san === san)) continue;
        replies.push({ san, uci, score: -sign * pvScore(pv) });
      }
      if (replies.length === 0) return;
      const bestReply = Math.max(...replies.map((r) => r.score));
      const chosen = replies
        .filter((r) => bestReply - r.score <= p.engineReplies!.withinCp)
        .slice(0, p.engineReplies.count);
      // Replies the spec asks for by name join even when the engine ranks them lower.
      for (const san of inc ?? []) {
        if (chosen.some((r) => r.san === san)) continue;
        try {
          const mv = new Chess(fen).move(san);
          chosen.push({ san: mv.san, uci: mv.from + mv.to + (mv.promotion ?? ''), score: bestReply });
        } catch {
          throw new Error(`${spec.id}: include ${san} is illegal at ${label(node)}`);
        }
      }
      report.lines.push(`| ${label(node)} | ${chosen.map((r) => r.san).join(', ')} | engine replies | ${total} | – | – |`);
      for (const r of chosen) {
        const after = new Chess(fen).move(r.san).after;
        kids.push({
          ply, san: r.san, uci: r.uci, fenBefore: fen, fenAfter: after, ours: false, reach: node.reach / chosen.length,
          share: node.share, children: [], parent: node,
        });
      }
    }
    if (m && total >= p.minGames) {
    for (const mv of [...m.moves].sort((a, b) => games(b) - games(a))) {
      const n = games(mv);
      const r = node.reach * (n / total);
      if (ex?.has(mv.san)) {
        uncovered += r * node.share;
        continue;
      }
      if (!inc?.has(mv.san) && (r < p.minReach || n < p.minMoveGames)) {
        uncovered += r * node.share;
        continue;
      }
      const after = new Chess(fen).move(mv.san).after;
      kids.push({
        ply, san: mv.san, uci: mv.uci, fenBefore: fen, fenAfter: after, ours: false, reach: r,
        share: node.share, opening: mv.opening?.name, children: [], parent: node,
      });
    }
    }
    for (const k of kids) {
      node.children.push(k);
      await visit(k, parentEval);
      if (k.deadEnd) {
        node.children.pop();
        uncovered += k.reach * k.share;
      }
    }
  };

  const last = cur;
  await visit(last, undefined);
  return { top, rootGames, coverage: 1 - uncovered, systems: [...systems.keys()] };
}

function leavesOf(n: TreeNode, out: TreeNode[] = []): TreeNode[] {
  if (n.children.length === 0) out.push(n);
  for (const c of n.children) leavesOf(c, out);
  return out;
}

function pathOf(n: TreeNode): TreeNode[] {
  const out: TreeNode[] = [];
  for (let x: TreeNode | null = n; x && x.ply >= 0; x = x.parent) out.unshift(x);
  return out;
}

function parentName(name: string): string | null {
  if (name.includes(',')) return name.slice(0, name.lastIndexOf(',')).trim();
  if (name.includes(':')) return name.slice(0, name.indexOf(':')).trim();
  return null;
}

/** "Sicilian Defense: Najdorf Variation, English Attack" → "Sicilian Defense: Najdorf Variation". */
function chapterLevel(name: string): string {
  return name.includes(':') && name.includes(',') ? name.slice(0, name.indexOf(',')).trim() : name;
}

function formatMove(n: TreeNode, force: boolean): string {
  const num = Math.floor(n.ply / 2) + 1;
  const white = n.ply % 2 === 0;
  const san = n.san + (n.nag ?? '');
  if (white) return `${num}. ${san}`;
  return force ? `${num}... ${san}` : san;
}

function pgnText(start: TreeNode, include: Set<TreeNode>): string {
  const out: string[] = [];
  const kidsOf = (n: TreeNode) => n.children.filter((c) => include.has(c)).sort((a, b) => b.reach - a.reach);
  const ann = (n: TreeNode) => {
    if (n.comment) out.push(`{ ${n.comment.replace(/[{}]/g, '')} }`);
  };
  const emitLine = (n: TreeNode, force: boolean) => {
    out.push(formatMove(n, force));
    ann(n);
    const kids = kidsOf(n);
    if (kids.length) emitFrom(kids, !!n.comment);
  };
  const emitFrom = (kids: TreeNode[], force: boolean) => {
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

export interface CatalogEntry {
  id: string;
  title: string;
  color: 'white' | 'black';
  moves: string;
  firstMoves: string[];
  description: string;
  summary: string;
  lines: number;
  positions: number;
  maxDepth: number;
  coverage: number;
  masterGames: number;
  ideas: number;
  chapters: Array<{ name: string; lines: number }>;
  /** Positions (FEN without counters) where the course teaches more than one move of ours. */
  systems: string[];
}

async function buildCourse(spec: CourseSpec): Promise<CatalogEntry> {
  const report: Report = { lines: [], warnings: [] };
  const { top, rootGames, coverage, systems } = await buildTree(spec, report);

  // Attach ideas, failing on paths that are not in the tree.
  const all: TreeNode[] = [];
  const walk = (n: TreeNode) => {
    if (n.ply >= 0) all.push(n);
    n.children.forEach(walk);
  };
  walk(top);
  const byEdge = new Map<string, TreeNode[]>();
  for (const n of all) {
    const k = `${posKey(n.fenBefore)}|${n.san}`;
    byEdge.set(k, [...(byEdge.get(k) ?? []), n]);
  }
  const missing: string[] = [];
  for (const [path, text] of Object.entries(spec.ideas)) {
    const { fenBefore, san } = resolvePath(path, `idea "${path}"`);
    const nodes = byEdge.get(`${posKey(fenBefore)}|${san}`);
    if (!nodes) missing.push(path);
    else nodes[0].comment = text.trim();
  }
  for (const n of all) {
    if (n.transposition) {
      const t = 'Transposes to a position covered in another line of this course.';
      n.comment = n.comment ? `${n.comment} ${t}` : t;
    }
  }

  const leaves = leavesOf(top);
  // Chapters.
  const nameOf = new Map<TreeNode, string>();
  for (const leaf of leaves) {
    // The deepest opening name within chapterPly; a line named only later starts from its first name.
    const path = pathOf(leaf);
    let name = path.find((n) => n.opening)?.opening ?? spec.title;
    for (const n of path) if (n.opening && n.ply < spec.params.chapterPly) name = n.opening;
    nameOf.set(leaf, chapterLevel(name));
  }
  // Merge small chapters into their parent name, most specific names first.
  const specificity = (n: string) => (n.match(/[,:]/g) ?? []).length;
  for (let guard = 0; guard < 50; guard++) {
    const counts = new Map<string, number>();
    for (const v of nameOf.values()) counts.set(v, (counts.get(v) ?? 0) + 1);
    const small = [...counts.keys()].filter((n) => counts.get(n)! < spec.params.minChapterLines && parentName(n));
    if (small.length === 0) break;
    const depth = Math.max(...small.map(specificity));
    const merge = new Set(small.filter((n) => specificity(n) === depth));
    for (const [leaf, name] of nameOf) if (merge.has(name)) nameOf.set(leaf, parentName(name)!);
  }
  // A bare family name ("Sicilian Defense" beside "Sicilian Defense: Najdorf Variation") or the course
  // title says nothing about the lines in it: those lines go to "Other lines", as long as real chapters remain.
  {
    const names = new Set(nameOf.values());
    const generic = new Set(
      [...names].filter((n) => n === spec.title || (!n.includes(':') && [...names].some((m) => m.startsWith(`${n}:`))))
    );
    if (generic.size > 0 && generic.size < names.size) {
      for (const [leaf, name] of nameOf) if (generic.has(name)) nameOf.set(leaf, OTHER_LINES);
    }
  }
  // Small chapters with no parent name (a transposition into another opening) share one chapter,
  // as long as real chapters remain.
  {
    const counts = new Map<string, number>();
    for (const v of nameOf.values()) counts.set(v, (counts.get(v) ?? 0) + 1);
    const small = new Set([...counts.keys()].filter((n) => n !== OTHER_LINES && counts.get(n)! < spec.params.minChapterLines));
    const hasOther = counts.has(OTHER_LINES);
    if ((small.size >= 2 || (hasOther && small.size >= 1)) && small.size + Number(hasOther) < counts.size) {
      for (const [leaf, name] of nameOf) if (small.has(name)) nameOf.set(leaf, OTHER_LINES);
    }
  }
  const groups = new Map<string, TreeNode[]>();
  for (const leaf of leaves) groups.set(nameOf.get(leaf)!, [...(groups.get(nameOf.get(leaf)!) ?? []), leaf]);
  const chapters = [...groups.entries()]
    .map(([name, ls]) => ({ name, leaves: ls, reach: ls.reduce((s, l) => s + l.reach, 0) }))
    .sort((a, b) => Number(a.name === OTHER_LINES) - Number(b.name === OTHER_LINES) || b.reach - a.reach);

  const pgnParts: string[] = [];
  for (const ch of chapters) {
    const include = new Set<TreeNode>();
    for (const l of ch.leaves) for (const n of pathOf(l)) include.add(n);
    pgnParts.push(`[Event "${ch.name.replace(/"/g, "'")}"]\n[Annotator "Chess Compass library"]\n\n${wrap(pgnText(top, include))} *`);
  }
  const pgn = pgnParts.join('\n\n') + '\n';

  const ourPositions = new Set(all.filter((n) => n.ours && n.ply >= spec.root.length).map((n) => posKey(n.fenBefore)));
  const maxDepth = Math.max(...leaves.map((l) => Math.floor(l.ply / 2) + 1));
  const entry: CatalogEntry = {
    id: spec.id,
    title: spec.title,
    color: spec.color,
    moves: spec.movesLabel ?? spec.root.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' '),
    firstMoves: spec.root,
    description: spec.description,
    summary: spec.summary,
    lines: leaves.length,
    positions: ourPositions.size,
    maxDepth,
    coverage: Math.round(coverage * 1000) / 10,
    masterGames: rootGames,
    ideas: Object.keys(spec.ideas).length,
    chapters: chapters.map((c) => ({ name: c.name, lines: c.leaves.length })),
    systems,
  };

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(
    join(REPORT_DIR, `${spec.id}.md`),
    [
      `# ${spec.title}`,
      '',
      `Generated by scripts/library/build.ts. ${entry.lines} lines, ${entry.positions} positions to learn, ` +
        `deepest move ${entry.maxDepth}, covers ${entry.coverage}% of ${entry.masterGames} master games from the root.`,
      '',
      '## Chapters',
      ...entry.chapters.map((c) => `- ${c.name}: ${c.lines}`),
      '',
      '## Warnings',
      ...(report.warnings.length ? report.warnings.map((w) => `- ${w}`) : ['- none']),
      ...(missing.length ? ['', '## Ideas whose path is not in the tree', ...missing.map((m) => `- ${m}`)] : []),
      '',
      '## Repertoire decisions',
      'Eval columns: centipawns for the repertoire side (Stockfish, 1 s, multiPV 5; Lichess cloud where cached).',
      '',
      '| Position | Move | Source | Master games | Eval | Best |',
      '|---|---|---|---|---|---|',
      ...report.lines,
      '',
    ].join('\n')
  );

  if (missing.length) {
    throw new Error(`${spec.id}: ${missing.length} idea path(s) not in the tree:\n  ${missing.join('\n  ')}`);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(
    join(OUT_DIR, `${spec.id}.ts`),
    `// Generated by scripts/library/build.ts. Do not edit; change the spec and rebuild.\nconst pgn: string = ${JSON.stringify(pgn)};\nexport default pgn;\n`
  );
  writeFileSync(join(OUT_DIR, `${spec.id}.json`), JSON.stringify(entry, null, 2) + '\n');
  return entry;
}

function writeCatalog() {
  mkdirSync(OUT_DIR, { recursive: true });
  const ids = readdirSync(OUT_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5))
    .sort();
  const imports = ids.map((id, i) => `import c${i} from './${id}.json';`).join('\n');
  const loaders = ids.map((id) => `  ${JSON.stringify(id)}: () => import('./${id}').then((m) => m.default),`).join('\n');
  writeFileSync(
    join(OUT_DIR, 'catalog.ts'),
    `// Generated by scripts/library/build.ts. Do not edit.\nimport type { LibraryCatalogEntry } from '../types';\n${imports}\n\n` +
      `export const LIBRARY_CATALOG: LibraryCatalogEntry[] = [${ids.map((_, i) => `c${i}`).join(', ')}] as LibraryCatalogEntry[];\n\n` +
      `export const LIBRARY_LOADERS: Record<string, () => Promise<string>> = {\n${loaders}\n};\n`
  );
}

async function main() {
  const filters = process.argv.slice(2);
  const dir = join(import.meta.dirname, 'courses');
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts'));
  let failed = false;
  for (const f of files) {
    const spec = (await import(join(dir, f))).default as CourseSpec;
    if (filters.length && !filters.some((x) => spec.id.includes(x) || f.includes(x))) continue;
    const t0 = Date.now();
    try {
      const e = await buildCourse(spec);
      console.log(
        `${spec.id}: ${e.lines} lines, ${e.positions} positions, depth ${e.maxDepth}, coverage ${e.coverage}%, ${e.chapters.length} chapters (${Math.round((Date.now() - t0) / 1000)}s)`
      );
    } catch (err) {
      failed = true;
      console.error(`${spec.id}: FAILED\n${err instanceof Error ? err.message : err}`);
    }
  }
  stopEngine();
  writeCatalog();
  if (failed) process.exit(1);
}

main();
