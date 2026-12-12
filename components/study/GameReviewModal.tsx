'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Cpu,
  List,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ChartLineUp } from '@phosphor-icons/react';
import { Chess } from 'chess.js';
import { useI18n } from '@/components/i18n/I18nProvider';
import type { ImportedGame, Repertoire } from '@/types/chess';
import { fenToNodeId, STARTING_FEN, type RepertoireDAG } from '@/lib/chess/dag';
import { CLASSIFICATION_META, type MoveReviewItem } from '@/lib/chess/gameReview';
import { computeGameInsights, getGameResultBadges, mistakesToRetry } from '@/lib/chess/gameInsights';
import { evaluateFenWithStockfish } from '@/lib/chess/stockfish';
import { INITIAL_CP } from '@/lib/chess/lichessModel';
import { cpToWinPercent } from '@/lib/chess/moveGrading';
import { useStockfishLive } from '@/lib/chess/useStockfishLive';
import LiveEngineBar from './LiveEngineBar';
import ChessBoard, { type ClassificationBadge } from './ChessBoard';
import EvalChart from './review/EvalChart';
import MovePanel from './review/MovePanel';
import RetryMistakes from './review/RetryMistakes';
import ReviewInsights from './review/ReviewInsights';
import ReviewMoveList from './review/ReviewMoveList';
import ReviewReport from './review/ReviewReport';
import { useGameReview } from './review/useGameReview';

interface GameReviewModalProps {
  game: ImportedGame;
  userColor?: 'white' | 'black';
  dag?: RepertoireDAG;
  activeRepertoire?: Repertoire | null;
  onClose: () => void;
  onAddToTraining?: (nodeId: string) => void;
}

export type ReviewViewMode = 'report' | 'detail' | 'retry' | 'insights';

type Arrow = { from: string; to: string; color: string };
const BEST_ARROW = '#10B981';
const AUTOPLAY_MS = 1400;

/** "+1.3" / "-M" for White's score in centipawns. */
function evalLabelOf(cp: number): string {
  if (Math.abs(cp) >= 25000) return cp > 0 ? '+M' : '-M';
  const pawns = cp / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

const navButton = 'p-2 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg disabled:opacity-30 disabled:pointer-events-none transition-colors';
const iconButton = 'p-1.5 rounded-lg text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors';

/**
 * Engine review of one game: a report page, move-by-move analysis with a free board for side
 * lines, a trainer for the user's own errors, and game insights.
 */
export default function GameReviewModal({
  game,
  userColor = 'white',
  dag,
  activeRepertoire,
  onClose,
  onAddToTraining,
}: GameReviewModalProps) {
  const { t } = useI18n();
  const { review, loading, error, progress, reanalyse } = useGameReview(game, userColor, dag, activeRepertoire);

  const [view, setView] = useState<ReviewViewMode>('report');
  const [ply, setPly] = useState(0);
  const [showBestMove, setShowBestMove] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(true);
  const [orientation, setOrientation] = useState<'white' | 'black'>(userColor);
  const [explanationOpen, setExplanationOpen] = useState(true);
  // A side line played on the board from the current game position.
  const [explore, setExplore] = useState<{ fen: string; lastMove: { from: string; to: string } } | null>(null);
  const [exploreCp, setExploreCp] = useState<number | null>(null);

  const moves = review?.moves ?? [];
  const total = moves.length;
  const move: MoveReviewItem | undefined = ply > 0 ? moves[ply - 1] : undefined;

  const goTo = useCallback(
    (target: number) => {
      setPly(Math.max(0, Math.min(total, target)));
      setShowBestMove(false);
    },
    [total]
  );
  const openPly = (target: number) => {
    goTo(target);
    setView('detail');
  };

  // Leaving the game position drops the side line.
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

  const gameFen = ply > 0 ? (moves[Math.min(ply, total) - 1]?.fenAfter ?? STARTING_FEN) : (moves[0]?.fenBefore ?? review?.positions?.[0] ?? STARTING_FEN);
  const fen = explore?.fen ?? gameFen;
  const engine = useStockfishLive(fen, view === 'detail' && !loading);

  const insights = useMemo(() => (review ? computeGameInsights(game, review, userColor) : null), [game, review, userColor]);
  const mistakes = useMemo(() => (review ? mistakesToRetry(review, userColor) : []), [review, userColor]);

  // Keyboard: arrows step through the game, space plays, Escape closes.
  useEffect(() => {
    if (loading || !review || view === 'retry') return;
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
  }, [loading, review, view, ply, goTo, onClose]);

  useEffect(() => {
    if (!playing || view !== 'detail') return;
    if (ply >= total) return setPlaying(false);
    const timer = setTimeout(() => setPly((p) => p + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [playing, view, ply, total]);

  const cp = explore && exploreCp !== null ? exploreCp : move ? move.evalAfterCp : (review?.evalHistory[ply] ?? INITIAL_CP);
  const whitePct = Math.min(97, Math.max(3, cpToWinPercent(cp)));
  const evalLabel = evalLabelOf(cp);

  const arrows = useMemo((): Arrow[] => {
    const list: Arrow[] = [];
    const bestDiffers = move?.bestMove && (move.bestMove.from !== move.from || move.bestMove.to !== move.to);
    const errorShown = move && ['blunder', 'mistake', 'miss'].includes(move.classification);
    if (!explore && move?.bestMove && bestDiffers && (showBestMove || errorShown)) {
      list.push({ from: move.bestMove.from, to: move.bestMove.to, color: BEST_ARROW });
    }
    if (engine.settings.enabled && engine.settings.showArrows) {
      for (const a of engine.bestMoveArrows) if (!list.some((b) => b.from === a.from && b.to === a.to)) list.push(a);
    }
    return list;
  }, [explore, move, showBestMove, engine.settings.enabled, engine.settings.showArrows, engine.bestMoveArrows]);

  const gradeBadge = useMemo((): ClassificationBadge | null => {
    const meta = move && !explore ? CLASSIFICATION_META[move.classification] : null;
    return meta && move ? { square: move.to, color: meta.dotColor, glyph: meta.short, icon: meta.label } : null;
  }, [move, explore]);

  const endBadges = useMemo(
    () => (!explore && total > 0 && ply === total ? getGameResultBadges(gameFen, game.result, game.pgn, game.termination) : null),
    [explore, total, ply, gameFen, game.result, game.pgn, game.termination]
  );

  const playOnBoard = useCallback(
    (m: { from: string; to: string; promotion?: string }) => {
      try {
        const board = new Chess(fen);
        const played = board.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
        setExplore({ fen: board.fen(), lastMove: { from: played.from, to: played.to } });
      } catch {
        // not a legal move: the board snaps back
      }
    },
    [fen]
  );

  const tabs: Array<{ id: ReviewViewMode; label: string; icon: ReactNode; onClick: () => void; disabled?: boolean }> = [
    { id: 'report', label: t('Report'), icon: <BarChart3 className="h-3.5 w-3.5" />, onClick: () => setView('report') },
    { id: 'detail', label: t('Analysis'), icon: <List className="h-3.5 w-3.5" />, onClick: () => openPly(ply || 1) },
    {
      id: 'retry',
      label: t('Retry ({n})', { n: mistakes.length }),
      icon: <RefreshCw className="h-3.5 w-3.5" />,
      onClick: () => setView('retry'),
      disabled: mistakes.length === 0,
    },
    { id: 'insights', label: t('Insights'), icon: <ChartLineUp className="h-3.5 w-3.5" weight="bold" />, onClick: () => setView('insights') },
  ];

  const nav: Array<{ title: string; icon: ReactNode; to: number; disabled: boolean }> = [
    { title: t('First Move'), icon: <ChevronsLeft className="h-4 w-4" />, to: 0, disabled: ply <= 0 },
    { title: t('Previous Move'), icon: <ChevronLeft className="h-4 w-4" />, to: ply - 1, disabled: ply <= 0 },
  ];
  const navEnd: typeof nav = [
    { title: t('Next Move'), icon: <ChevronRight className="h-4 w-4" />, to: ply + 1, disabled: ply >= total },
    { title: t('Last Move'), icon: <ChevronsRight className="h-4 w-4" />, to: total, disabled: ply >= total },
  ];
  const navButtons = (list: typeof nav) =>
    list.map((b) => (
      <button key={b.title} type="button" onClick={() => goTo(b.to)} disabled={b.disabled} className={navButton} title={b.title}>
        {b.icon}
      </button>
    ));

  const whiteUp = (cp >= 0) === (orientation === 'white');

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center overflow-hidden bg-scrim p-2 backdrop-blur-md select-none sm:p-4 lg:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className="relative flex h-[95vh] max-h-[920px] w-full max-w-[1240px] flex-col overflow-hidden rounded-2xl border border-fg/10 bg-surface text-fg shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-fg/[0.08] bg-canvas px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-win text-xs font-black text-on-ink">CC</span>
            <h2 className="flex items-center gap-2 truncate text-sm font-bold text-fg">
              <span>{t('Game Review')}</span>
              <span className="font-mono text-xs font-normal text-fg-2">
                ({game.white} vs {game.black})
              </span>
            </h2>
          </div>

          <nav className="flex items-center gap-1 rounded-xl border border-fg/10 bg-fg/5 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                disabled={tab.disabled}
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition disabled:pointer-events-none disabled:opacity-30 ${
                  view === tab.id ? 'bg-win text-on-ink' : 'text-fg-2 hover:text-fg'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setSound((s) => !s)} className={iconButton} title={sound ? t('Mute sounds') : t('Turn sounds on')}>
              {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => void reanalyse()} className={iconButton} title={t('Force Engine Re-analysis')}>
              <RotateCcw className="h-4 w-4" />
            </button>
            <button type="button" onClick={onClose} className={`${iconButton} ml-1`} title={t('Close Review')}>
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {loading && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-surface/95 px-6 backdrop-blur-md">
            <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-fg/10 bg-raised p-6 text-center shadow-2xl">
              <div className="relative">
                <Loader2 className="h-10 w-10 animate-spin text-win" />
                <Cpu className="absolute inset-0 m-auto h-5 w-5 text-fg" />
              </div>
              <div>
                <h3 className="text-base font-bold text-fg">{t('Stockfish 19 NNUE Engine Review')}</h3>
                <p className="mt-1 font-mono text-xs text-fg-2">{progress.text}</p>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-fg/10">
                <div className="h-full rounded-full bg-win transition duration-300" style={{ width: `${progress.pct}%` }} />
              </div>
            </div>
          </div>
        )}

        {!loading && !review && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm font-bold text-loss">{error || t('Could not complete the engine review.')}</p>
            <button
              type="button"
              onClick={() => void reanalyse()}
              className="cursor-pointer rounded-xl bg-win px-4 py-2 text-xs font-bold text-on-ink"
            >
              {t('Retry Engine Analysis')}
            </button>
          </div>
        )}

        {review && view === 'report' && (
          <ReviewReport
            game={game}
            review={review}
            userColor={userColor}
            currentPly={ply}
            retryCount={mistakes.length}
            onOpenPly={openPly}
            onStartRetry={() => setView('retry')}
            onInsights={() => setView('insights')}
          />
        )}

        {review && view === 'detail' && (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
            <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-3 sm:p-5">
              <div className="flex w-full max-w-[560px] flex-col gap-3">
                <div className="relative flex w-full items-stretch gap-2.5">
                  <div
                    className={`relative flex w-4 flex-col overflow-hidden rounded-md border border-fg/10 bg-side-b sm:w-5 ${
                      orientation === 'white' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div className="w-full bg-side-w transition-[height] duration-300" style={{ height: `${whitePct}%` }} />
                    <div className={`pointer-events-none absolute inset-x-0 flex items-center justify-center ${whiteUp ? 'bottom-1' : 'top-1'}`}>
                      <span className={`font-mono text-2xs font-extrabold drop-shadow-xs ${cp >= 0 ? 'text-side-b' : 'text-side-w'}`}>{evalLabel}</span>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <ChessBoard
                      align="start"
                      fen={fen}
                      orientation={orientation}
                      interactive
                      onMove={playOnBoard}
                      lastMove={explore ? explore.lastMove : move ? { from: move.from, to: move.to } : null}
                      sound={sound}
                      arrows={arrows}
                      classificationBadge={gradeBadge}
                      pieceBadges={endBadges}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-1">
                    {navButtons(nav)}
                    <button type="button" onClick={() => setPlaying((p) => !p)} className={navButton} title={playing ? t('Pause') : t('Play')}>
                      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    {navButtons(navEnd)}
                  </div>
                  <span className="font-mono text-xs font-bold text-fg-2">
                    {ply} / {total}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                    className={`${navButton} text-xs font-bold`}
                    title={t('Flip Board')}
                  >
                    {t('Flip')}
                  </button>
                </div>

                <div className="rounded-xl border border-fg/10 bg-canvas p-2">
                  <EvalChart moves={moves} currentPly={ply} onSelectPly={goTo} height={54} />
                </div>
              </div>
            </div>

            <div className="flex min-h-0 w-full flex-col border-t border-fg/10 bg-canvas lg:w-[420px] lg:border-t-0 lg:border-l">
              <div className="flex shrink-0 items-center justify-between border-b border-fg/[0.08] px-4 py-2.5">
                <button type="button" onClick={() => setView('report')} className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-win">
                  <ChevronLeft className="h-4 w-4" />
                  <span>{t('Overview Report')}</span>
                </button>
                {mistakes.length > 0 && (
                  <button type="button" onClick={() => setView('retry')} className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-ink">
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{t('Retry mistakes ({n})', { n: mistakes.length })}</span>
                  </button>
                )}
              </div>

              <LiveEngineBar
                engine={engine}
                fen={fen}
                orientation={orientation}
                defaultShowLines={false}
                onPlayMoves={(line) => {
                  const last = line[line.length - 1];
                  if (last?.lastMove) setExplore({ fen: last.fen, lastMove: last.lastMove });
                }}
                className="mx-3 mt-2.5 shrink-0"
              />

              <MovePanel
                move={move}
                evalLabel={evalLabel}
                showBestMove={showBestMove}
                onToggleBestMove={() => setShowBestMove((b) => !b)}
                explanationOpen={explanationOpen}
                onToggleExplanation={() => setExplanationOpen((o) => !o)}
                onTrain={onAddToTraining ? (fenBefore) => onAddToTraining(fenToNodeId(fenBefore)) : undefined}
              />

              {explore && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-ink/20 bg-ink/10 px-4 py-2 text-xs">
                  <span className="font-semibold text-ink">{t('Exploring variation on board')}</span>
                  <button
                    type="button"
                    onClick={() => setExplore(null)}
                    className="flex cursor-pointer items-center gap-1 font-bold text-ink transition-colors hover:text-fg"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{t('Reset')}</span>
                  </button>
                </div>
              )}

              <ReviewMoveList moves={moves} currentPly={ply} onSelect={goTo} />
            </div>
          </div>
        )}

        {review && view === 'retry' && mistakes.length > 0 && (
          <RetryMistakes mistakes={mistakes} userColor={userColor} sound={sound} onExit={() => setView('report')} />
        )}

        {review && view === 'insights' && insights && (
          <ReviewInsights game={game} insights={insights} userColor={userColor} onOpenPly={openPly} onBack={() => setView('report')} />
        )}
      </motion.div>
    </div>
  );
}
