'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Cpu,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Chess } from 'chess.js';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';
import type { ImportedGame, Repertoire } from '@/types/chess';
import { fenToNodeId, STARTING_FEN, type RepertoireDAG } from '@/lib/chess/dag';
import {
  CLASSIFICATION_META,
  detectGamePhases,
  type AnalysisDepthPreset,
  type MoveReviewItem,
} from '@/lib/chess/gameReview';
import {
  computeGameInsights,
  extractMoveClocks,
  getGameResultBadges,
  mistakesToRetry,
} from '@/lib/chess/gameInsights';
import { turningPoint } from '@/lib/chess/coach';
import { evaluateFenWithStockfish } from '@/lib/chess/stockfish';
import { INITIAL_CP } from '@/lib/chess/lichessModel';
import { cpToWinPercent } from '@/lib/chess/moveGrading';
import { timeClassOf, TIME_CLASSES } from '@/lib/chess/scoutFilters';
import ChessBoard, { type ClassificationBadge } from './ChessBoard';
import { ChessKingIcon } from '@/components/icons/ChessPieceIcons';
import EvalChart from './review/EvalChart';
import CoachPanel, { type Explored } from './review/CoachPanel';
import MovePanel from './review/MovePanel';
import RetryMistakes from './review/RetryMistakes';
import ReviewMoveList from './review/ReviewMoveList';
import ReviewReport from './review/ReviewReport';
import { useGameReview } from './review/useGameReview';

export interface GameRepertoireMatch {
  repertoireName: string;
  status: 'in-book' | 'off-book' | 'opp-off-book' | 'mistake' | 'deviated';
  deviationPly?: number;
  playedMove?: string;
  preparedMove?: string;
  isTrained?: boolean;
  bookPlies?: number;
}

interface GameReviewModalProps {
  game: ImportedGame;
  userColor?: 'white' | 'black';
  dag?: RepertoireDAG;
  activeRepertoire?: Repertoire | null;
  repertoireMatch?: GameRepertoireMatch;
  onClose: () => void;
  onAddToTraining?: (nodeId: string) => void;
}

export type ReviewViewMode = 'report' | 'detail' | 'retry';

type Arrow = { from: string; to: string; color: string };
const BEST_ARROW = '#10B981';
const AUTOPLAY_MS = 1400;

const DEPTH_PRESETS: Array<{ id: AnalysisDepthPreset; label: string }> = [
  { id: 'fast', label: tk('Fast (~0.5s / move)') },
  { id: 'balanced', label: tk('Balanced (~1s / move)') },
  { id: 'deep', label: tk('Deep (~3s / move)') },
];

interface ParsedPly {
  san: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
}

function parseRawPlies(pgn: string): ParsedPly[] {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch {
    try {
      chess.loadPgn(pgn.replace(/\[.*?\]\s*/g, '').trim());
    } catch {
      return [];
    }
  }
  const history = chess.history({ verbose: true });
  const walk = new Chess();
  return history.map((m) => {
    const fenBefore = walk.fen();
    walk.move(m);
    return {
      san: m.san,
      from: m.from,
      to: m.to,
      fenBefore,
      fenAfter: walk.fen(),
    };
  });
}

function evalLabelOf(cp: number): string {
  if (Math.abs(cp) >= 25000) return cp > 0 ? '+M' : '-M';
  const pawns = cp / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

const navButton =
  'p-2 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer';
const iconButton =
  'flex h-9 w-9 lg:h-8 lg:w-8 items-center justify-center rounded-lg text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors cursor-pointer';

/**
 * Game Review workspace:
 * - Pre-analysis (Ảnh 1 + 7/8): Board + Depth preset Analyze CTA + Repertoire Status Card + ChessFlare move table.
 * - Summary (Ảnh 3 & 4): 5-axis You vs Opponent radar, precision, move tallies, phase classification badges, Start CTA.
 * - Moves (Ảnh 2 & 5): Eval timeline with phase dividers, MovePanel callout, ChessFlare move table with move icons & clocks.
 */
export default function GameReviewModal({
  game,
  userColor = 'white',
  dag,
  activeRepertoire,
  repertoireMatch,
  onClose,
  onAddToTraining,
}: GameReviewModalProps) {
  const { t, tp } = useI18n();
  const { review, loading, error, progress, analyze } = useGameReview(
    game,
    userColor,
    dag,
    activeRepertoire
  );

  const [depthPreset, setDepthPreset] = useState<AnalysisDepthPreset>('balanced');
  const [depthMenuOpen, setDepthMenuOpen] = useState(false);
  const [view, setView] = useState<ReviewViewMode>('report');
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [view]);
  const [ply, setPly] = useState(0);
  const [showBestMove, setShowBestMove] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(true);
  const [orientation, setOrientation] = useState<'white' | 'black'>(userColor);
  const [explanationOpen, setExplanationOpen] = useState(true);
  const [explore, setExplore] = useState<Explored | null>(null);
  const [exploreCp, setExploreCp] = useState<number | null>(null);
  const [addedToRep, setAddedToRep] = useState(false);

  const rawPlies = useMemo(() => parseRawPlies(game.pgn || ''), [game.pgn]);
  const clocks = useMemo(() => extractMoveClocks(game.pgn || ''), [game.pgn]);

  const moves = review?.moves ?? [];
  const total = review ? moves.length : rawPlies.length;
  const move: MoveReviewItem | undefined = review && ply > 0 ? moves[ply - 1] : undefined;
  const rawMove: ParsedPly | undefined = !review && ply > 0 ? rawPlies[ply - 1] : undefined;

  const goTo = useCallback(
    (target: number) => {
      setPly(Math.max(0, Math.min(total, target)));
      setShowBestMove(false);
    },
    [total]
  );

  const openPly = (target: number) => {
    goTo(target);
    if (review) setView('detail');
  };

  useEffect(() => setExplore(null), [ply]);

  useEffect(() => {
    setExploreCp(null);
    if (!explore) return;
    let stale = false;
    evaluateFenWithStockfish(explore.fen)
      .then((r) => !stale && setExploreCp(r.scoreCp))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [explore]);

  const gameFen = review
    ? ply > 0
      ? moves[Math.min(ply, total) - 1]?.fenAfter ?? STARTING_FEN
      : moves[0]?.fenBefore ?? review.positions?.[0] ?? STARTING_FEN
    : ply > 0
    ? rawPlies[Math.min(ply, total) - 1]?.fenAfter ?? STARTING_FEN
    : STARTING_FEN;

  const fen = explore?.fen ?? gameFen;
  const insights = useMemo(
    () => (review ? computeGameInsights(game, review, userColor) : null),
    [game, review, userColor]
  );
  const phases = useMemo(
    () => (review ? detectGamePhases(review.positions) : null),
    [review]
  );
  const mistakes = useMemo(
    () => (review ? mistakesToRetry(review, userColor) : []),
    [review, userColor]
  );

  const turning = useMemo(() => (review ? turningPoint(review.moves) : null), [review]);

  // Keyboard navigation works both before and after analysis
  useEffect(() => {
    if (loading || view === 'retry') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => goTo(ply - 1),
        ArrowRight: () => goTo(ply + 1),
        ' ': () => setPlaying((p) => !p),
        Escape: onClose,
      };
      const act = actions[e.key];
      if (!act) return;
      e.preventDefault();
      act();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loading, view, ply, goTo, onClose]);

  useEffect(() => {
    if (!playing) return;
    if (ply >= total) return setPlaying(false);
    const timer = setTimeout(() => setPly((p) => p + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [playing, ply, total]);

  const cp =
    explore && exploreCp !== null
      ? exploreCp
      : move
      ? move.evalAfterCp
      : review?.evalHistory[ply] ?? INITIAL_CP;
  const whitePct = review || (explore && exploreCp !== null) ? Math.min(97, Math.max(3, cpToWinPercent(cp))) : 50;
  const evalLabel = review || (explore && exploreCp !== null) ? evalLabelOf(cp) : '0.0';

  const arrows = useMemo((): Arrow[] => {
    const list: Arrow[] = [];
    const bestDiffers =
      move?.bestMove && (move.bestMove.from !== move.from || move.bestMove.to !== move.to);
    const errorShown = move && ['blunder', 'mistake', 'miss'].includes(move.classification);
    if (!explore && move?.bestMove && bestDiffers && (showBestMove || errorShown)) {
      list.push({ from: move.bestMove.from, to: move.bestMove.to, color: BEST_ARROW });
    }
    return list;
  }, [explore, move, showBestMove]);

  const gradeBadge = useMemo((): ClassificationBadge | null => {
    const meta = move && !explore ? CLASSIFICATION_META[move.classification] : null;
    return meta && move ? { square: move.to, color: meta.dotColor, glyph: meta.short, icon: meta.label, classification: move.classification } : null;
  }, [move, explore]);

  const endBadges = useMemo(
    () =>
      !explore && total > 0 && ply === total
        ? getGameResultBadges(gameFen, game.result, game.pgn, game.termination)
        : null,
    [explore, total, ply, gameFen, game.result, game.pgn, game.termination]
  );

  const lastMoveRect = useMemo(() => {
    if (explore) return explore.lastMove;
    if (move) return { from: move.from, to: move.to };
    if (rawMove) return { from: rawMove.from, to: rawMove.to };
    return null;
  }, [explore, move, rawMove]);

  const playOnBoard = useCallback(
    (m: { from: string; to: string; promotion?: string }) => {
      try {
        const board = new Chess(fen);
        const played = board.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
        setExplore({ fen: board.fen(), lastMove: { from: played.from, to: played.to }, tried: { fenBefore: fen, uci: played.lan } });
      } catch {
        // snap back
      }
    },
    [fen]
  );

  const nav: Array<{ title: string; icon: ReactNode; to: number; disabled: boolean }> = [
    { title: t('First Move'), icon: <ChevronsLeft className="h-4 w-4" />, to: 0, disabled: ply <= 0 },
    { title: t('Previous Move'), icon: <ChevronLeft className="h-4 w-4" />, to: ply - 1, disabled: ply <= 0 },
  ];
  const navEnd: typeof nav = [
    { title: t('Next Move'), icon: <ChevronRight className="h-4 w-4" />, to: ply + 1, disabled: ply >= total },
    { title: t('Last Move'), icon: <ChevronsRight className="h-4 w-4" />, to: total, disabled: ply >= total },
  ];

  const whiteUp = (cp >= 0) === (orientation === 'white');
  const topPlayer =
    orientation === 'white'
      ? { name: game.black, rating: game.blackRating, color: 'black' as const }
      : { name: game.white, rating: game.whiteRating, color: 'white' as const };
  const bottomPlayer =
    orientation === 'white'
      ? { name: game.white, rating: game.whiteRating, color: 'white' as const }
      : { name: game.black, rating: game.blackRating, color: 'black' as const };

  const opponentName = userColor === 'white' ? game.black : game.white;
  const isWin =
    (userColor === 'white' && game.result === '1-0') ||
    (userColor === 'black' && game.result === '0-1');
  const isDraw = game.result === '1/2-1/2';
  const resultWord = isWin ? t('Win') : isDraw ? t('Draw') : t('Loss');
  const tcId = timeClassOf(game.timeControl);
  const tcLabel = t(TIME_CLASSES.find((c) => c.id === tcId)?.label ?? '') || game.timeControl || '';
  const platformName = game.platform === 'lichess' ? 'Lichess' : 'Chess.com';

  const deviationMoveNum = repertoireMatch?.deviationPly
    ? Math.ceil(repertoireMatch.deviationPly / 2)
    : 1;
  const deviationMoveSanLabel = repertoireMatch?.deviationPly
    ? `${deviationMoveNum}${repertoireMatch.deviationPly % 2 === 1 ? '.' : '...'} ${repertoireMatch.playedMove ?? ''}`
    : repertoireMatch?.playedMove ?? '';
  const preparedMoveSanLabel = repertoireMatch?.deviationPly && repertoireMatch.preparedMove
    ? `${deviationMoveNum}${repertoireMatch.deviationPly % 2 === 1 ? '.' : '...'} ${repertoireMatch.preparedMove}`
    : repertoireMatch?.preparedMove ?? '';

  const handleAddDeviationToRep = () => {
    if (!onAddToTraining || !repertoireMatch?.deviationPly) return;
    const targetPly = rawPlies[repertoireMatch.deviationPly - 1];
    if (!targetPly) return;
    onAddToTraining(fenToNodeId(targetPly.fenBefore));
    setAddedToRep(true);
  };

  const renderRepertoireStatusCard = () => {
    const status = repertoireMatch?.status ?? 'off-book';
    if (status === 'opp-off-book') {
      return (
        <div className="shrink-0 space-y-2 border-b border-line bg-raised/70 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-fg">
                {t('Opponent left book at move {n}', { n: deviationMoveNum })}
              </p>
              <p className="mt-0.5 text-xs text-fg-2">
                {t('You vs {opp}', { opp: opponentName })} · {resultWord}
                {tcLabel ? ` · ${tcLabel}` : ''} · {game.date}
              </p>
            </div>
            {repertoireMatch?.repertoireName && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold text-fg-2">
                <BookOpen className="h-3 w-3 text-ink" aria-hidden="true" />
                {repertoireMatch.repertoireName}
              </span>
            )}
          </div>
          {repertoireMatch?.preparedMove && repertoireMatch?.playedMove && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-fg-2">
              <span>{t('Book expected')}</span>
              <span className="rounded-md bg-win/15 px-2 py-0.5 font-mono font-bold text-win">
                {preparedMoveSanLabel}
              </span>
              <span>· {t('played')}</span>
              <span className="rounded-md bg-warn/15 px-2 py-0.5 font-mono font-bold text-warn">
                {deviationMoveSanLabel}
              </span>
            </div>
          )}
          {onAddToTraining && repertoireMatch?.playedMove && (
            <button
              type="button"
              disabled={addedToRep}
              onClick={handleAddDeviationToRep}
              className="btn-tactile flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-xs disabled:opacity-60"
            >
              {addedToRep ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>
                {addedToRep
                  ? t('Added to review queue')
                  : t('Add {move} to chapter', { move: repertoireMatch.playedMove })}
              </span>
            </button>
          )}
        </div>
      );
    }

    if (status === 'mistake' || status === 'deviated') {
      return (
        <div className="shrink-0 space-y-2 border-b border-line bg-loss/5 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-loss">
                {t('Deviation at move {n}', { n: deviationMoveNum })}
              </p>
              <p className="mt-0.5 text-xs text-fg-2">
                {t('This line is back in your review queue.')}
              </p>
            </div>
            {repertoireMatch?.repertoireName && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold text-fg-2">
                <BookOpen className="h-3 w-3 text-loss" aria-hidden="true" />
                {repertoireMatch.repertoireName}
              </span>
            )}
          </div>
          {repertoireMatch?.preparedMove && repertoireMatch?.playedMove && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-fg-2">
              <span>{t('Book expected')}</span>
              <span className="rounded-md bg-win/15 px-2 py-0.5 font-mono font-bold text-win">
                {preparedMoveSanLabel}
              </span>
              <span>· {t('played')}</span>
              <span className="rounded-md bg-loss/15 px-2 py-0.5 font-mono font-bold text-loss">
                {deviationMoveSanLabel}
              </span>
            </div>
          )}
        </div>
      );
    }

    if (status === 'in-book') {
      const movesFollowed = Math.max(1, Math.ceil((repertoireMatch?.bookPlies ?? 2) / 2));
      return (
        <div className="shrink-0 space-y-1 border-b border-line bg-win/5 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold text-win">
              {t('You played your whole prepared line')}
            </p>
            {repertoireMatch?.repertoireName && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold text-fg-2">
                <BookOpen className="h-3 w-3 text-win" aria-hidden="true" />
                {repertoireMatch.repertoireName}
              </span>
            )}
          </div>
          <p className="text-xs text-fg-2">
            {tp(
              movesFollowed,
              'You followed your repertoire for {n} move; the prepared line ended there.',
              'You followed your repertoire for {n} moves; the prepared line ended there.'
            )}
          </p>
        </div>
      );
    }

    // Default: off-book (Ảnh 7 & 8)
    return (
      <div className="shrink-0 space-y-1 border-b border-line bg-raised/50 p-3.5">
        <p className="text-sm font-bold text-fg">
          {t('Opening not in your repertoire')}
        </p>
        <p className="text-xs text-fg-2">
          {t('None of your repertoires cover this opening yet.')}
        </p>
      </div>
    );
  };

  /** Moves of an analysed game: on phones the board stays in sight above them. */
  const stepping = !!review && view === 'detail';

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center overflow-hidden bg-scrim p-0 backdrop-blur-md select-none lg:p-5" role="dialog" aria-modal="true" aria-label={t('Game analysis')}>
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className="relative flex h-[100dvh] max-h-none w-full max-w-[1260px] flex-col overflow-hidden rounded-none border-0 bg-surface text-fg shadow-2xl lg:h-[95vh] lg:max-h-[920px] lg:rounded-2xl lg:border lg:border-line-strong"
      >
        {/* Top-right floating utility controls (replaces full-width header to maximize vertical height) */}
        <div className="absolute right-3 top-2.5 z-30 flex items-center gap-1">
          {game.url && (
            <a
              href={game.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1 rounded-lg border border-line bg-surface/90 px-2 py-1 text-[11px] font-semibold text-fg-2 backdrop-blur-sm transition-colors hover:border-line-strong hover:text-fg sm:inline-flex"
              title={t('View on {platform}', { platform: platformName })}
            >
              <span>{platformName}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setSound((s) => !s)}
            className={`${iconButton} bg-surface/90 backdrop-blur-sm`}
            title={sound ? t('Mute sounds') : t('Turn sounds on')}
          >
            {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`${iconButton} bg-surface/90 backdrop-blur-sm`}
            title={t('Close Review')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main 2-column split (Board always on left, Review/Summary/Moves on right) */}
        {review && view === 'retry' && mistakes.length > 0 ? (
          <RetryMistakes
            mistakes={mistakes}
            userColor={userColor}
            sound={sound}
            onExit={() => setView('report')}
          />
        ) : (
          <div ref={scroller} className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            {/* Left column: Player bar + EvalBar + Board + Player bar */}
            <div className={`flex shrink-0 flex-col items-center p-2.5 sm:p-4 lg:min-h-0 lg:flex-1 lg:justify-center lg:overflow-y-auto lg:p-5 ${stepping ? 'bg-surface max-lg:sticky max-lg:top-0 max-lg:z-20 max-lg:pb-1.5' : ''}`}>
              <div className="flex w-full max-w-full flex-col gap-2 lg:max-w-[min(82%,720px)]">
                {/* Top player (aligned with ChessBoard left edge, padded right on mobile for Sound/Close buttons) */}
                <div className="flex min-h-10 items-center justify-between gap-2 pl-[calc(1.75rem+0.625rem)] pr-24 text-xs lg:min-h-0 sm:pl-[calc(2rem+0.625rem)] lg:pr-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                        topPlayer.color === 'white'
                          ? 'bg-side-w text-side-b'
                          : 'border border-line-strong bg-side-b text-side-w'
                      }`}
                    >
                      <ChessKingIcon color={topPlayer.color} size={14} />
                    </span>
                    <span className="truncate font-bold text-fg" translate="no">
                      {topPlayer.name}
                    </span>
                    {topPlayer.rating ? (
                      <span className="tabular-nums text-fg-3">({topPlayer.rating})</span>
                    ) : null}
                  </div>
                </div>

                {/* EvalBar + ChessBoard */}
                <div className="relative flex w-full items-stretch gap-2.5">
                  <div
                    className={`relative flex w-7 shrink-0 flex-col overflow-hidden rounded-md border border-line bg-side-b sm:w-8 ${
                      orientation === 'white' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className="w-full bg-side-w transition-[height] duration-300"
                      style={{ height: `${whitePct}%` }}
                    />
                    <div
                      className={`pointer-events-none absolute inset-x-0 flex items-center justify-center ${
                        whiteUp ? 'bottom-1' : 'top-1'
                      }`}
                    >
                      <span
                        className={`text-2xs font-bold tabular-nums ${
                          cp >= 0 ? 'text-side-b' : 'text-side-w'
                        }`}
                      >
                        {evalLabel}
                      </span>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <ChessBoard
                      align="start"
                      fen={fen}
                      orientation={orientation}
                      interactive
                      onMove={playOnBoard}
                      lastMove={lastMoveRect}
                      sound={sound}
                      arrows={arrows}
                      classificationBadge={gradeBadge}
                      pieceBadges={endBadges}
                    />
                  </div>
                </div>

                {/* Bottom player (aligned with ChessBoard left edge) */}
                <div className="flex items-center justify-between gap-2 pl-[calc(1.75rem+0.625rem)] text-xs sm:pl-[calc(2rem+0.625rem)]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                        bottomPlayer.color === 'white'
                          ? 'bg-side-w text-side-b'
                          : 'border border-line-strong bg-side-b text-side-w'
                      }`}
                    >
                      <ChessKingIcon color={bottomPlayer.color} size={14} />
                    </span>
                    <span className="truncate font-bold text-fg" translate="no">
                      {bottomPlayer.name}
                    </span>
                    {bottomPlayer.rating ? (
                      <span className="tabular-nums text-fg-3">({bottomPlayer.rating})</span>
                    ) : null}
                  </div>
                </div>

                {/* Eval line chart below board (when game is analyzed) */}
                {review && (
                  <div className={stepping ? 'max-lg:hidden' : ''}>
                  <EvalChart
                    moves={moves}
                    currentPly={ply}
                    onSelectPly={openPly}
                    height={64}
                    middlegameStartPly={phases?.middlegameStartPly}
                    endgameStartPly={phases?.endgameStartPly}
                    openingLabel={t('Opening')}
                    middlegameLabel={t('Middlegame')}
                    endgameLabel={t('Endgame')}
                  />
                  </div>
                )}
              </div>
            </div>

            {/* Right column */}
            <div className="flex w-full shrink-0 flex-col border-t border-line bg-canvas lg:min-h-0 lg:w-[360px] lg:border-t-0 lg:border-l">
              {!review ? (
                /* PRE-ANALYSIS STATE (Ảnh 1 + 7/8) */
                <>
                  <div className="relative shrink-0 space-y-2 border-b border-line bg-surface p-3.5 pr-28 sm:pr-36">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void analyze(depthPreset, false)}
                      className="btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-extrabold disabled:opacity-60"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      )}
                      <span>
                        {loading ? progress.text : t('Analyze game')}
                      </span>
                    </button>

                    {loading && (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-fg/10">
                        <div
                          className="h-full rounded-full bg-warn transition-all duration-300"
                          style={{ width: `${progress.pct}%` }}
                        />
                      </div>
                    )}

                    {error && <p className="text-center text-xs font-semibold text-loss">{error}</p>}

                    {/* Depth preset dropdown (Fast / Balanced / Deep like ChessAtlas Ảnh 1) */}
                    <div className="relative flex justify-center">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => setDepthMenuOpen((o) => !o)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg disabled:opacity-50"
                      >
                        <span>
                          {t(DEPTH_PRESETS.find((d) => d.id === depthPreset)?.label ?? '')}
                        </span>
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {depthMenuOpen && (
                        <div className="absolute top-full z-20 mt-1 w-56 rounded-xl border border-line-strong bg-raised p-1 shadow-xl">
                          {DEPTH_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setDepthPreset(preset.id);
                                setDepthMenuOpen(false);
                              }}
                              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs font-medium text-fg transition-colors hover:bg-sunken"
                            >
                              <span>{t(preset.label)}</span>
                              {depthPreset === preset.id && (
                                <Check className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {renderRepertoireStatusCard()}

                  <ReviewMoveList
                    rawMoves={rawPlies}
                    clocks={clocks}
                    whiteName={game.white}
                    blackName={game.black}
                    currentPly={ply}
                    onSelect={goTo}
                  />

                  <div className="flex shrink-0 items-center justify-between border-t border-line bg-surface px-3 py-2">
                    <div className="flex items-center gap-1">
                      {nav.map((b) => (
                        <button
                          key={b.title}
                          type="button"
                          onClick={() => goTo(b.to)}
                          disabled={b.disabled}
                          className={navButton}
                          title={b.title}
                        >
                          {b.icon}
                        </button>
                      ))}
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-fg-2">
                      {ply} / {total}
                    </span>
                    <div className="flex items-center gap-1">
                      {navEnd.map((b) => (
                        <button
                          key={b.title}
                          type="button"
                          onClick={() => goTo(b.to)}
                          disabled={b.disabled}
                          className={navButton}
                          title={b.title}
                        >
                          {b.icon}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                        className={`${navButton} text-xs font-bold`}
                        title={t('Flip Board')}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </>
              ) : view === 'report' && insights ? (
                /* POST-ANALYSIS SUMMARY (Ảnh 3 & 4) */
                <ReviewReport
                  game={game}
                  review={review}
                  insights={insights}
                  userColor={userColor}
                  currentPly={ply}
                  retryCount={mistakes.length}
                  onOpenPly={openPly}
                  onStartRetry={() => setView('retry')}
                />
              ) : (
                /* POST-ANALYSIS MOVES (Ảnh 2 + 5) */
                <>
                  <div className="flex shrink-0 items-center justify-between gap-2 whitespace-nowrap border-b border-line bg-surface px-3.5 py-2 lg:pr-24">
                    <button
                      type="button"
                      onClick={() => setView('report')}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-fg-2 hover:text-fg"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>{t('Report')}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {mistakes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setView('retry')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-line bg-raised px-2 py-1 text-xs font-bold text-fg hover:border-line-strong"
                        >
                          <RefreshCw className="h-3 w-3 text-ink" aria-hidden="true" />
                          <span>{t('Retry ({n})', { n: mistakes.length })}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void analyze(depthPreset, true)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-line bg-raised px-2 py-1 text-xs font-semibold text-fg-2 hover:text-fg disabled:opacity-50"
                        title={t('Force Engine Re-analysis')}
                        aria-label={t('Re-analyse')}
                      >
                        <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                        {loading && <span className="tabular-nums">{progress.pct}%</span>}
                      </button>
                    </div>
                  </div>

                  <MovePanel
                    move={move}
                    evalLabel={evalLabel}
                    showBestMove={showBestMove}
                    onToggleBestMove={() => setShowBestMove((b) => !b)}
                    explanationOpen={explanationOpen}
                    onToggleExplanation={() => setExplanationOpen((o) => !o)}
                    onTrain={
                      onAddToTraining ? (fenBefore) => onAddToTraining(fenToNodeId(fenBefore)) : undefined
                    }
                  />

                  <CoachPanel
                    move={move}
                    phase={phases?.endgameStartPly && ply >= phases.endgameStartPly ? 'endgame' : phases?.middlegameStartPly && ply >= phases.middlegameStartPly ? 'middlegame' : 'opening'}
                    isTurningPoint={turning !== null && ply === turning}
                    fen={fen}
                    explore={explore}
                    userColor={userColor}
                    onShow={setExplore}
                    onReset={() => setExplore(null)}
                  />

                  <ReviewMoveList
                    moves={moves}
                    clocks={clocks}
                    whiteName={game.white}
                    blackName={game.black}
                    currentPly={ply}
                    onSelect={goTo}
                  />

                  {/* Bottom compact nav bar only (no Prev/Next/Best move buttons as requested) */}
                  <div className="sticky bottom-0 z-10 flex shrink-0 items-center justify-between border-t border-line bg-surface px-3 py-2">
                    <div className="flex items-center gap-1">
                      {nav.map((b) => (
                        <button
                          key={b.title}
                          type="button"
                          onClick={() => goTo(b.to)}
                          disabled={b.disabled}
                          className={navButton}
                          title={b.title}
                        >
                          {b.icon}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setPlaying((p) => !p)}
                        className={navButton}
                        title={playing ? t('Pause') : t('Play')}
                      >
                        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-fg-2">
                      {ply} / {total}
                    </span>
                    <div className="flex items-center gap-1">
                      {navEnd.map((b) => (
                        <button
                          key={b.title}
                          type="button"
                          onClick={() => goTo(b.to)}
                          disabled={b.disabled}
                          className={navButton}
                          title={b.title}
                        >
                          {b.icon}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                        className={`${navButton} text-xs font-bold`}
                        title={t('Flip Board')}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
