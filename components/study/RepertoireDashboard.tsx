'use client';

import type { Translator } from '@/lib/i18n';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useMemo } from 'react';
import { ScanSearch, Swords, UserRound, ArrowRight, RotateCcw, Sparkles, Target, Check, X, BookOpen, Plus, GitMerge, GraduationCap, Repeat } from 'lucide-react';
import { ChessKingIcon } from '@/components/icons/ChessPieceIcons';
import { StackedBar, ColumnChart, LegendDot } from './charts';
import { drillCards, drillTargets, dueForecast, lastReviewedAt, levelMix } from '@/lib/fsrs/dashboard';
import { InfoTip } from './InfoTip';
import RepertoireCard, { LEVEL_COLORS } from './RepertoireCard';
import PremiumBanner from './PremiumBanner';
import { useAuth } from '@/lib/auth/useAuth';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { loadSavedOpponents } from '@/lib/chess/opponentScout';
import { applyOrder, moveBefore, moveBy, repertoireThumbnail } from '@/lib/chess/repertoireOrder';
import { findDuplicateFamilyGroups } from '@/lib/chess/openingFamily';
import type { Repertoire, FSRSCard, RepertoireEdge } from '@/types/chess';
import { SRS_STEP_DAYS, isCardDueForReview } from '@/lib/fsrs/scheduler';

/** Set once the getting-started card is closed, so it stays closed. */
const GETTING_STARTED_KEY = 'cc_getting_started_hidden';
/** Card order chosen by dragging, per user. */
const ORDER_KEY = 'cc_repertoire_order';
const STARTING_POSITION = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

interface RepertoireDashboardProps {
  repertoires: Repertoire[];
  allCards: FSRSCard[];
  allEdges: RepertoireEdge[];
  onSelectRepertoire: (id: string) => void;
  onOpenCreateModal: () => void;
  onOpenBuildFromGames?: () => void;
  onOpenLibrary?: () => void;
  onOpenOnboarding?: () => void;
  onOpenPgnModal?: (repertoireId: string, tab: 'import' | 'export') => void;
  onStartReview?: (repertoireId?: string) => void;
  onDrillMistakes?: () => void;
  onMergeRepertoires?: (targetId: string, sourceIds: string[]) => Promise<void>;
  onNavigate?: (tab: 'games' | 'blunder-review' | 'scout') => void;
}

export default function RepertoireDashboard({
  repertoires,
  allCards,
  allEdges,
  onSelectRepertoire,
  onOpenCreateModal,
  onOpenBuildFromGames,
  onOpenLibrary,
  onOpenOnboarding,
  onOpenPgnModal,
  onStartReview,
  onDrillMistakes,
  onMergeRepertoires,
  onNavigate,
}: RepertoireDashboardProps) {
  const { t, tp, tag } = useI18n();
  const [showGettingStarted, setShowGettingStarted] = useState(true);
  React.useEffect(() => {
    try {
      if (localStorage.getItem(GETTING_STARTED_KEY) === '1') setShowGettingStarted(false);
    } catch {
      // storage blocked: keep showing it
    }
  }, []);
  const [merging, setMerging] = useState(false);

  const duplicateGroups = useMemo(() => findDuplicateFamilyGroups(repertoires), [repertoires]);

  // Order set by dragging the cards; kept on this device.
  const { user, loginWithGoogle } = useAuth();
  const orderKey = `${ORDER_KEY}:${user?.id ?? 'guest'}`;
  const [order, setOrder] = useState<string[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  React.useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(orderKey) || '[]');
      setOrder(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      setOrder([]);
    }
  }, [orderKey]);
  const saveOrder = (next: string[]) => {
    setOrder(next);
    try {
      localStorage.setItem(orderKey, JSON.stringify(next));
    } catch {
      // storage blocked: the order holds until reload
    }
  };

  // Group repertoires by White and Black
  const ordered = useMemo(() => applyOrder(repertoires, order), [repertoires, order]);
  const whiteReps = useMemo(() => ordered.filter((r) => r.color === 'white'), [ordered]);
  const blackReps = useMemo(() => ordered.filter((r) => r.color === 'black'), [ordered]);

  // Only positions the user is drilled on count: cards also exist for opponent moves.
  const targets = useMemo(() => drillTargets(repertoires, allEdges), [repertoires, allEdges]);
  const cards = useMemo(() => drillCards(allCards, targets), [allCards, targets]);

  // Telemetry computation using real due cards & lapses
  const { totalDueCount, totalMistakesCount, topDueRepertoire } = useMemo(() => {
    const now = Date.now();
    const due = cards.filter((c) => isCardDueForReview(c, now));
    const mistakes = cards.filter((c) => c.lapses > 0);

    // Find repertoire with the most due cards
    const repDueMap = new Map<string, number>();
    for (const card of due) {
      const repId =
        card.repertoireId ||
        allEdges.find((e) => e.toNodeId === card.nodeId)?.repertoireId;
      if (repId) {
        repDueMap.set(repId, (repDueMap.get(repId) || 0) + 1);
      }
    }

    let topRep: Repertoire | null = null;
    let maxDue = -1;
    for (const rep of repertoires) {
      const count = repDueMap.get(rep.id) || 0;
      if (count > maxDue) {
        maxDue = count;
        topRep = rep;
      }
    }

    return {
      totalDueCount: due.length,
      totalMistakesCount: mistakes.length,
      topDueRepertoire: topRep || repertoires[0] || null,
    };
  }, [cards, allEdges, repertoires]);

  // Compute telemetry and stats for an individual repertoire (scoped strictly to user's own color moves)
  const getRepTelemetry = (rep: Repertoire) => {
    const repEdges = allEdges.filter((e) => e.repertoireId === rep.id);
    const effectiveTargetIds = targets.get(rep.id) ?? new Set<string>();

    const repCards = cards.filter(
      (c) =>
        effectiveTargetIds.has(c.nodeId) &&
        (!c.repertoireId || c.repertoireId === rep.id)
    );

    const totalLines = effectiveTargetIds.size;
    const learnedCards = repCards.filter((c) => c.reps > 0);
    const dueCards = repCards.filter((c) => isCardDueForReview(c));
    const mistakesCount = repCards.filter((c) => c.lapses > 0).length;

    const progressPercent = totalLines > 0
      ? Math.min(100, Math.round((learnedCards.length / totalLines) * 100))
      : 0;

    const rootEdges = repEdges.filter((e) => e.fromNodeId.includes('rnbqkbnr/pppppppp'));
    const chaptersCount = Math.max(rootEdges.length, repEdges.length > 0 ? 1 : 0);
    const mix = levelMix(repCards, totalLines);

    return {
      totalLines,
      learnedCount: learnedCards.length,
      dueCount: dueCards.length,
      mistakesCount,
      progressPercent,
      chaptersCount,
      levels: mix.levels,
      repCards,
    };
  };

  const forecast = useMemo(() => dueForecast(cards), [cards]);
  const lastReview = useMemo(() => lastReviewedAt(cards), [cards]);
  const learnedTotal = useMemo(() => cards.filter((c) => c.reps > 0).length, [cards]);
  const dayFmt = useMemo(() => new Intl.DateTimeFormat(tag, { weekday: 'short' }), [tag]);
  const nextDue = forecast.slice(1).find((d) => d.count > 0);

  const gamesCount = useLiveQuery(() => db.games.count(), []) ?? 0;
  const deviationsCount = useLiveQuery(() => db.deviations.count(), []) ?? 0;
  const [scouted, setScouted] = useState(false);
  const [mistakesSolved, setMistakesSolved] = useState(0);
  React.useEffect(() => {
    setScouted(loadSavedOpponents().length > 0);
    try {
      const raw = localStorage.getItem('cc_mistakes_solved');
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setMistakesSolved(parsed.length);
    } catch {
      setMistakesSolved(0);
    }
  }, []);
  const firstLearnAt = useMemo(() => cards.filter((c) => c.reps > 0).map((c) => c.dueDate).sort((a, b) => a - b)[0], [cards]);

  const steps: Array<{ done: boolean; label: string; cta: string; Icon: typeof BookOpen; tint: string; action: () => void; note?: string }> = [
    { done: learnedTotal > 0, label: t('First lines'), cta: repertoires.length ? t('Learn') : t('Browse Library'), Icon: GraduationCap, tint: 'text-ink bg-ink/12', action: () => (topDueRepertoire ? onSelectRepertoire(topDueRepertoire.id) : onOpenLibrary?.()) },
    { done: Boolean(user), label: t('Your account'), cta: t('Sign in'), Icon: UserRound, tint: 'text-win bg-win/12', action: () => loginWithGoogle('/repertoire') },
    { done: gamesCount > 0, label: t('Your games'), cta: t('See my games'), Icon: Swords, tint: 'text-warn bg-warn/12', action: () => onNavigate?.('games') },
    { done: deviationsCount > 0 || mistakesSolved > 0, label: t('Your mistakes'), cta: t('Find my mistakes'), Icon: Target, tint: 'text-loss bg-loss/12', action: () => onNavigate?.('blunder-review') },
    { done: scouted, label: t('Scouting'), cta: t('Scout a player'), Icon: ScanSearch, tint: 'text-ink bg-ink/12', action: () => onNavigate?.('scout') },
    {
      done: cards.some((c) => c.reps > 1),
      label: t('First review'),
      cta: t('Review'),
      Icon: Repeat,
      tint: 'text-win bg-win/12',
      action: () => onStartReview?.(topDueRepertoire?.id),
      note: learnedTotal > 0 && firstLearnAt ? relativeDue(firstLearnAt, t) : undefined,
    },
  ];
  const stepsDone = steps.filter((x) => x.done).length;

  const thumbnails = useMemo(() => {
    const byRep = new Map<string, RepertoireEdge[]>();
    for (const e of allEdges) {
      const list = byRep.get(e.repertoireId);
      if (list) list.push(e);
      else byRep.set(e.repertoireId, [e]);
    }
    return new Map(repertoires.map((r) => [r.id, repertoireThumbnail(byRep.get(r.id) ?? [])]));
  }, [repertoires, allEdges]);

  const reorder = (ids: string[]) => {
    // Keep the other colour's ids in place so one saved list covers both groups.
    const others = order.filter((id) => !ids.includes(id));
    saveOrder([...ids, ...others]);
  };

  const renderGroup = (title: string, color: 'white' | 'black', reps: Repertoire[]) => {
    const ids = reps.map((r) => r.id);
    return (
      <section aria-labelledby={`reps-${color}`}>
        <div className="mb-3 flex items-center gap-2">
          <ChessKingIcon color={color} size={18} />
          <h3 id={`reps-${color}`} className="text-sm font-semibold text-fg">
            {title}
          </h3>
          <span className="rounded-md bg-sunken px-1.5 text-xs text-fg-3 tabular-nums">{reps.length}</span>
        </div>
        {reps.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {reps.map((rep) => {
              const stats = getRepTelemetry(rep);
              return (
                <RepertoireCard
                  key={rep.id}
                  rep={rep}
                  stats={stats}
                  thumbnail={thumbnails.get(rep.id) ?? { fen: STARTING_POSITION }}
                  dragging={dragId === rep.id}
                  dropTarget={overId === rep.id && dragId !== null && dragId !== rep.id}
                  onOpen={() => onSelectRepertoire(rep.id)}
                  onOpenPgnModal={onOpenPgnModal}
                  onMove={(delta) => reorder(moveBy(ids, rep.id, delta))}
                  dragHandlers={{
                    onDragStart: (e) => {
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', rep.id);
                      setDragId(rep.id);
                    },
                    onDragEnd: () => {
                      setDragId(null);
                      setOverId(null);
                    },
                    onDragOver: (e) => {
                      // Only reorder inside one colour group.
                      if (!dragId || !ids.includes(dragId)) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (overId !== rep.id) setOverId(rep.id);
                    },
                    onDrop: (e) => {
                      e.preventDefault();
                      if (dragId && ids.includes(dragId)) reorder(moveBefore(ids, dragId, rep.id));
                      setDragId(null);
                      setOverId(null);
                    },
                  }}
                />
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="w-full rounded-xl border border-dashed border-line-strong p-5 text-left text-sm text-fg-2 transition-colors hover:border-ink hover:text-fg"
          >
            {color === 'white' ? t('No White repertoire yet.') : t('No Black repertoire yet.')} <span className="font-semibold text-ink">{t('Create one')}</span>
          </button>
        )}
      </section>
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-8">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,4fr)]">
        <section aria-labelledby="due-heading" className="rounded-xl border border-line bg-surface p-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 id="due-heading" className="text-sm font-medium text-fg-2">
                {t('Due for review')}
              </h2>
              <p className="mt-1 font-narrow text-5xl font-bold leading-none text-fg tabular-nums">{totalDueCount}</p>
              <p className="mt-2 text-xs text-fg-2">
                {totalDueCount > 0
                  ? topDueRepertoire
                    ? t('Mostly {name}', { name: topDueRepertoire.name })
                    : t('Across your repertoire')
                  : nextDue
                  ? t('Nothing due now. Next reviews {day}.', { day: dayFmt.format(nextDue.day) })
                  : t('Nothing scheduled. Learn new lines to fill the queue.')}
              </p>
              {lastReview && (
                <p className="mt-1 text-xs text-fg-3">{t('Last review {when}', { when: relativeDay(lastReview, t) })}</p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onStartReview?.(topDueRepertoire?.id)}
                  disabled={totalDueCount === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:bg-fg/10 disabled:text-fg-3"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {t('Start review')}
                </button>
                {totalDueCount === 0 && topDueRepertoire && (
                  <button
                    type="button"
                    onClick={() => onSelectRepertoire(topDueRepertoire.id)}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-line px-4 py-2 text-sm font-semibold text-fg transition-colors hover:bg-sunken"
                  >
                    {t('Learn new lines')}
                  </button>
                )}
              </div>
            </div>
            <div className="w-full sm:max-w-[300px]">
              <p className="mb-2 text-xs text-fg-3">{t('Next 7 days')}</p>
              <ColumnChart
                label={t('Reviews due over the next 7 days')}
                height={104}
                emptyText={t('No reviews scheduled this week')}
                data={forecast.map((d, i) => ({
                  key: String(d.day),
                  label: i === 0 ? t('Today') : dayFmt.format(d.day),
                  value: d.count,
                  highlight: i === 0,
                }))}
              />
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <section aria-labelledby="mistakes-heading" className="rounded-xl border border-line bg-surface p-5">
            <h2 id="mistakes-heading" className="text-sm font-medium text-fg-2">
              {t('Missed moves to drill')}
            </h2>
            <div className="mt-1 flex items-end justify-between gap-3">
              <p className="font-narrow text-4xl font-bold leading-none text-fg tabular-nums">{totalMistakesCount}</p>
              <button
                type="button"
                onClick={onDrillMistakes}
                disabled={totalMistakesCount === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:cursor-not-allowed disabled:text-fg-3"
              >
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
                {t('Drill them')}
              </button>
            </div>
            <p className="mt-2 text-xs text-fg-3">{t('Positions you got wrong at least once.')}</p>
          </section>

          <section aria-labelledby="coverage-heading" className="rounded-xl border border-line bg-surface p-5">
            <div className="flex items-center gap-1.5">
              <h2 id="coverage-heading" className="text-sm font-medium text-fg-2">
                {t('Repertoire learned')}
              </h2>
              <InfoTip
                label={t('How levels work')}
                title={t('How levels work')}
                widthClassName="w-72"
                popoverWidth={288}
                content={
                  <>
                    <p>{t('Each position you drill climbs a level when you play the right move, and comes back after a longer break:')}</p>
                    <ul className="mt-1.5 space-y-0.5 tabular-nums">
                      {SRS_STEP_DAYS.map((d, i) => (
                        <li key={d} className="flex items-center gap-2">
                          <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${LEVEL_COLORS[i]}`} />
                          <span className="font-semibold text-fg">Lv{i + 1}</span>
                          <span>{t('review again after {n}d', { n: d })}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1.5">{t('A wrong move sends the position back to Lv1. New means you have not drilled it yet. Reach Lv5 and you know the line by heart.')}</p>
                  </>
                }
              />
            </div>
            {(() => {
              const all = levelMix(cards, repertoires.reduce((s, r) => s + getRepTelemetry(r).totalLines, 0));
              const studied = all.total - all.unseen;
              const pct = all.total > 0 ? Math.round((studied / all.total) * 100) : 0;
              return (
                <>
                  <p className="mt-1 font-narrow text-4xl font-bold leading-none text-fg tabular-nums">
                    {pct}
                    <span className="text-xl text-fg-3">%</span>
                  </p>
                  <StackedBar
                    className="mt-3"
                    segments={[
                      ...all.levels
                        .map((value, i) => ({ value, className: LEVEL_COLORS[i], label: `Lv${i + 1}` }))
                        .reverse(),
                      { value: all.unseen, className: 'bg-transparent', label: t('New') },
                    ]}
                  />
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                    <LegendDot className="bg-fg/15">
                      {t('New')} <span className="tabular-nums">{all.unseen}</span>
                    </LegendDot>
                    {all.levels.map((n, i) => (
                      <LegendDot key={i} className={LEVEL_COLORS[i]}>
                        Lv{i + 1} <span className="tabular-nums">{n}</span>
                      </LegendDot>
                    ))}
                  </div>
                </>
              );
            })()}
          </section>
        </div>
      </div>

      {showGettingStarted && stepsDone < steps.length && (() => {
        const current = steps.findIndex((x) => !x.done);
        const left = steps.length - stepsDone;
        const R = 22;
        const C = 2 * Math.PI * R;
        return (
          <section aria-labelledby="start-heading" className="relative rounded-xl border border-line bg-surface px-5 pb-5 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowGettingStarted(false);
                try {
                  localStorage.setItem(GETTING_STARTED_KEY, '1');
                } catch {
                  // storage blocked: hidden for this visit only
                }
              }}
              className="absolute right-3 top-3 rounded-md p-1.5 text-fg-3 transition-colors hover:bg-fg/5 hover:text-fg"
              aria-label={t('Dismiss getting started')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-3.5">
              <span className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                <svg viewBox="0 0 52 52" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="26" cy="26" r={R} fill="none" strokeWidth="4" className="stroke-fg/10" />
                  <circle
                    cx="26"
                    cy="26"
                    r={R}
                    fill="none"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="stroke-win transition-[stroke-dashoffset] duration-500"
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - stepsDone / steps.length)}
                  />
                </svg>
                <span className="text-sm font-bold tabular-nums text-fg">
                  {stepsDone}/{steps.length}
                </span>
              </span>
              <div>
                <h2 id="start-heading" className="font-narrow text-lg font-bold text-fg">{t('Getting started')}</h2>
                <p className="text-xs text-fg-2 tabular-nums">{tp(left, '{n} step to go', '{n} steps to go')}</p>
              </div>
            </div>

            <ol className="relative mt-5 grid gap-y-6 pt-10 grid-cols-3 sm:grid-cols-6">
              {steps.map((step, i) => {
                const isCurrent = i === current;
                const Icon = step.Icon;
                const nextDone = steps[i + 1]?.done;
                return (
                  <li key={step.label} className="relative flex flex-col items-center">
                    {/* Connector to the next step: solid green between two done steps. */}
                    {i < steps.length - 1 && (
                      <span
                        aria-hidden="true"
                        // From this node's edge to the next one's, with a small gap: the line never runs under a node.
                        style={{ left: 'calc(50% + 32px)', width: 'calc(100% - 64px)' }}
                        className={`absolute top-6 hidden h-[3px] -translate-y-1/2 rounded-full sm:block ${step.done && nextDone ? 'bg-win' : step.done ? 'bg-win/35' : 'bg-fg/10'}`}
                      />
                    )}
                    {isCurrent && (
                      <button
                        type="button"
                        onClick={step.action}
                        className="absolute -top-10 z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-raised px-3 py-1.5 text-xs font-bold text-fg transition-colors hover:border-ink"
                      >
                        {step.cta}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        <span aria-hidden="true" className="absolute -bottom-[5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-line-strong bg-raised" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={step.action}
                      disabled={step.done}
                      aria-current={isCurrent ? 'step' : undefined}
                      aria-label={step.done ? t('{step}: done', { step: step.label }) : step.label}
                      className={`relative z-[1] flex h-12 w-12 items-center justify-center rounded-full bg-surface transition-colors disabled:cursor-default ${
                        isCurrent ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''
                      }`}
                    >
                      {/* Every node is the same 48px disc; only its fill and icon change. */}
                      <span
                        className={`flex h-12 w-12 items-center justify-center rounded-full ${
                          step.done ? 'bg-win text-surface' : `${step.tint} ${isCurrent ? '' : 'hover:brightness-125'}`
                        }`}
                      >
                        {step.done ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
                      </span>
                    </button>
                    <span className={`mt-2.5 text-center text-xs font-semibold leading-tight ${step.done ? 'text-fg-3' : 'text-fg'}`}>{step.label}</span>
                    {step.note && !step.done && (
                      <span className="mt-1 rounded-md border border-line px-1.5 py-0.5 text-2xs font-semibold text-fg-2">{step.note}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })()}

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h2 className="font-narrow text-xl font-bold text-fg">{t('Your repertoires')}</h2>
          </div>
          <div className="flex gap-2">
            {onOpenBuildFromGames && (
              <button
                type="button"
                onClick={onOpenBuildFromGames}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg hover:bg-sunken"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t('Build from games')}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t('New repertoire')}
            </button>
          </div>
        </div>
        {duplicateGroups.length > 0 && onMergeRepertoires && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs text-fg-2">
              <GitMerge className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
              <span>
                {t('Same-family repertoires found: {names}. Branches belong together as chapters in one repertoire.', {
                  names: duplicateGroups.map((g) => g.primary.name).join(', '),
                })}
              </span>
            </div>
            <button
              type="button"
              disabled={merging}
              onClick={async () => {
                setMerging(true);
                try {
                  for (const g of duplicateGroups) {
                    await onMergeRepertoires(
                      g.primary.id,
                      g.duplicates.map((d) => d.id)
                    );
                  }
                } finally {
                  setMerging(false);
                }
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:opacity-60 cursor-pointer"
            >
              <GitMerge className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{merging ? t('Merging…') : t('Merge into chapters')}</span>
            </button>
          </div>
        )}
        {repertoires.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-line-strong bg-surface p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto max-w-md space-y-1.5">
              <h3 className="font-narrow text-xl font-bold text-fg">
                {t('Your repertoire library is empty')}
              </h3>
              <p className="text-sm text-fg-2 leading-relaxed">
                {t('Add a curated opening course from the Library, build one directly from your Chess.com or Lichess games, or import your own PGN.')}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {onOpenLibrary && (
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('Browse Library')}</span>
                </button>
              )}
              {onOpenBuildFromGames && (
                <button
                  type="button"
                  onClick={onOpenBuildFromGames}
                  className="inline-flex items-center gap-2 rounded-lg border border-line-strong bg-canvas px-4 py-2 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
                  <span>{t('Build from my games')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="inline-flex items-center gap-2 rounded-lg border border-line-strong bg-canvas px-4 py-2 text-xs font-semibold text-fg transition-colors hover:border-ink hover:bg-raised cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                <span>{t('Create or import PGN')}</span>
              </button>
            </div>
            {onOpenOnboarding && (
              <p className="pt-1 text-xs text-fg-3">
                {t('Want a quick scan of your public games first?')}{' '}
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  className="font-semibold text-ink hover:underline cursor-pointer"
                >
                  {t('Get opening insights')}
                </button>
              </p>
            )}
          </section>
        ) : (
          <>
            {whiteReps.length > 0 || blackReps.length === 0 ? renderGroup(t('White'), 'white', whiteReps) : null}
            {blackReps.length > 0 || whiteReps.length === 0 ? renderGroup(t('Black'), 'black', blackReps) : null}
          </>
        )}
        {user?.limited && <PremiumBanner />}
      </div>
    </div>
  );
}

/** When a due date falls, in words: "Today", "Tomorrow", "In 3 days". */
function relativeDue(ts: number, t: Translator): string {
  const days = Math.round((new Date(ts).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 0) return t('Today');
  if (days === 1) return t('Tomorrow');
  return t('In {n} days', { n: days });
}

function relativeDay(ts: number, t: Translator): string {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 0) return t('today');
  if (days === 1) return t('yesterday');
  return t('{n} days ago', { n: days });
}
