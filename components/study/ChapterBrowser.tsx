'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight, GraduationCap, Lock, RotateCcw, Brain, Search, Check } from 'lucide-react';
import MiniBoard from './MiniBoard';
import type { ChapterNode, Progress, VariationNode } from '@/lib/chess/chapterTree';
import { countVariations, OTHER_LINES } from '@/lib/chess/chapterTree';
import { tk, type Translator } from '@/lib/i18n';
import { useAuth } from '@/lib/auth/useAuth';
import { FREE_LIMITS } from '@/lib/billing/plans';
import { notifyPremiumRequired } from '@/lib/billing/premiumEvents';

const chapterTitle = (title: string, t: Translator) => (title === OTHER_LINES ? t(title) : title);

export type TrainMode = 'learn' | 'review' | 'overstudy';

interface Props {
  chapters: ChapterNode[];
  color: 'white' | 'black';
  /** Start training on exactly these lines (leaf node ids). */
  onTrain: (mode: TrainMode, leafIds: string[], title: string) => void;
  /** Cards shown after the chapters in the same grid (master games, tactics). */
  extras?: React.ReactNode;
}

/** The action a block of lines needs now: review what is due, else learn what is new, else overstudy. */
export function nextAction(p: Progress): { mode: TrainMode; count: number; label: string } {
  if (p.due > 0) return { mode: 'review', count: p.due, label: tk('Review') };
  if (p.learned < p.total) return { mode: 'learn', count: p.total - p.learned, label: tk('Learn') };
  return { mode: 'overstudy', count: p.total, label: tk('Practice') };
}

export function ProgressRing({ percent, size = 44, label }: { percent: number; size?: number; label?: string }) {
  const { t } = useI18n();
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const done = percent >= 100;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label ?? t('{n}% learned', { n: percent })}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={4} className="stroke-fg/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(100, percent) / 100)}
          className={done ? 'stroke-win' : 'stroke-ink'}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-2xs font-bold tabular-nums text-fg">
        {percent}%
      </span>
    </div>
  );
}

const STATUS: Record<Progress['status'], { label: string; cls: string }> = {
  new: { label: tk('New'), cls: 'border-line-strong text-fg-2' },
  learning: { label: tk('Learning'), cls: 'border-ink/40 text-ink' },
  due: { label: tk('Due'), cls: 'border-warn/50 text-warn' },
  mastered: { label: tk('Mastered'), cls: 'border-win/40 text-win' },
};

function StatusPill({ p }: { p: Progress }) {
  const { t } = useI18n();
  const s = STATUS[p.status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-2xs font-semibold ${s.cls}`}>
      {p.status === 'mastered' && <Check className="h-3 w-3" aria-hidden="true" />}
      {t(s.label)}
    </span>
  );
}

function ActionButton({ p, onClick }: { p: Progress; onClick: (mode: TrainMode) => void }) {
  const { t } = useI18n();
  const unseen = Math.max(0, p.total - p.learned);
  if (p.due > 0 && unseen > 0) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClick('learn');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong"
        >
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Learn')}
          <span className="ml-0.5 min-w-5 rounded-full bg-on-ink/20 px-1.5 text-center text-2xs font-bold leading-4 tabular-nums text-on-ink">
            {unseen}
          </span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClick('review');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-warn/50 px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:bg-warn/10"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Review')}
          <span className="ml-0.5 min-w-5 rounded-full bg-warn px-1.5 text-center text-2xs font-bold leading-4 tabular-nums text-on-mark">
            {p.due}
          </span>
        </button>
      </div>
    );
  }
  const a = nextAction(p);
  const Icon = a.mode === 'review' ? RotateCcw : a.mode === 'learn' ? GraduationCap : Brain;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick(a.mode);
      }}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
        a.mode === 'review'
          ? 'border-warn/50 text-fg hover:bg-warn/10'
          : a.mode === 'learn'
            ? 'border-ink bg-ink text-on-ink hover:bg-ink-strong'
            : 'border-line-strong text-fg hover:border-ink hover:text-ink'
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {t(a.label)}
      {a.mode !== 'overstudy' && (
        <span
          className={`ml-0.5 min-w-5 rounded-full px-1.5 text-center text-2xs font-bold leading-4 tabular-nums ${
            a.mode === 'review' ? 'bg-warn text-on-mark' : 'bg-on-ink/20 text-on-ink'
          }`}
        >
          {a.count}
        </span>
      )}
    </button>
  );
}

function VariationCard({
  v,
  color,
  depth,
  onTrain,
  forceOpen,
}: {
  v: VariationNode;
  color: 'white' | 'black';
  depth: number;
  onTrain: Props['onTrain'];
  forceOpen: boolean;
}) {
  const { t, tp } = useI18n();
  const [open, setOpen] = useState(depth === 0);
  const subs = countVariations(v.children);
  const expanded = open || forceOpen;
  return (
    <li>
      <article className="flex gap-4 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-line-strong">
        <MiniBoard fen={v.fen} orientation={color} lastMove={v.lastMove} size={depth === 0 ? 112 : 96} label={t('Position after {moves}', { moves: v.label })} />
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="truncate text-2xs text-fg-3 tabular-nums" title={v.prefix}>
              {v.prefix}
            </p>
            <h4 className="mt-0.5 font-narrow text-lg font-bold leading-tight text-fg">
              <span className="tabular-nums">{v.label}</span>
              {v.name && <span className="ml-1.5 text-fg-2">({v.name})</span>}
            </h4>
            {v.moves !== v.label && <p className="truncate text-xs text-fg-2 tabular-nums">{v.moves}</p>}
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-fg-3 tabular-nums">
              <span>
                {tp(v.lines.length, '{n} line', '{n} lines')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t('{learned}/{total} moves', { learned: v.progress.learned, total: v.progress.total })}
              </span>
              <StatusPill p={v.progress} />
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ActionButton p={v.progress} onClick={(mode) => onTrain(mode, v.leafIds, v.name ? `${v.label} (${v.name})` : v.label)} />
          </div>
        </div>
      </article>
      {subs > 0 && (
        <div className="ml-5 mt-1.5">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setOpen((o) => !o)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-fg-2 hover:text-fg"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            {expanded ? t('Hide sub-variations') : tp(subs, '{n} sub-variation', '{n} sub-variations')}
          </button>
          {expanded && (
            <ul className="mt-1.5 space-y-2 border-l border-line pl-4">
              {v.children.map((c) => (
                <VariationCard key={c.id} v={c} color={color} depth={depth + 1} onTrain={onTrain} forceOpen={forceOpen} />
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

function matches(v: VariationNode, q: string): boolean {
  return (
    v.prefix.toLowerCase().includes(q) ||
    v.moves.toLowerCase().includes(q) ||
    (v.name ?? '').toLowerCase().includes(q) ||
    v.children.some((c) => matches(c, q))
  );
}

function ChapterView({ chapter, color, onBack, onTrain }: { chapter: ChapterNode; color: 'white' | 'black'; onBack: () => void; onTrain: Props['onTrain'] }) {
  const { t, tp } = useI18n();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = q ? chapter.variations.filter((v) => matches(v, q)) : chapter.variations;
  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-2 hover:text-fg">
        <ArrowLeft className="h-3.5 w-3.5" /> {t('All chapters')}
      </button>
      <header className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center">
        <MiniBoard fen={chapter.fen} orientation={color} lastMove={chapter.lastMove} size={120} label={chapterTitle(chapter.title, t)} />
        <div className="min-w-0 flex-1">
          <p className="text-2xs text-fg-3">{chapterTitle(chapter.subtitle, t)}</p>
          <h2 className="font-narrow text-2xl font-bold leading-tight text-fg">{chapterTitle(chapter.title, t)}</h2>
          <p className="mt-0.5 text-sm text-fg-2 tabular-nums">{chapter.keyMoves}</p>
          <p className="mt-1.5 text-xs text-fg-3 tabular-nums">
            {tp(chapter.lines.length, '{n} line', '{n} lines')} · {t('{learned}/{total} moves learned', { learned: chapter.progress.learned, total: chapter.progress.total })}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <ProgressRing percent={chapter.progress.percent} size={52} />
          <ActionButton p={chapter.progress} onClick={(mode) => onTrain(mode, chapter.leafIds, chapterTitle(chapter.title, t))} />
        </div>
      </header>

      {chapter.variations.length > 0 && (
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <span className="sr-only">{t('Search lines')}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search lines by moves, e.g. Nb3 or 8.f3')}
            className="w-full rounded-lg border border-line-strong bg-surface py-2 pl-9 pr-3 text-sm text-fg placeholder:text-fg-3 focus:border-ink focus:outline-none"
          />
        </label>
      )}

      {chapter.variations.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line p-4 text-sm text-fg-2">{t('This chapter is a single line.')}</p>
      ) : shown.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line p-4 text-sm text-fg-3">{t('No line matches “{query}”.', { query })}</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((v) => (
            <VariationCard key={v.id} v={v} color={color} depth={0} onTrain={onTrain} forceOpen={!!q} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ChapterBrowser({ chapters, color, onTrain, extras }: Props) {
  const { t, tp } = useI18n();
  const { user } = useAuth();
  const isPremium = Boolean(user?.isPremium);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = useMemo(() => chapters.find((c) => c.id === openId) ?? null, [chapters, openId]);

  if (open) return <ChapterView chapter={open} color={color} onBack={() => setOpenId(null)} onTrain={onTrain} />;

  return (
    <section aria-labelledby="chapters-heading">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 id="chapters-heading" className="text-lg font-bold tracking-tight text-fg">
          {t('Chapters')}
        </h2>
        <span className="text-xs text-fg-2 tabular-nums">{tp(chapters.length, '{n} chapter', '{n} chapters')}</span>
      </div>
      {chapters.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-sm text-fg-2">
          {t('No lines yet. Add moves in the builder or copy a course from the Library.')}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(() => {
            const freeLineLimit = FREE_LIMITS.lines ?? 200;
            let cumMoves = 0;
            return chapters.map((ch) => {
              const startOffset = cumMoves;
              cumMoves += ch.progress.total;
              const locked = !isPremium && startOffset >= freeLineLimit;
              return (
                <article
                  key={ch.id}
                  className="flex cursor-pointer flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-ink/50"
                  onClick={() => setOpenId(ch.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-fg-3 tabular-nums">{ch.keyMoves}</p>
                      <h3 className="text-base font-bold leading-snug text-fg">{chapterTitle(ch.title, t)}</h3>
                      <p className="mt-0.5 text-xs text-fg-2 tabular-nums">
                        {t('{learned}/{total} moves', { learned: ch.progress.learned, total: ch.progress.total })} · {tp(ch.lines.length, '{n} line', '{n} lines')}
                        {ch.variations.length > 0 && ` · ${tp(countVariations(ch.variations), '{n} variation', '{n} variations')}`}
                      </p>
                    </div>
                    <ProgressRing percent={ch.progress.percent} />
                  </div>
                  <div className="flex items-center justify-between">
                    {locked ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          notifyPremiumRequired({ limit: 'lines', max: freeLineLimit, used: startOffset });
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-warn/40 bg-warn/10 px-3 text-xs font-semibold text-warn transition-colors hover:bg-warn/15"
                      >
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pro</span>
                      </button>
                    ) : (
                      <ActionButton p={ch.progress} onClick={(mode) => onTrain(mode, ch.leafIds, chapterTitle(ch.title, t))} />
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenId(ch.id);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-fg-2 hover:text-fg"
                    >
                      {t('Variations')} <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            });
          })()}
          {extras}
        </div>
      )}
    </section>
  );
}
