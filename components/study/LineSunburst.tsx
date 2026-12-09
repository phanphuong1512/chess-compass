'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useMemo, useState } from 'react';
import { dominantStatus, type LineStatus, type LineTreeNode } from '@/lib/chess/explorer';
import { LegendDot } from './charts';
import { tk } from '@/lib/i18n';

const RING = 30;
const HOLE = 44;
const DEPTH = 6;
const SIZE = (HOLE + RING * DEPTH) * 2 + 8;
const C = SIZE / 2;

export const STATUS_FILL: Record<LineStatus, string> = {
  clean: 'fill-win',
  shaky: 'fill-warn',
  weak: 'fill-loss',
  unlearned: 'fill-line-strong',
};

export const STATUS_LABEL: Record<LineStatus, string> = {
  clean: tk('Never missed'),
  shaky: tk('Missed, passed 60% or more'),
  weak: tk('Passed under 60%'),
  unlearned: tk('Not learned yet'),
};

const STATUS_DOT: Record<LineStatus, string> = { clean: 'bg-win', shaky: 'bg-warn', weak: 'bg-loss', unlearned: 'bg-line-strong' };

interface Arc {
  node: LineTreeNode;
  depth: number;
  a0: number;
  a1: number;
}

function layout(root: LineTreeNode): Arc[] {
  const arcs: Arc[] = [];
  const walk = (n: LineTreeNode, depth: number, a0: number, a1: number) => {
    let a = a0;
    for (const ch of n.children) {
      const span = ((a1 - a0) * ch.lines) / Math.max(1, n.lines);
      arcs.push({ node: ch, depth, a0: a, a1: a + span });
      if (depth < DEPTH) walk(ch, depth + 1, a, a + span);
      a += span;
    }
  };
  walk(root, 1, 0, Math.PI * 2);
  return arcs;
}

const pt = (r: number, a: number) => `${(C + r * Math.sin(a)).toFixed(2)} ${(C - r * Math.cos(a)).toFixed(2)}`;

function arcPath(r0: number, r1: number, a0: number, a1: number): string {
  const end = Math.min(a1, a0 + Math.PI * 2 - 1e-4);
  const large = end - a0 > Math.PI ? 1 : 0;
  return `M ${pt(r0, a0)} L ${pt(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${pt(r1, end)} L ${pt(r0, end)} A ${r0} ${r0} 0 ${large} 0 ${pt(r0, a0)} Z`;
}

/** Moves in scoresheet form from a ply offset, e.g. "3.Nc3 Nf6 4.f4". */
function pathText(path: string[], startPly: number): string {
  return path
    .map((san, i) => {
      const ply = startPly + i;
      const n = Math.floor(ply / 2) + 1;
      if (ply % 2 === 0) return `${n}.${san}`;
      return i === 0 ? `${n}…${san}` : san;
    })
    .join(' ');
}

interface Props {
  tree: LineTreeNode;
  /** Ply number of the explored position, for move numbers. */
  startPly: number;
  centerLabel: string;
  onPlay: (path: string[]) => void;
}

/**
 * Rings of the user's lines from the current position: each ring is one ply deeper,
 * arc width is the share of lines, colour is how well those lines are known.
 */
export default function LineSunburst({ tree, startPly, centerLabel, onPlay }: Props) {
  const { t, tp } = useI18n();
  const arcs = useMemo(() => layout(tree), [tree]);
  const [active, setActive] = useState<LineTreeNode | null>(null);
  const shown = active ?? tree;
  const passRate = shown.reps > 0 ? Math.round((1 - shown.lapses / shown.reps) * 100) : null;

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_14rem] md:items-start">
      <figure className="mx-auto w-full max-w-[26rem]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-auto w-full" role="group" aria-label={t('Your lines from this position by depth')}>
          {arcs.map((arc) => {
            const r0 = HOLE + (arc.depth - 1) * RING;
            const r1 = r0 + RING;
            const status = dominantStatus(arc.node.status);
            const mid = (arc.a0 + arc.a1) / 2;
            const rm = (r0 + r1) / 2;
            const roomy = (arc.a1 - arc.a0) * rm > 26;
            const isActive = active === arc.node;
            return (
              <g
                key={arc.node.path.join(' ')}
                tabIndex={0}
                role="button"
                aria-label={`${pathText(arc.node.path, startPly)}: ${tp(arc.node.lines, '{n} line', '{n} lines')}, ${t(STATUS_LABEL[status]).toLowerCase()}`}
                onMouseEnter={() => setActive(arc.node)}
                onFocus={() => setActive(arc.node)}
                onClick={() => onPlay(arc.node.path)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlay(arc.node.path);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <path
                  d={arcPath(r0, r1, arc.a0, arc.a1)}
                  className={`${STATUS_FILL[status]} stroke-surface transition-opacity ${active && !isActive ? 'opacity-55' : ''}`}
                  strokeWidth={1}
                />
                {roomy && (
                  <text
                    x={C + rm * Math.sin(mid)}
                    y={C - rm * Math.cos(mid)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`pointer-events-none text-2xs font-semibold ${status === 'unlearned' ? 'fill-fg' : 'fill-on-ink'}`}
                  >
                    {arc.node.san}
                  </text>
                )}
              </g>
            );
          })}
          <circle cx={C} cy={C} r={HOLE - 3} className="fill-sunken stroke-line" />
          <text x={C} y={C} textAnchor="middle" dominantBaseline="central" className="fill-fg text-xs font-semibold">
            {centerLabel}
          </text>
        </svg>
        <figcaption className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-fg-3">
          {(['clean', 'shaky', 'weak', 'unlearned'] as const).map((s) => (
            <LegendDot key={s} className={STATUS_DOT[s]}>
              {t(STATUS_LABEL[s])}
            </LegendDot>
          ))}
        </figcaption>
      </figure>

      <aside className="rounded-lg border border-line bg-sunken p-3 text-sm" aria-live="polite">
        <p className="text-xs text-fg-3">{active ? t('Branch') : t('All lines from here')}</p>
        <p className="mt-1 min-h-[1.25rem] font-semibold tabular-nums text-fg">{active ? pathText(active.path, startPly) : centerLabel}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs tabular-nums">
          <dt className="text-fg-3">{t('Lines')}</dt>
          <dd className="text-right text-fg">{shown.lines}</dd>
          <dt className="text-fg-3">{t('Positions learned')}</dt>
          <dd className="text-right text-fg">
            {shown.learned} / {shown.cards}
          </dd>
          <dt className="text-fg-3">{t('Pass rate')}</dt>
          <dd className="text-right text-fg">{passRate === null ? '–' : `${passRate}%`}</dd>
          <dt className="text-fg-3">{t('Reviews')}</dt>
          <dd className="text-right text-fg">{shown.reps}</dd>
          <dt className="text-fg-3">{t('Misses')}</dt>
          <dd className={`text-right ${shown.lapses ? 'text-loss' : 'text-fg'}`}>{shown.lapses}</dd>
        </dl>
        <div className="mt-3 space-y-1">
          {(['weak', 'shaky', 'clean', 'unlearned'] as const)
            .filter((s) => shown.status[s] > 0)
            .map((s) => (
              <p key={s} className="flex items-center justify-between gap-2 text-xs">
                <LegendDot className={STATUS_DOT[s]}>{t(STATUS_LABEL[s])}</LegendDot>
                <span className="tabular-nums text-fg-2">{shown.status[s]}</span>
              </p>
            ))}
        </div>
        {active && <p className="mt-3 text-2xs text-fg-3">{t('Click the arc to play this branch on the board.')}</p>}
      </aside>
    </div>
  );
}
