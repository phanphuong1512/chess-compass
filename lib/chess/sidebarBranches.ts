import { formatMoves } from './chapterTree';
import { trackOpenings } from './openingPath';
import type { RepertoireLine } from './repertoireTree';

/** One main branch of a sidebar section: the lines that share the section's first split move. */
export interface SidebarBranch {
  id: string;
  /** Numbered move the branch starts with, e.g. "3.Bc4"; for a single line, its next three moves. */
  label: string;
  /** Opening name the branch reaches, shown below its parent's: only the new part, or null. */
  name: string | null;
  /** Full ECO name the branch reaches, to pass as `parentName` for its own branches. */
  fullName: string | null;
  /** Ply where the branch starts (its first own move). */
  startPly: number;
  lines: RepertoireLine[];
}

function sharedPlies(lines: RepertoireLine[]): number {
  if (lines.length === 0) return 0;
  let n = Math.min(...lines.map((l) => l.moves.length));
  for (let i = 0; i < n; i++) {
    const san = lines[0].moves[i].san;
    if (lines.some((l) => l.moves[i].san !== san)) return i;
  }
  return n;
}

/** The part of `full` below `parent`; null when it adds nothing. */
function relativeName(full: string | null, parent: string | null): string | null {
  if (!full) return null;
  if (parent && full === parent) return null;
  if (parent && full.startsWith(parent)) {
    const rest = full.slice(parent.length).replace(/^[,:]\s*/, '').trim();
    return rest || null;
  }
  return full.includes(':') ? full.slice(full.indexOf(':') + 1).trim() : full;
}

function nameOver(lines: RepertoireLine[], from: number): string | null {
  const to = Math.max(from + 1, sharedPlies(lines));
  let name: string | null = null;
  const tracked = trackOpenings(lines[0].moves);
  for (let i = from; i < Math.min(to, tracked.length); i++) {
    const o = tracked[i];
    if (o) name = o.name;
  }
  return name;
}

/**
 * Splits a section's lines at their first divergence into main branches, biggest first.
 * Lines that end at the split point form their own branch.
 */
export function sidebarBranches(lines: RepertoireLine[], parentName: string | null = null): SidebarBranch[] {
  if (lines.length === 0) return [];
  const depth = sharedPlies(lines);
  const groups = new Map<string, RepertoireLine[]>();
  for (const l of lines) {
    const key = l.moves[depth]?.san ?? '';
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }
  const out: SidebarBranch[] = [];
  for (const [san, group] of groups) {
    if (san === '' || lines.length === 1) {
      const l = group[0];
      const from = Math.max(0, Math.min(depth, l.moves.length - 1));
      const full = nameOver(group, from) ?? parentName;
      out.push({
        id: `${l.id}|end`,
        label: formatMoves(l.moves.slice(from, from + 3), from),
        name: relativeName(full, parentName),
        fullName: full,
        startPly: from,
        lines: group,
      });
      continue;
    }
    const first = group[0].moves[depth];
    const full = nameOver(group, depth) ?? parentName;
    out.push({
      id: `${depth}|${san}`,
      label: formatMoves(group.length === 1 ? group[0].moves.slice(depth, depth + 3) : [first], depth),
      name: relativeName(full, parentName),
      fullName: full,
      startPly: depth,
      lines: group,
    });
  }
  return out.sort((a, b) => b.lines.length - a.lines.length);
}
