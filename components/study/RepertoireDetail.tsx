'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import type { Translator } from '@/lib/i18n';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useOpeningBook } from '@/components/study/useOpeningBook';
import {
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
  Swords,
  Lock,
  Trash2,
} from 'lucide-react';
import Link from '@/components/ui/IntentLink';
import SparringDialog, { type SparringSetup } from './SparringDialog';
import { ratingProfile, type BookMove } from '@/lib/chess/twin';
import { fenToNodeId } from '@/lib/chess/dag';
import { useAuth } from '@/lib/auth/useAuth';
import { CastleTurret } from '@phosphor-icons/react';
import MiniBoard from './MiniBoard';
import { repertoireThumbnail } from '@/lib/chess/repertoireOrder';
import { ChessKnightIcon } from '@/components/icons/ChessPieceIcons';
import type { Repertoire, RepertoireNode, RepertoireEdge, FSRSCard } from '@/types/chess';
import { RepertoireDAG } from '@/lib/chess/dag';
import { extractRepertoireLines } from '@/lib/chess/repertoireTree';
import { buildChapterTree } from '@/lib/chess/chapterTree';
import ChapterBrowser from './ChapterBrowser';
import { PAGE_GUTTER } from './pageGutter';
import RepertoireExtraCards from './RepertoireExtraCards';
import { isCardDueForReview, loadSrsSettings } from '@/lib/fsrs/scheduler';
import { computeRepertoireCoverage, coverageScope, coverageTitle, formatCoverage } from '@/lib/chess/chessbookBuilder';

interface RepertoireDetailProps {
  repertoire: Repertoire;
  allNodes: RepertoireNode[];
  allEdges: RepertoireEdge[];
  allCards: FSRSCard[];
  onStartTraining: (mode: 'learn' | 'review' | 'overstudy', filterLineKeys?: string[], title?: string) => void;
  onOpenGraph: () => void;
  onSelectChapter: (chapterLineMoves: string[]) => void;
  onEditRepertoire?: () => void;
  onOpenSettings?: () => void;
  onDeleteRepertoire?: () => Promise<void> | void;
}

function formatLastReviewed(ts: number, t: Translator): string {
  if (!ts || ts <= 0) return t('Not reviewed yet');
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return t('Just now');
  if (mins < 60) return t('{n} min ago', { n: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return t('{n} h ago', { n: hrs });
  const days = Math.floor(hrs / 24);
  return t('{n} days ago', { n: days });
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
  onDeleteRepertoire,
}: RepertoireDetailProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const srsSettings = useMemo(() => loadSrsSettings(repertoire.id), [repertoire.id]);
  const [sparring, setSparring] = React.useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);
  const [botLevel, setBotLevel] = React.useState(1500);
  React.useEffect(() => {
    const saved = Number(localStorage.getItem('cc_bot_level'));
    if (saved >= 800 && saved <= 2600) setBotLevel(saved);
  }, []);

  // Repertoire edges
  const repEdges = useMemo(() => {
    return allEdges.filter((e) => e.repertoireId === repertoire.id);
  }, [allEdges, repertoire.id]);

  // Sparring: the bot answers with the repertoire's own opponent moves, then plays at the chosen level.
  const sparringSetup = useMemo<SparringSetup>(() => {
    const byFrom = new Map<string, RepertoireEdge[]>();
    for (const e of repEdges) {
      const list = byFrom.get(e.fromNodeId);
      if (list) list.push(e);
      else byFrom.set(e.fromNodeId, [e]);
    }
    const here = (fen: string) => byFrom.get(fenToNodeId(fen)) ?? [];
    return {
      title: t('Play against the bot: {name}', { name: repertoire.name }),
      subtitle: t('It answers with the moves in your repertoire, then plays at about {n} Elo.', { n: botLevel }),
      userColor: repertoire.color,
      profile: ratingProfile(t('The bot'), botLevel),
      bookFor: (fen: string): BookMove[] => here(fen).map((e) => ({ san: e.san, uci: e.uci, count: 1 })),
      bookLabel: () => t('A reply your repertoire prepares for'),
      preparedFor: (fen: string) => here(fen).map((e) => e.san),
    };
  }, [repEdges, repertoire.name, repertoire.color, botLevel, t]);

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
    // Only your own moves are drilled; opponent moves are never counted as positions to learn.
    return set;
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
  const bookVersion = useOpeningBook();
  const { chapters, coverage, lines } = useMemo(() => {
    const dag = new RepertoireDAG(allNodes, allEdges);
    const lines = repEdges.length > 0 ? extractRepertoireLines(dag, repertoire.id) : [];
    const chaps = buildChapterTree(lines, repertoire.color, repCards);
    const cov = computeRepertoireCoverage(dag, repertoire.id, repertoire.color, 50);
    return { chapters: chaps, coverage: cov, lines };
    // bookVersion: recompute once the Masters book has loaded.
  }, [allNodes, allEdges, repertoire.id, repertoire.color, repEdges.length, repCards, bookVersion]);

  const chapterFens = useMemo(() => chapters.map((c) => c.fen), [chapters]);

  return (
    <div className={`${PAGE_GUTTER} select-none pb-8 pt-6 text-fg lg:pt-[2rem]`}>
      <div className="mb-10 rounded-2xl border border-line bg-surface p-4 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-6">
          <div className="flex min-w-0 items-start gap-3 sm:gap-5">
            {/* Cover Illustration Artwork */}
            <div className="relative shrink-0 overflow-hidden rounded-2xl border border-fg/10 bg-sunken p-1.5">
              {(() => {
                const thumb = repertoireThumbnail(repEdges);
                return (
                  <MiniBoard
                    fen={thumb.fen}
                    orientation={repertoire.color}
                    lastMove={thumb.lastMove}
                    size={96}
                    label={repertoire.name}
                  />
                );
              })()}
            </div>

            {/* Title & Metadata */}
            <div>
              <span className="block text-2xs font-bold text-fg-2">
                {repertoire.color === 'white' ? t('White repertoire') : t('Black repertoire')}
              </span>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h1 className="text-2xl font-extrabold text-fg tracking-tight">
                  {repertoire.name}
                </h1>
                {/* Repertoires the user made themselves are stored as "Custom …"; only library copies get the badge. */}
                {repertoire.description && !repertoire.description.startsWith('Custom ') && (
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-ink/10 px-2 py-0.5 text-2xs font-semibold text-ink border border-ink/20">
                    <Library className="h-3 w-3" /> {t('Library')}
                  </span>
                )}
              </div>

              {/* Telemetry row with real database metrics */}
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-2 sm:mt-3">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-ink" />
                  {t('{learned}/{total} positions learned', { learned: learnedCount, total: totalUserMoves })}
                </span>
                <span className="flex items-center gap-1.5" title={coverageTitle(coverage, t)}>
                  <span className="h-2 w-2 rounded-full bg-ink" />
                  {t('{pct} coverage', { pct: formatCoverage(coverage) })}{coverageScope(coverage, t)}
                </span>
                <span className="hidden items-center gap-1 sm:flex">
                  <Flame className="h-3.5 w-3.5" />
                  {srsSettings.mode === 'steps' ? t('Steps {days} days', { days: srsSettings.stepsDays.join('·') }) : 'FSRS-6'}
                </span>
                <span className="flex items-center gap-1 text-fg-2">
                  <Clock className="h-3.5 w-3.5" /> {formatLastReviewed(lastReviewedTs, t)}
                </span>
                {accuracyPct !== null && (
                  <span className="flex items-center gap-1 ">
                    <Target className="h-3.5 w-3.5" /> {t('{pct}% retention', { pct: accuracyPct })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Top Right Actions */}
          <div className="flex shrink-0 items-center gap-2 max-md:w-full max-md:justify-between">
            {onEditRepertoire && (
              <button
                type="button"
                onClick={onEditRepertoire}
                className="flex items-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3 py-1.5 text-xs font-semibold text-fg transition-colors cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{t('Edit repertoire')}</span>
              </button>
            )}
            {onDeleteRepertoire && (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label={t('More options')}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 text-fg-2 hover:text-fg transition-colors cursor-pointer"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-10 z-30 min-w-[180px] rounded-xl border border-line bg-raised p-1 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmDelete(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-loss hover:bg-loss/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{t('Delete repertoire')}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar with real % done */}
        <div className="mt-4 flex items-center gap-4 sm:mt-6">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-fg/10">
            <div
              className="h-full rounded-full bg-ink transition-[width] duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-xs font-bold text-fg-2 whitespace-nowrap">
            {t('{pct}% mastered', { pct: progressPercent })}
          </span>
        </div>

        {/* Action Buttons Row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-fg/[0.06] pt-4 sm:mt-6 sm:pt-5">
          <div className="grid grid-cols-2 gap-2.5 max-sm:w-full sm:flex sm:flex-wrap sm:items-center [&>*]:justify-center max-sm:[&>:first-child]:col-span-2 max-sm:[&>:nth-child(4)]:col-span-2">
            {/* Learn Button */}
            <button
              type="button"
              onClick={() => onStartTraining('learn')}
              className="flex items-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-xs font-bold bg-ink text-on-ink transition hover:bg-ink-strong active:scale-[0.98] cursor-pointer"
            >
              <GraduationCap className="h-4 w-4 stroke-[2.5]" />
              <span>{t('Learn')}</span>
              <span className="rounded-full bg-on-ink/20 px-1.5 text-2xs font-black tabular-nums text-on-ink">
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
              <span>{t('Review')}</span>
              {dueCards.length > 0 && (
                <span className="rounded-full bg-ink/20 px-1.5 text-2xs font-bold tabular-nums text-ink">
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
              <span>{t('Overstudy')}</span>
              <span className="text-fg-2 text-xs">{totalUserMoves}</span>
            </button>

            {/* Sparring: Premium once payments are open */}
            {user?.limited ? (
              <Link
                href="/pricing"
                title={t('Premium feature')}
                className="flex items-center gap-2 rounded-xl border border-fg/10 bg-fg/5 px-4 py-2.5 text-xs font-semibold text-fg-2 transition-colors hover:bg-fg/10"
              >
                <Lock className="h-3.5 w-3.5 text-warn" />
                <span>{t('Play against the bot')}</span>
              </Link>
            ) : (
              <span className="flex items-center overflow-hidden rounded-xl border border-fg/10 bg-fg/5">
                <button
                  type="button"
                  onClick={() => setSparring(true)}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-fg transition-colors hover:bg-fg/10 cursor-pointer"
                >
                  <Swords className="h-3.5 w-3.5 text-ink" />
                  <span>{t('Play against the bot')}</span>
                </button>
                <select
                  value={botLevel}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setBotLevel(v);
                    try {
                      localStorage.setItem('cc_bot_level', String(v));
                    } catch {}
                  }}
                  aria-label={t('Bot level')}
                  className="h-full border-l border-fg/10 bg-transparent pl-2.5 pr-3.5 py-2.5 text-xs font-semibold tabular-nums text-fg-2 focus:outline-none"
                >
                  {[800, 1000, 1200, 1400, 1500, 1600, 1800, 2000, 2200, 2400].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-fg-2">
            <button
              type="button"
              onClick={onOpenGraph}
              className="flex items-center gap-1.5 hover:text-fg transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{t('View in Graph')}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 hover:text-fg transition-colors cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>{t('SRS Settings')}</span>
            </button>
          </div>
        </div>
      </div>

      {sparring && <SparringDialog setup={sparringSetup} onClose={() => setSparring(false)} />}

      {confirmDelete && onDeleteRepertoire && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-rep-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setConfirmDelete(false);
          }}
        >
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-xl">
            <div className="space-y-1.5">
              <h2 id="delete-rep-title" className="text-base font-bold text-fg">
                {t('Delete repertoire?')}
              </h2>
              <p className="text-xs leading-relaxed text-fg-2">
                {t('This will permanently delete "{name}" along with all its moves and review progress.', { name: repertoire.name })}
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
                    await onDeleteRepertoire();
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
        </div>
      )}

      <ChapterBrowser
        chapters={chapters}
        color={repertoire.color}
        onTrain={(mode, lineKeys, title) => onStartTraining(mode, lineKeys, title)}
        extras={
          <RepertoireExtraCards
            repertoireId={repertoire.id}
            color={repertoire.color}
            lines={lines}
            chapterFens={chapterFens}
            prepared={sparringSetup.preparedFor!}
          />
        }
      />
    </div>
  );
}
