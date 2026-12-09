'use client';

import React, { useMemo } from 'react';
import {
  BookOpen,
  GraduationCap,
  RotateCcw,
  Brain,
  Eye,
  Settings,
  Edit2,
  MoreVertical,
  Flame,
  Clock,
  Target,
  Library,
  ChevronRight,
  CheckCircle2
} from 'lucide-react';
import { CastleTurret } from '@phosphor-icons/react';
import { ChessKnightIcon } from '@/components/icons/ChessPieceIcons';
import type { Repertoire, RepertoireNode, RepertoireEdge, FSRSCard } from '@/types/chess';
import { RepertoireDAG } from '@/lib/chess/dag';
import {
  extractRepertoireLines,
  buildRepertoireChapters,
} from '@/lib/chess/repertoireTree';
import { isCardDueForReview, loadSrsSettings } from '@/lib/fsrs/scheduler';
import { computeRepertoireCoverage } from '@/lib/chess/chessbookBuilder';

interface RepertoireDetailProps {
  repertoire: Repertoire;
  allNodes: RepertoireNode[];
  allEdges: RepertoireEdge[];
  allCards: FSRSCard[];
  onStartTraining: (mode: 'learn' | 'review' | 'overstudy', filterNodeIds?: string[]) => void;
  onOpenGraph: () => void;
  onSelectChapter: (chapterLineMoves: string[]) => void;
  onEditRepertoire?: () => void;
  onOpenSettings?: () => void;
}

function formatLastReviewed(ts: number): string {
  if (!ts || ts <= 0) return 'Not reviewed yet';
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function RepertoireDetail({
  repertoire,
  allNodes,
  allEdges,
  allCards,
  onStartTraining,
  onOpenGraph,
  onSelectChapter,
  onEditRepertoire,
  onOpenSettings,
}: RepertoireDetailProps) {
  const srsSettings = useMemo(() => loadSrsSettings(repertoire.id), [repertoire.id]);

  // Repertoire edges
  const repEdges = useMemo(() => {
    return allEdges.filter((e) => e.repertoireId === repertoire.id);
  }, [allEdges, repertoire.id]);

  // Filter strictly to moves played BY repertoire.color (active side in FEN fromNodeId)
  const userMoveTargetIds = useMemo(() => {
    const colorChar = repertoire.color === 'white' ? 'w' : 'b';
    const set = new Set<string>();
    for (const e of repEdges) {
      const fenTurn = e.fromNodeId.split(' ')[1];
      if (fenTurn === colorChar) {
        set.add(e.toNodeId);
      }
    }
    return set.size > 0 ? set : new Set(repEdges.map((e) => e.toNodeId));
  }, [repEdges, repertoire.color]);

  // Associated FSRS cards scoped strictly to this repertoire's user positions
  const repCards = useMemo(() => {
    return allCards.filter(
      (c) =>
        userMoveTargetIds.has(c.nodeId) &&
        (!c.repertoireId || c.repertoireId === repertoire.id)
    );
  }, [allCards, userMoveTargetIds, repertoire.id]);

  const dueCards = useMemo(() => {
    const now = Date.now();
    return repCards.filter((c) => isCardDueForReview(c, now));
  }, [repCards]);

  const learnedCards = useMemo(() => {
    return repCards.filter((c) => c.reps > 0);
  }, [repCards]);

  const newCardsCount = Math.max(0, userMoveTargetIds.size - learnedCards.length);

  // Overall progress computed strictly from real D1/Dexie user-position counts
  const totalUserMoves = userMoveTargetIds.size;
  const learnedCount = learnedCards.length;
  const progressPercent =
    totalUserMoves > 0 ? Math.min(100, Math.round((learnedCount / totalUserMoves) * 100)) : 0;

  const lastReviewedTs = useMemo(() => {
    return repCards.reduce((max, c) => Math.max(max, c.lastReview || 0), 0);
  }, [repCards]);

  const accuracyPct = useMemo(() => {
    if (learnedCards.length === 0) return null;
    const clean = learnedCards.filter((c) => c.lapses === 0).length;
    return Math.round((clean / learnedCards.length) * 100);
  }, [learnedCards]);

  // Build Chapters & Variations + Chessbook Coverage dynamically
  const { chapters, coverage } = useMemo(() => {
    const dag = new RepertoireDAG(allNodes, allEdges);
    const lines = repEdges.length > 0 ? extractRepertoireLines(dag, repertoire.id) : [];
    const chaps = buildRepertoireChapters(lines, repertoire.color, repCards);
    const cov = computeRepertoireCoverage(dag, repertoire.id, repertoire.color, 50);
    return { chapters: chaps, coverage: cov };
  }, [allNodes, allEdges, repertoire.id, repertoire.color, repEdges.length, repCards]);

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 py-6 select-none text-fg">
      {/* ========================================================================= */}
      {/* HERO HEADER CARD (MATCHING SCREENSHOT 2) */}
      {/* ========================================================================= */}
      <div className="mb-10 rounded-2xl border border-fg/[0.08] bg-surface/95 p-6 backdrop-blur-xl">
        <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
          <div className="flex gap-5 items-start">
            {/* Cover Illustration Artwork */}
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-fg/10 flex items-center justify-center">
              <CastleTurret size={48} weight="duotone" className="text-fg drop-shadow-md" />
              <div className="absolute bottom-2 right-2 p-1 rounded-lg bg-sunken border border-fg/10">
                <ChessKnightIcon color={repertoire.color} size={16} />
              </div>
            </div>

            {/* Title & Metadata */}
            <div>
              <span className="block text-2xs font-bold text-fg-2">
                {repertoire.color.toUpperCase()} REPERTOIRE
              </span>

              <div className="flex items-center gap-2.5 mt-0.5">
                <h1 className="text-2xl font-extrabold text-fg tracking-tight">
                  {repertoire.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-md bg-ink/10 px-2 py-0.5 text-2xs font-semibold text-ink border border-ink/20">
                  <Library className="h-3 w-3" /> Library
                </span>
              </div>

              {/* Telemetry row with real database metrics */}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-fg">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-ink" />
                  {learnedCount}/{totalUserMoves} positions learned
                </span>
                <span className="flex items-center gap-1.5 text-ink">
                  <span className="h-2 w-2 rounded-full bg-ink" />
                  {coverage.coveragePercent}% Chessbook coverage
                </span>
                <span className="flex items-center gap-1 text-ink font-semibold">
                  <Flame className="h-3.5 w-3.5" />
                  {srsSettings.mode === 'steps' ? `SRS ${srsSettings.stepsDays.join('·')}d` : 'FSRS-6'}
                </span>
                <span className="flex items-center gap-1 text-fg-2">
                  <Clock className="h-3.5 w-3.5" /> {formatLastReviewed(lastReviewedTs)}
                </span>
                {accuracyPct !== null && (
                  <span className="flex items-center gap-1 text-win font-semibold">
                    <Target className="h-3.5 w-3.5" /> {accuracyPct}% retention
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Top Right Actions */}
          <div className="flex items-center gap-2 self-start">
            {onEditRepertoire && (
              <button
                type="button"
                onClick={onEditRepertoire}
                className="flex items-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3 py-1.5 text-xs font-semibold text-fg transition-colors cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span>Edit repertoire</span>
              </button>
            )}
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 text-fg-2 hover:text-fg transition-colors cursor-pointer"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar with real % done */}
        <div className="mt-6 flex items-center gap-4">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-fg/10">
            <div
              className="h-full rounded-full transition duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-xs font-bold text-fg-2 whitespace-nowrap">
            {progressPercent}% mastered
          </span>
        </div>

        {/* Action Buttons Row */}
        <div className="mt-6 pt-5 border-t border-fg/[0.06] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Learn Button */}
            <button
              type="button"
              onClick={() => onStartTraining('learn')}
              className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold bg-ink text-on-ink transition hover:bg-ink-strong active:scale-[0.98] cursor-pointer"
            >
              <GraduationCap className="h-4 w-4 stroke-[2.5]" />
              <span>Learn</span>
              <span className="rounded-full bg-sunken px-1.5 py-0.2 text-2xs font-black">
                {newCardsCount}
              </span>
            </button>

            {/* Review Button */}
            <button
              type="button"
              onClick={() => onStartTraining('review')}
              className="flex items-center gap-2 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-4 py-2.5 text-xs font-semibold text-fg transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-ink" />
              <span>Review</span>
              {dueCards.length > 0 && (
                <span className="rounded-full bg-ink/20 px-1.5 py-0.2 text-2xs font-bold text-ink">
                  {dueCards.length}
                </span>
              )}
            </button>

            {/* Overstudy Button */}
            <button
              type="button"
              onClick={() => onStartTraining('overstudy')}
              className="flex items-center gap-2 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-4 py-2.5 text-xs font-semibold text-fg transition-colors cursor-pointer"
            >
              <Brain className="h-3.5 w-3.5 text-ink" />
              <span>Overstudy</span>
              <span className="text-fg-2 text-xs">{totalUserMoves}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-fg-2">
            <button
              type="button"
              onClick={onOpenGraph}
              className="flex items-center gap-1.5 hover:text-fg transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>View in Graph</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 hover:text-fg transition-colors cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>SRS Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CHAPTERS SECTION (MATCHING SCREENSHOT 2) */}
      {/* ========================================================================= */}
      <div>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-fg tracking-tight">Chapters</h2>
          <span className="text-xs font-medium text-fg-2">{chapters.length} chapters</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {chapters.map((chap) => (
            <div
              key={chap.id}
              onClick={() =>
                onSelectChapter(
                  chap.keyMoves.length > 0
                    ? chap.keyMoves
                    : chap.lines[0]?.moves.map((m) => m.san) || []
                )
              }
              className="group flex flex-col justify-between rounded-2xl border border-fg/[0.08] bg-surface/90 p-5 backdrop-blur-md transition hover:border-fg/20 hover:bg-raised cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-3.5 items-start">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink/10 text-ink border border-ink/20">
                    <BookOpen className="h-4 w-4" />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-fg group-hover:text-ink transition-colors">
                      {chap.title}
                    </h3>
                    <p className="text-xs text-fg-2 mt-0.5">
                      {chap.subtitle}. {chap.learnedCount} of {chap.totalPositions} positions learned, {chap.lines.length} lines
                    </p>
                  </div>
                </div>

                {/* Circular Progress Badge */}
                <div className="shrink-0 flex items-center justify-center">
                  {chap.progressPercent === 100 ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-win/15 border border-win/30 text-win font-bold text-2xs">
                      100%
                    </div>
                  ) : chap.progressPercent > 0 ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ink/15 border border-ink/30 text-ink font-bold text-2xs">
                      {chap.progressPercent}%
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-fg/5 border border-fg/10 text-fg-3 font-medium text-2xs">
                      0%
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Action Pill */}
              <div className="mt-5 flex items-center justify-between pt-3 border-t border-fg/[0.04]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartTraining(chap.actionType, chap.allNodeIds);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    chap.actionType === 'review'
                      ? 'bg-ink/20 border border-ink/40 text-ink hover:bg-ink/30'
                      : chap.actionType === 'overstudy'
                        ? 'border border-fg/10 bg-fg/5 hover:bg-fg/10 text-fg'
                        : 'bg-win/20 border border-win/40 text-win hover:bg-win/30'
                  }`}
                >
                  {chap.actionType === 'review' ? (
                    <RotateCcw className="h-3.5 w-3.5 text-ink" />
                  ) : chap.actionType === 'overstudy' ? (
                    <Brain className="h-3.5 w-3.5 text-ink" />
                  ) : (
                    <GraduationCap className="h-3.5 w-3.5 text-win" />
                  )}
                  <span>
                    {chap.actionType === 'review'
                      ? 'Review'
                      : chap.actionType === 'overstudy'
                        ? 'Overstudy'
                        : 'Learn'}
                  </span>
                  <span className="rounded-full bg-sunken px-1 py-0.1 text-2xs font-bold">
                    {chap.actionCount}
                  </span>
                </button>

                <ChevronRight className="h-4 w-4 text-fg-3 group-hover:translate-x-1 group-hover:text-fg transition" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
