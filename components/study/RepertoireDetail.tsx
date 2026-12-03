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
    <div className="w-full max-w-[1280px] mx-auto px-6 py-6 select-none text-white">
      {/* ========================================================================= */}
      {/* HERO HEADER CARD (MATCHING SCREENSHOT 2) */}
      {/* ========================================================================= */}
      <div className="mb-10 rounded-2xl border border-white/[0.08] bg-[#141B29]/95 p-6 backdrop-blur-xl shadow-xl">
        <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
          <div className="flex gap-5 items-start">
            {/* Cover Illustration Artwork */}
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#B45309] flex items-center justify-center shadow-lg">
              <CastleTurret size={48} weight="duotone" className="text-white drop-shadow-md" />
              <div className="absolute bottom-2 right-2 p-1 rounded-lg bg-black/40 border border-white/10 shadow-xs">
                <ChessKnightIcon color={repertoire.color} size={16} />
              </div>
            </div>

            {/* Title & Metadata */}
            <div>
              <span className="block text-[0.65rem] font-bold uppercase tracking-wider text-gray-400">
                {repertoire.color.toUpperCase()} REPERTOIRE
              </span>

              <div className="flex items-center gap-2.5 mt-0.5">
                <h1 className="text-2xl font-extrabold text-white tracking-tight">
                  {repertoire.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/10 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-300 border border-amber-400/20">
                  <Library className="h-3 w-3" /> Library
                </span>
              </div>

              {/* Telemetry row with real database metrics */}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-300">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  {learnedCount}/{totalUserMoves} positions learned
                </span>
                <span className="flex items-center gap-1.5 text-sky-400">
                  <span className="h-2 w-2 rounded-full bg-sky-400" />
                  {coverage.coveragePercent}% Chessbook coverage
                </span>
                <span className="flex items-center gap-1 text-amber-300 font-semibold">
                  <Flame className="h-3.5 w-3.5" />
                  {srsSettings.mode === 'steps' ? `SRS ${srsSettings.stepsDays.join('·')}d` : 'FSRS-6'}
                </span>
                <span className="flex items-center gap-1 text-gray-400">
                  <Clock className="h-3.5 w-3.5" /> {formatLastReviewed(lastReviewedTs)}
                </span>
                {accuracyPct !== null && (
                  <span className="flex items-center gap-1 text-emerald-400 font-semibold">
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
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-semibold text-gray-300 transition-colors cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span>Edit repertoire</span>
              </button>
            )}
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar with real % done */}
        <div className="mt-6 flex items-center gap-4">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-xs font-bold text-gray-400 whitespace-nowrap">
            {progressPercent}% mastered
          </span>
        </div>

        {/* Action Buttons Row */}
        <div className="mt-6 pt-5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Learn Button */}
            <button
              type="button"
              onClick={() => onStartTraining('learn')}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2.5 text-xs font-bold text-gray-950 transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-md"
            >
              <GraduationCap className="h-4 w-4 stroke-[2.5]" />
              <span>Learn</span>
              <span className="rounded-full bg-black/20 px-1.5 py-0.2 text-[0.65rem] font-black">
                {newCardsCount}
              </span>
            </button>

            {/* Review Button */}
            <button
              type="button"
              onClick={() => onStartTraining('review')}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-semibold text-gray-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
              <span>Review</span>
              {dueCards.length > 0 && (
                <span className="rounded-full bg-amber-400/20 px-1.5 py-0.2 text-[0.65rem] font-bold text-amber-300">
                  {dueCards.length}
                </span>
              )}
            </button>

            {/* Overstudy Button */}
            <button
              type="button"
              onClick={() => onStartTraining('overstudy')}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-semibold text-gray-200 transition-colors cursor-pointer"
            >
              <Brain className="h-3.5 w-3.5 text-purple-400" />
              <span>Overstudy</span>
              <span className="text-gray-400 text-xs">{totalUserMoves}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-gray-400">
            <button
              type="button"
              onClick={onOpenGraph}
              className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>View in Graph</span>
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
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
          <h2 className="text-lg font-bold text-white tracking-tight">Chapters</h2>
          <span className="text-xs font-medium text-gray-400">{chapters.length} chapters</span>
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
              className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#141B29]/90 p-5 backdrop-blur-md transition-all hover:border-white/20 hover:bg-[#182032] cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-3.5 items-start">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-amber-400 border border-amber-400/20">
                    <BookOpen className="h-4 w-4" />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                      {chap.title}
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {chap.subtitle} · {chap.learnedCount}/{chap.totalPositions} positions ({chap.lines.length} lines)
                    </p>
                  </div>
                </div>

                {/* Circular Progress Badge */}
                <div className="shrink-0 flex items-center justify-center">
                  {chap.progressPercent === 100 ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold text-[0.7rem]">
                      100%
                    </div>
                  ) : chap.progressPercent > 0 ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 font-bold text-[0.7rem]">
                      {chap.progressPercent}%
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-gray-500 font-medium text-[0.7rem]">
                      0%
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Action Pill */}
              <div className="mt-5 flex items-center justify-between pt-3 border-t border-white/[0.04]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartTraining(chap.actionType, chap.allNodeIds);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    chap.actionType === 'review'
                      ? 'bg-amber-400/20 border border-amber-400/40 text-amber-300 hover:bg-amber-400/30'
                      : chap.actionType === 'overstudy'
                        ? 'border border-white/10 bg-white/5 hover:bg-white/10 text-gray-300'
                        : 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                  }`}
                >
                  {chap.actionType === 'review' ? (
                    <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
                  ) : chap.actionType === 'overstudy' ? (
                    <Brain className="h-3.5 w-3.5 text-purple-400" />
                  ) : (
                    <GraduationCap className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  <span>
                    {chap.actionType === 'review'
                      ? 'Review'
                      : chap.actionType === 'overstudy'
                        ? 'Overstudy'
                        : 'Learn'}
                  </span>
                  <span className="rounded-full bg-black/20 px-1 py-0.1 text-[0.6rem] font-bold">
                    {chap.actionCount}
                  </span>
                </button>

                <ChevronRight className="h-4 w-4 text-gray-500 group-hover:translate-x-1 group-hover:text-white transition-all" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
