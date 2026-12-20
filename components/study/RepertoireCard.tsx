'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Download, GraduationCap, GripVertical, Layers, MoreVertical, Trash2, Upload } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import MiniBoard from './MiniBoard';
import { usePopover } from './usePopover';
import type { Repertoire } from '@/types/chess';

/** Lv1 to Lv5: distinct color per mastery level, from initial recall to mastered. */
export const LEVEL_COLORS = [
  'bg-[#F43F5E]',
  'bg-[#F59E0B]',
  'bg-[#3B82F6]',
  'bg-[#A855F7]',
  'bg-win',
] as const;

export interface RepertoireCardStats {
  totalLines: number;
  learnedCount: number;
  dueCount: number;
  mistakesCount: number;
  chaptersCount: number;
  progressPercent: number;
  levels?: number[];
}

function LevelProgressBar({
  percent,
  levels,
  totalLines,
}: {
  percent: number;
  levels?: number[];
  totalLines: number;
}) {
  const nonZero = levels && totalLines > 0
    ? levels
        .slice(0, LEVEL_COLORS.length)
        .map((count, i) => ({ count, level: i + 1, color: LEVEL_COLORS[i] }))
        .filter((seg) => seg.count > 0)
    : [];
  const tooltip = nonZero.length > 0
    ? `${percent}% · ${nonZero.map((s) => `Lv${s.level}: ${s.count}`).join(' · ')}`
    : `${percent}%`;

  return (
    <div
      className="flex items-center gap-2"
      title={tooltip}
      aria-hidden="true"
    >
      <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-fg/10">
        {nonZero.length > 0 ? (
          nonZero.map((seg) => (
            <span
              key={seg.level}
              className={`h-full ${seg.color} transition-all duration-500`}
              style={{ width: `${(seg.count / totalLines) * 100}%`, minWidth: 3 }}
            />
          ))
        ) : percent > 0 ? (
          <span
            className="h-full bg-win transition-all duration-500"
            style={{ width: `${percent}%`, minWidth: 3 }}
          />
        ) : null}
      </div>
      <span className="shrink-0 text-[11px] font-semibold leading-none text-fg-2 tabular-nums">
        {percent}%
      </span>
    </div>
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
  onDelete,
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
  onDelete?: (repertoireId: string) => Promise<void> | void;
  /** Keyboard reorder from the grip: -1 earlier, +1 later. */
  onMove: (delta: -1 | 1) => void;
  dragHandlers: Pick<React.HTMLAttributes<HTMLElement>, 'onDragStart' | 'onDragEnd' | 'onDragOver' | 'onDrop'>;
}) {
  const { t, num } = useI18n();
  const menu = usePopover();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const toLearn = Math.max(0, stats.totalLines - stats.learnedCount);

  useEffect(() => {
    if (!confirmDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) setConfirmDelete(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDelete, deleting]);

  return (
    <article
      draggable
      {...dragHandlers}
      className={`group relative flex items-stretch gap-3 rounded-2xl border bg-raised p-3 pr-2 shadow-[0_3px_0_var(--line-strong),inset_0_1px_0_rgba(255,255,255,0.06)] transition-[border-color,opacity] duration-150 ${
        dropTarget ? 'border-ink' : 'border-line-strong hover:border-ink/50'
      } ${dragging ? 'opacity-40' : ''}`}
    >
      <div className="pointer-events-none shrink-0 self-center overflow-hidden rounded-xl bg-sunken p-1">
        <MiniBoard fen={thumbnail.fen} orientation={rep.color} lastMove={thumbnail.lastMove} size={80} label={rep.name} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 py-0.5">
        <div className="space-y-1">
          <h3 className="text-[15px] font-semibold leading-snug text-fg">
            <button
              type="button"
              onClick={onOpen}
              title={rep.name}
              className="block w-full truncate text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none group-focus-within:underline"
            >
              {rep.name}
            </button>
          </h3>
          <dl className="flex flex-nowrap items-center gap-x-3 overflow-hidden whitespace-nowrap text-xs text-fg-2 tabular-nums">
            <div className="flex items-center gap-1" title={t('{learned} of {total} learned', { learned: stats.learnedCount, total: stats.totalLines })}>
              <dt><BookOpen className="h-3.5 w-3.5 text-fg-3" aria-label={t('Learned')} /></dt>
              <dd>{num(stats.learnedCount)}/{num(stats.totalLines)}</dd>
            </div>
            <div className="flex items-center gap-1" title={t('Chapters')}>
              <dt><Layers className="h-3.5 w-3.5 text-fg-3" aria-label={t('Chapters')} /></dt>
              <dd>{num(stats.chaptersCount)}</dd>
            </div>
          </dl>
        </div>

        <LevelProgressBar percent={stats.progressPercent} levels={stats.levels} totalLines={stats.totalLines} />

        {(toLearn > 0 || stats.dueCount > 0) && (
          // One row whatever the counts: compact chips, and the to-learn chip gives way first.
          <div className="flex min-w-0 flex-nowrap items-center gap-1">
            {toLearn > 0 && (
              <span className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap rounded-md border border-line bg-canvas px-1.5 py-0.5 text-xs font-semibold text-fg tabular-nums">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-fg-3" aria-hidden="true" />
                <span className="truncate">{t('{n} to learn', { n: num(toLearn) })}</span>
              </span>
            )}
            {stats.dueCount > 0 && (
              <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md bg-ink/10 px-1.5 py-0.5 text-xs font-semibold text-ink tabular-nums">
                {t('{n} due', { n: stats.dueCount })}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="relative z-10 flex shrink-0 flex-col items-center justify-between self-stretch">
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
                {onDelete && (
                  <>
                    <div className="my-1 border-t border-line" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        menu.setOpen(false);
                        setConfirmDelete(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-loss hover:bg-loss/10"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {t('Delete repertoire')}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          {confirmDelete &&
            onDelete &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby={`delete-rep-title-${rep.id}`}
                onClick={() => {
                  if (!deleting) setConfirmDelete(false);
                }}
              >
                <div
                  className="w-full max-w-sm rounded-2xl border border-line bg-raised p-5 shadow-xl space-y-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="space-y-1.5">
                    <h2 id={`delete-rep-title-${rep.id}`} className="text-base font-bold text-fg">
                      {t('Delete repertoire?')}
                    </h2>
                    <p className="text-xs leading-relaxed text-fg-2">
                      {t('This will permanently delete "{name}" along with all its moves and review progress.', { name: rep.name })}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-fg-2 hover:text-fg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {t('Cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={async () => {
                        setDeleting(true);
                        try {
                          await onDelete(rep.id);
                          setConfirmDelete(false);
                        } finally {
                          setDeleting(false);
                        }
                      }}
                      className="rounded-xl bg-loss px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                    >
                      {deleting ? t('Deleting…') : t('Delete')}
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )}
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
