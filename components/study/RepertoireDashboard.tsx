'use client';

import type { Translator } from '@/lib/i18n';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Sparkles, Target, BookOpen, Plus, GitMerge, GraduationCap } from 'lucide-react';
import { ChessKingIcon } from '@/components/icons/ChessPieceIcons';
import { StackedBar, LegendDot } from './charts';
import { drillCards, drillTargets, lastReviewedAt, levelMix } from '@/lib/fsrs/dashboard';
import { InfoTip } from './InfoTip';
import RepertoireCard, { LEVEL_COLORS } from './RepertoireCard';
import PremiumBanner from './PremiumBanner';
import { useAuth } from '@/lib/auth/useAuth';
import { applyOrder, moveBefore, moveBy, repertoireThumbnail } from '@/lib/chess/repertoireOrder';
import { findDuplicateFamilyGroups } from '@/lib/chess/openingFamily';
import type { Repertoire, FSRSCard, RepertoireEdge } from '@/types/chess';
import { SRS_STEP_DAYS, isCardDueForReview } from '@/lib/fsrs/scheduler';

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
}: RepertoireDashboardProps) {
  const { t } = useI18n();
  const [merging, setMerging] = useState(false);

  const duplicateGroups = useMemo(() => findDuplicateFamilyGroups(repertoires), [repertoires]);

  // Order set by dragging the cards; kept on this device.
  const { user } = useAuth();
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

  const lastReview = useMemo(() => lastReviewedAt(cards), [cards]);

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
                <motion.div
                  key={rep.id}
                  layout
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                >
                  <RepertoireCard
                    rep={rep}
                    stats={stats}
                    thumbnail={thumbnails.get(rep.id) ?? { fen: STARTING_POSITION }}
                    dragging={dragId === rep.id}
                    dropTarget={false}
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
                        if (!dragId || !ids.includes(dragId)) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragId !== rep.id) {
                          reorder(moveBefore(ids, dragId, rep.id));
                        }
                      },
                      onDrop: (e) => {
                        e.preventDefault();
                        setDragId(null);
                        setOverId(null);
                      },
                    }}
                  />
                </motion.div>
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
    <div className="mx-auto w-full max-w-[1280px] space-y-6">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-narrow text-3xl font-bold tracking-tight text-fg">
              {t('My Repertoire')}
            </h1>
            {lastReview && (
              <p className="mt-0.5 text-xs text-fg-3">
                {t('Last review {when}', { when: relativeDay(lastReview, t) })}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenLibrary && (
              <button
                type="button"
                onClick={onOpenLibrary}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                {t('Browse Library')}
              </button>
            )}
            {onOpenBuildFromGames && (
              <button
                type="button"
                onClick={onOpenBuildFromGames}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t('Build from games')}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t('New repertoire')}
            </button>
          </div>
        </div>

        {repertoires.length > 0 && (() => {
          const all = levelMix(cards, repertoires.reduce((s, r) => s + getRepTelemetry(r).totalLines, 0));
          const studied = all.total - all.unseen;
          const pct = all.total > 0 ? Math.round((studied / all.total) * 100) : 0;
          return (
            <section
              aria-label={t('Repertoire overview')}
              className="flex flex-col gap-4 rounded-2xl border border-line bg-surface px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-fg-2">
                      {t('Repertoire learned')}
                    </span>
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
                  <span className="font-narrow text-xl font-bold tabular-nums text-fg">
                    {pct}%{' '}
                    <span className="font-sans text-xs font-normal text-fg-3">
                      ({studied}/{all.total})
                    </span>
                  </span>
                  <div className="hidden flex-wrap gap-x-2.5 gap-y-1 sm:flex">
                    {all.levels.map((n, i) => (
                      <LegendDot key={i} className={LEVEL_COLORS[i]}>
                        Lv{i + 1} <span className="tabular-nums">{n}</span>
                      </LegendDot>
                    ))}
                  </div>
                </div>
                <StackedBar
                  segments={[
                    ...all.levels
                      .map((value, i) => ({ value, className: LEVEL_COLORS[i], label: `Lv${i + 1}` }))
                      .reverse(),
                    { value: all.unseen, className: 'bg-transparent', label: t('New') },
                  ]}
                />
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {totalMistakesCount > 0 && (
                  <button
                    type="button"
                    onClick={onDrillMistakes}
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold tabular-nums"
                  >
                    <Target className="h-3.5 w-3.5 text-loss" aria-hidden="true" />
                    {t('Missed moves')} ({totalMistakesCount})
                  </button>
                )}
                {totalDueCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => onStartReview?.(topDueRepertoire?.id)}
                    className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold tabular-nums"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('Start review')} ({totalDueCount})
                  </button>
                ) : topDueRepertoire ? (
                  <button
                    type="button"
                    onClick={() => onSelectRepertoire(topDueRepertoire.id)}
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold"
                  >
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('Learn new lines')}
                  </button>
                ) : null}
              </div>
            </section>
          );
        })()}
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

function relativeDay(ts: number, t: Translator): string {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 0) return t('today');
  if (days === 1) return t('yesterday');
  return t('{n} days ago', { n: days });
}
