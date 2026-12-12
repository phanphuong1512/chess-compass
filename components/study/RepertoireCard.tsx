'use client';

import React from 'react';
import { BookOpen, Download, GraduationCap, GripVertical, Layers, MoreVertical, Target, Upload } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import MiniBoard from './MiniBoard';
import { usePopover } from './usePopover';
import type { Repertoire } from '@/types/chess';

export interface RepertoireCardStats {
  totalLines: number;
  learnedCount: number;
  dueCount: number;
  mistakesCount: number;
  chaptersCount: number;
  progressPercent: number;
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" className="shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r={r} fill="none" strokeWidth="3.5" className="stroke-fg/10" />
      <circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - percent / 100)}
        transform="rotate(-90 22 22)"
        className="stroke-win transition-[stroke-dashoffset] duration-500"
      />
      <text x="22" y="22" textAnchor="middle" dominantBaseline="central" className="fill-fg text-[10px] font-semibold tabular-nums">
        {percent}%
      </text>
    </svg>
  );
}

export default function RepertoireCard({
  rep,
  stats,
  thumbnail,
  dragging,
  dropTarget,
  onOpen,
  onOpenPgnModal,
  onMove,
  dragHandlers,
}: {
  rep: Repertoire;
  stats: RepertoireCardStats;
  thumbnail: { fen: string; lastMove?: [string, string] };
  dragging: boolean;
  dropTarget: boolean;
  onOpen: () => void;
  onOpenPgnModal?: (repertoireId: string, tab: 'import' | 'export') => void;
  /** Keyboard reorder from the grip: -1 earlier, +1 later. */
  onMove: (delta: -1 | 1) => void;
  dragHandlers: Pick<React.HTMLAttributes<HTMLElement>, 'onDragStart' | 'onDragEnd' | 'onDragOver' | 'onDrop'>;
}) {
  const { t, num } = useI18n();
  const menu = usePopover();
  const toLearn = Math.max(0, stats.totalLines - stats.learnedCount);

  return (
    <article
      draggable
      {...dragHandlers}
      className={`group relative flex items-stretch gap-3 rounded-2xl border bg-surface p-3 pr-1.5 transition-[border-color,opacity] duration-150 ${
        dropTarget ? 'border-ink' : 'border-line hover:border-ink/50'
      } ${dragging ? 'opacity-40' : ''}`}
    >
      <div className="pointer-events-none shrink-0 self-start overflow-hidden rounded-xl bg-sunken p-1">
        <MiniBoard fen={thumbnail.fen} orientation={rep.color} lastMove={thumbnail.lastMove} size={80} label={rep.name} />
      </div>

      {/* Text spans the board itself (inside the frame's p-1): title caps on its top edge, the chips on its bottom edge. */}
      <div className="flex min-h-[88px] min-w-0 flex-1 flex-col justify-between py-1">
        <h3 className="-mt-0.5 text-[15px] font-semibold leading-none text-fg">
          <button
            type="button"
            onClick={onOpen}
            title={rep.name}
            className="block w-full truncate text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none group-focus-within:underline"
          >
            {rep.name}
          </button>
        </h3>
        <dl className="mt-1 flex flex-nowrap items-center gap-x-3 overflow-hidden whitespace-nowrap text-xs text-fg-2 tabular-nums">
          <div className="flex items-center gap-1" title={t('{learned} of {total} learned', { learned: stats.learnedCount, total: stats.totalLines })}>
            <dt><BookOpen className="h-3.5 w-3.5 text-fg-3" aria-label={t('Learned')} /></dt>
            <dd>{num(stats.learnedCount)}/{num(stats.totalLines)}</dd>
          </div>
          <div className="flex items-center gap-1" title={t('Chapters')}>
            <dt><Layers className="h-3.5 w-3.5 text-fg-3" aria-label={t('Chapters')} /></dt>
            <dd>{num(stats.chaptersCount)}</dd>
          </div>
        </dl>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {toLearn > 0 && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line bg-canvas px-2 py-0.5 text-xs font-semibold text-fg tabular-nums">
              <GraduationCap className="h-3.5 w-3.5 text-fg-3" aria-hidden="true" />
              {t('{n} to learn', { n: num(toLearn) })}
            </span>
          )}
          {stats.dueCount > 0 && (
            <span className="inline-flex items-center whitespace-nowrap rounded-md bg-ink/10 px-2 py-0.5 text-xs font-semibold text-ink tabular-nums">
              {t('{n} due', { n: stats.dueCount })}
            </span>
          )}
          {stats.mistakesCount > 0 && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-loss/10 px-2 py-0.5 text-xs font-semibold text-loss tabular-nums" title={t('Missed')}>
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              {num(stats.mistakesCount)}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center">
        <ProgressRing percent={stats.progressPercent} />
      </div>

      <div className="relative z-10 flex flex-col items-center self-stretch justify-between">
        <div ref={menu.rootRef} className="relative">
          <button
            type="button"
            onClick={() => menu.setOpen(!menu.open)}
            aria-haspopup="menu"
            aria-expanded={menu.open}
            aria-label={t('Options for {name}', { name: rep.name })}
            className="rounded-md p-1 text-fg-3 transition-colors hover:bg-fg/5 hover:text-fg"
          >
            <MoreVertical className="h-4 w-4" aria-hidden="true" />
          </button>
          {menu.open && (
            <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-44 rounded-lg border border-line bg-raised p-1 shadow-lg">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  menu.setOpen(false);
                  onOpen();
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-fg hover:bg-fg/5"
              >
                <BookOpen className="h-3.5 w-3.5 text-fg-3" aria-hidden="true" />
                {t('Open')}
              </button>
              {onOpenPgnModal && (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      menu.setOpen(false);
                      onOpenPgnModal(rep.id, 'import');
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-fg hover:bg-fg/5"
                  >
                    <Upload className="h-3.5 w-3.5 text-fg-3" aria-hidden="true" />
                    {t('Import PGN')}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      menu.setOpen(false);
                      onOpenPgnModal(rep.id, 'export');
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-fg hover:bg-fg/5"
                  >
                    <Download className="h-3.5 w-3.5 text-fg-3" aria-hidden="true" />
                    {t('Export PGN')}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
              e.preventDefault();
              onMove(-1);
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
              e.preventDefault();
              onMove(1);
            }
          }}
          aria-label={t('Reorder {name}: drag, or use the arrow keys', { name: rep.name })}
          title={t('Drag to reorder')}
          className="cursor-grab rounded-md p-1 text-fg-3 transition-colors hover:bg-fg/5 hover:text-fg active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
