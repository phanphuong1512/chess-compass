'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import { claimUsage } from '@/lib/billing/premiumEvents';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { moveComment } from '@/lib/chess/moveComment';
import { errorText, tk } from '@/lib/i18n';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Plus,
  BarChart3,
  List,
  Eye,
  Loader2,
  Cpu,
  ArrowRight,
  RefreshCw,
  Trophy,
  Target,
  Smile,
  Frown,
  Meh,
} from 'lucide-react';
import { Chess } from 'chess.js';
import type { ImportedGame, Repertoire } from '@/types/chess';
import type { RepertoireDAG } from '@/lib/chess/dag';
import { fenToNodeId, STARTING_FEN } from '@/lib/chess/dag';
import {
  analyzeFullGameAsync,
  type GameReviewResult,
  type MoveReviewItem,
  type MoveClassification,
  CLASSIFICATION_META,
  gameReviewMemoryCache,
  invalidateGameReview,
  getGameReviewKey,
  getCachedGameReview,
} from '@/lib/chess/gameReview';
import { evaluateFenWithStockfish } from '@/lib/chess/stockfish';
import { INITIAL_CP } from '@/lib/chess/lichessModel';
import { whiteWinChances } from '@/lib/chess/moveGrading';
import { computeGameInsights, getGameResultBadges } from '@/lib/chess/gameInsights';
import { useStockfishLive } from '@/lib/chess/useStockfishLive';
import LiveEngineBar from './LiveEngineBar';
import ChessBoard, { type ClassificationBadge } from './ChessBoard';
import MaterialDifferenceBar from './MaterialDifferenceBar';
import { calculateMaterial } from '@/lib/chess/material';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { GraduationCap, ChartLineUp, Flame, Clock } from '@phosphor-icons/react';

interface GameReviewModalProps {
  game: ImportedGame;
  userColor?: 'white' | 'black';
  dag?: RepertoireDAG;
  activeRepertoire?: Repertoire | null;
  onClose: () => void;
  onAddToTraining?: (nodeId: string) => void;
}

export type ReviewViewMode = 'report' | 'detail' | 'retry' | 'insights';

interface RetryMistakeItem {
  ply: number;
  moveNumber: number;
  fenBefore: string;
  playedSan: string;
  playedUci: string;
  bestSan: string;
  bestUci: string;
  classification: MoveClassification;
  turn: 'white' | 'black';
}

// Circular SVG Accuracy Ring
const RING_RADIUS = 34;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS; // ~213.628

function AccuracyRing({
  accuracy,
  shown,
  className,
}: {
  accuracy?: number | null;
  shown?: string;
  className?: string;
}) {
  const pct = accuracy != null ? Math.min(100, Math.max(0, accuracy)) : null;
  const strokeDashoffset = pct != null ? RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * pct) / 100 : RING_CIRCUMFERENCE;

  return (
    <svg viewBox="0 0 84 84" className={className || 'size-20 sm:size-24'} role="img">
      <circle
        cx="42"
        cy="42"
        r={RING_RADIUS}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.15}
        strokeWidth="8"
      />
      {pct != null && (
        <circle
          cx="42"
          cy="42"
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 42 42)"
          className="text-win transition duration-700 ease-out"
        />
      )}
      <text
        x="42"
        y="47"
        textAnchor="middle"
        dominantBaseline="middle"
        className="fill-fg font-mono text-base font-extrabold"
      >
        {shown ?? (pct != null ? `${pct.toFixed(1)}%` : '-')}
      </text>
    </svg>
  );
}

// Interactive Monotone Evaluation Area Chart
function EvaluationAreaChart({
  moves,
  currentPly,
  onSelectPly,
  height = 72,
}: {
  moves: MoveReviewItem[];
  currentPly: number;
  onSelectPly: (ply: number) => void;
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{ ply: number; evalCp: number; x: number; y: number } | null>(null);

  const totalPlies = moves.length;
  if (totalPlies === 0) return null;

  const width = 800; // SVG internal coordinate width
  const padX = 12;
  const padY = 8;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const midY = padY + innerH / 2;

  // Compute (x, y) coordinates for all plies
  const points = moves.map((m, idx) => {
    const ply = idx + 1;
    const x = padX + (idx / Math.max(1, totalPlies - 1)) * innerW;
    // Clamp centipawns between -800 and +800
    const cp = Math.max(-800, Math.min(800, m.evalAfterCp || 0));
    // White advantage is up (negative delta from midY), Black advantage is down (positive delta)
    const norm = cp / 800;
    const y = midY - norm * (innerH / 2);
    const isError =
      m.classification === 'blunder' ||
      m.classification === 'mistake' ||
      m.classification === 'miss' ||
      m.classification === 'inaccuracy';
    const markerColor =
      m.classification === 'blunder'
        ? '#E11D48'
        : m.classification === 'mistake'
        ? '#F97316'
        : m.classification === 'miss'
        ? '#EF4444'
        : m.classification === 'inaccuracy'
        ? '#EAB308'
        : null;

    return { ply, x, y, cp, isError, markerColor, classification: m.classification };
  });

  // Construct SVG Area and Line paths
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${midY} L ${points[0].x.toFixed(1)} ${midY} Z`;

  // Active cursor x
  const activePoint = currentPly > 0 && currentPly <= totalPlies ? points[currentPly - 1] : null;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatio = (e.clientX - rect.left) / rect.width;
    const targetPly = Math.min(totalPlies, Math.max(1, Math.round(clickRatio * totalPlies)));
    onSelectPly(targetPly);
  };

  return (
    <div ref={containerRef} className="relative w-full overflow-hidden select-none cursor-pointer">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="w-full h-full block"
        style={{ height: `${height}px` }}
        onClick={handleSvgClick}
      >
        {/* Baseline dashed 0-line */}
        <line
          x1={padX}
          y1={midY}
          x2={width - padX}
          y2={midY}
          stroke="var(--line-strong)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {/* Evaluation Area fill */}
        <path d={areaPath} fill="var(--win)" fillOpacity="0.2" />

        {/* Evaluation curve stroke */}
        <path d={linePath} fill="none" stroke="var(--win)" strokeWidth="2" strokeLinejoin="round" />

        {/* Marker dots for errors / key moments */}
        {points.map((p) => {
          if (!p.isError || !p.markerColor) return null;
          return (
            <circle
              key={p.ply}
              cx={p.x}
              cy={p.y}
              r={p.classification === 'blunder' ? 4 : 3.5}
              fill={p.markerColor}
              stroke="var(--surface)"
              strokeWidth="1.5"
            />
          );
        })}

        {/* Active cursor line */}
        {activePoint && (
          <line
            x1={activePoint.x}
            y1={padY}
            x2={activePoint.x}
            y2={height - padY}
            stroke="var(--ink)"
            strokeWidth="2.5"
          />
        )}
      </svg>
    </div>
  );
}

export default function GameReviewModal({
  game,
  userColor = 'white',
  dag,
  activeRepertoire,
  onClose,
  onAddToTraining,
}: GameReviewModalProps) {
  const { t, tp } = useI18n();
  // 4 distinct ChessAtlas view modes: 'report', 'detail', 'retry', 'insights'
  const [viewMode, setViewMode] = useState<ReviewViewMode>('report');
  const [currentPly, setCurrentPly] = useState(0);
  const [showBestMove, setShowBestMove] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [boardOrientation, setBoardOrientation] = useState<'white' | 'black'>(userColor);
  const [enginePanelOpen, setEnginePanelOpen] = useState(true);

  // Interactive Variation Exploration state in Detail mode (useExploreLine in ChessAtlas)
  const [exploreFen, setExploreFen] = useState<string | null>(null);
  const [exploreLastMove, setExploreLastMove] = useState<{ from: string; to: string } | null>(null);
  const [exploreEvalCp, setExploreEvalCp] = useState<number | null>(null);

  // Retry Mistakes Mode State
  const [retryIndex, setRetryIndex] = useState(0);
  const [retryStatus, setRetryStatus] = useState<'asking' | 'solved' | 'played' | 'wrong' | 'revealed'>('asking');
  const [retryResults, setRetryResults] = useState<Record<number, boolean>>({});

  // Check in-memory cache once per game prop so mid-flight cache writes never re-trigger useEffect
  const cacheKey = getGameReviewKey(game);
  const initialCached = useMemo(
    () => gameReviewMemoryCache.get(cacheKey) || null,
    [cacheKey]
  );

  // Real Engine Analysis State
  const [reviewResult, setReviewResult] = useState<GameReviewResult | null>(initialCached);
  const [isLoading, setIsLoading] = useState(!initialCached);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [progressPercent, setProgressPercent] = useState(initialCached ? 100 : 0);
  const [progressText, setProgressText] = useState(
    initialCached ? t('Analysis ready') : t('Starting Stockfish 19…')
  );

  const mountedRef = useRef(true);
  const analysisRunIdRef = useRef(0);
  const moveListRef = useRef<HTMLDivElement>(null);
  const activeMoveButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Execute or Load Stockfish Analysis
  const runAnalysis = React.useCallback(
    (force = false) => {
      const runId = ++analysisRunIdRef.current;
      setIsLoading(true);
      setAnalysisError(null);
      setProgressPercent(15);
      setProgressText(force ? t('Re-analysing with Stockfish 19…') : t('Loading the game analysis…'));

      // Free plan: count this game against the monthly review limit. A review already saved on
      // this device costs nothing, and the same game again in one month counts once.
      (force ? Promise.resolve(null) : getCachedGameReview(game))
        .then((saved) => (saved ? true : claimUsage('game_review', cacheKey)))
        .then((allowed) => {
      if (!mountedRef.current || analysisRunIdRef.current !== runId) return;
      if (!allowed) {
        setAnalysisError(t('Monthly limit of Stockfish reviews reached on the free plan.'));
        setIsLoading(false);
        return;
      }
      analyzeFullGameAsync(
        game,
        userColor,
        dag,
        activeRepertoire ?? undefined,
        (pct, msg, params) => {
          if (mountedRef.current && analysisRunIdRef.current === runId) {
            setProgressPercent(pct);
            setProgressText(t(msg, params));
          }
        },
        force
      )
        .then((res) => {
          if (!mountedRef.current || analysisRunIdRef.current !== runId) return;
          setReviewResult(res);
          setProgressPercent(100);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error('Failed to analyze game with Stockfish:', err);
          if (!mountedRef.current || analysisRunIdRef.current !== runId) return;
          setAnalysisError(errorText(err, t, 'Engine analysis failed.'));
          setIsLoading(false);
        });
      });
    },
    [game, userColor, dag, activeRepertoire, cacheKey]
  );

  useEffect(() => {
    // If cached review has the telltale bugged 99.9% score, automatically re-analyze
    if (initialCached && initialCached.whiteAccuracy >= 99.8 && initialCached.blackAccuracy >= 99.8) {
      invalidateGameReview(game).finally(() => {
        if (mountedRef.current) runAnalysis(true);
      });
      return;
    }
    // If not already in memory cache, run analysis
    if (!initialCached) {
      runAnalysis(false);
    }
  }, [initialCached, runAnalysis, game]);

  const handleForceReanalyze = async () => {
    await invalidateGameReview(game);
    runAnalysis(true);
  };

  const totalPlies = reviewResult ? (reviewResult.moves?.length ?? 0) : 0;
  const currentMove: MoveReviewItem | undefined =
    reviewResult && currentPly > 0 ? reviewResult.moves[currentPly - 1] : undefined;
  const currentComment = currentMove ? moveComment(currentMove, t) : null;

  // Reset interactive variation exploration whenever currentPly changes
  useEffect(() => {
    setExploreFen(null);
    setExploreLastMove(null);
    setExploreEvalCp(null);
  }, [currentPly]);

  // Evaluate explored sideline position with real Stockfish
  useEffect(() => {
    if (!exploreFen) {
      setExploreEvalCp(null);
      return;
    }
    let cancelled = false;
    evaluateFenWithStockfish(exploreFen)
      .then((res) => {
        if (!cancelled) setExploreEvalCp(res.scoreCp);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [exploreFen]);

  // Deriving baseGameFen directly guarantees 100% accurate piece positions
  const baseGameFen = useMemo(() => {
    if (!reviewResult || !reviewResult.moves || reviewResult.moves.length === 0) {
      return STARTING_FEN;
    }
    if (currentPly <= 0) {
      return reviewResult.moves[0]?.fenBefore || reviewResult.positions?.[0] || STARTING_FEN;
    }
    const moveIdx = Math.min(currentPly - 1, reviewResult.moves.length - 1);
    return reviewResult.moves[moveIdx]?.fenAfter || STARTING_FEN;
  }, [reviewResult, currentPly]);

  const currentFen = exploreFen ?? baseGameFen;
  const isExploring = exploreFen !== null;

  // Live Stockfish 19 NNUE + Lichess cloud eval for Detail Analysis & Variation Exploration
  const detailLiveEngine = useStockfishLive(
    currentFen,
    viewMode === 'detail' && !isLoading
  );

  // Handle free-play variation exploration move on the board in Detail mode (ChessAtlas zs)
  const handleExploreBoardMove = React.useCallback(
    (move: { from: string; to: string; san: string; promotion?: string }) => {
      try {
        const chess = new Chess(currentFen);
        const res = chess.move({
          from: move.from,
          to: move.to,
          promotion: move.promotion || 'q',
        });
        if (res) {
          setExploreFen(chess.fen());
          setExploreLastMove({ from: res.from, to: res.to });
        }
      } catch {}
    },
    [currentFen]
  );

  // Compute full ChessAtlas Game Insights (er in useEngineEnabled-CClyn6Sc.js)
  const insightsData = useMemo(() => {
    if (!reviewResult) return null;
    return computeGameInsights(game, reviewResult, userColor);
  }, [game, reviewResult, userColor]);

  // End-of-game King Result Badges (pieceBadges in ChessAtlas when currentPly === totalPlies)
  const endOfGameBadges = useMemo((): ClassificationBadge[] | null => {
    if (viewMode !== 'detail' || isExploring || !reviewResult || totalPlies === 0 || currentPly !== totalPlies) {
      return null;
    }
    return getGameResultBadges(baseGameFen, game.result, game.pgn, game.termination);
  }, [viewMode, isExploring, reviewResult, totalPlies, currentPly, baseGameFen, game.result, game.pgn]);

  // Extract all retryable mistakes for the user
  const retryMistakes = useMemo((): RetryMistakeItem[] => {
    if (!reviewResult || !reviewResult.moves) return [];
    const items: RetryMistakeItem[] = [];

    for (const m of reviewResult.moves) {
      if (m.turn !== userColor) continue;

      const isMistake =
        m.classification === 'blunder' ||
        m.classification === 'mistake' ||
        m.classification === 'miss' ||
        m.classification === 'inaccuracy';

      if (!isMistake) continue;
      if (!m.bestMove) continue;

      const playedUci = `${m.from}${m.to}`;
      const bestUci = `${m.bestMove.from}${m.bestMove.to}`;
      if (playedUci === bestUci) continue;

      items.push({
        ply: m.ply,
        moveNumber: m.moveNumber,
        fenBefore: m.fenBefore,
        playedSan: m.san,
        playedUci,
        bestSan: m.bestMove.san,
        bestUci,
        classification: m.classification,
        turn: userColor,
      });
    }

    return items;
  }, [reviewResult, userColor]);

  const activeMistake: RetryMistakeItem | undefined = retryMistakes[retryIndex];

  // Auto-scroll the move list when current ply changes
  useEffect(() => {
    if (activeMoveButtonRef.current && moveListRef.current) {
      activeMoveButtonRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [currentPly]);

  // Keyboard navigation (Left, Right, Space)
  useEffect(() => {
    if (isLoading || !reviewResult || viewMode === 'retry') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentPly((p) => Math.max(0, p - 1));
        setShowBestMove(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentPly((p) => Math.min(totalPlies, p + 1));
        setShowBestMove(false);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoading, reviewResult, totalPlies, viewMode, onClose]);

  // Auto-play interval
  useEffect(() => {
    if (!isPlaying || !reviewResult || viewMode !== 'detail') return;
    const interval = setInterval(() => {
      setCurrentPly((prev) => {
        if (prev >= totalPlies) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1400);

    return () => clearInterval(interval);
  }, [isPlaying, reviewResult, totalPlies, soundEnabled, viewMode]);

  // Destination square badge glyph on ChessBoard (ChessAtlas destination glyph overlay)
  const classificationBadge = useMemo((): ClassificationBadge | null => {
    if (viewMode !== 'detail' || isExploring || !currentMove) return null;
    const meta = CLASSIFICATION_META[currentMove.classification];
    if (!meta) return null;
    return {
      square: currentMove.to,
      color: meta.dotColor,
      glyph: meta.short,
      icon: meta.label,
    };
  }, [viewMode, isExploring, currentMove]);

  // Constructed arrows for ChessBoard
  const boardArrows = useMemo(() => {
    if (viewMode === 'retry') {
      if (!activeMistake) return [];
      if (retryStatus === 'asking' || retryStatus === 'wrong' || retryStatus === 'played') {
        // Red arrow showing the played blunder
        return [
          {
            from: activeMistake.playedUci.slice(0, 2),
            to: activeMistake.playedUci.slice(2, 4),
            color: '#EF4444',
          },
        ];
      }
      if (retryStatus === 'solved' || retryStatus === 'revealed') {
        // Green arrow showing the best move
        return [
          {
            from: activeMistake.bestUci.slice(0, 2),
            to: activeMistake.bestUci.slice(2, 4),
            color: '#10B981',
          },
        ];
      }
      return [];
    }

    // Detail mode arrows
    const list: Array<{ from: string; to: string; color: string }> = [];
    if (!isExploring && currentMove) {
      // Show green arrow for Stockfish best move recommendation on mistakes
      if (
        (showBestMove ||
          currentMove.classification === 'blunder' ||
          currentMove.classification === 'mistake' ||
          currentMove.classification === 'miss') &&
        currentMove.bestMove &&
        (currentMove.bestMove.from !== currentMove.from || currentMove.bestMove.to !== currentMove.to)
      ) {
        list.push({
          from: currentMove.bestMove.from,
          to: currentMove.bestMove.to,
          color: '#10B981',
        });
      }
    }

    if (detailLiveEngine.settings.enabled && detailLiveEngine.settings.showArrows) {
      for (const engArrow of detailLiveEngine.bestMoveArrows) {
        if (!list.some((a) => a.from === engArrow.from && a.to === engArrow.to)) {
          list.push(engArrow);
        }
      }
    }

    return list;
  }, [
    viewMode,
    activeMistake,
    retryStatus,
    isExploring,
    currentMove,
    showBestMove,
    detailLiveEngine.settings.enabled,
    detailLiveEngine.settings.showArrows,
    detailLiveEngine.bestMoveArrows,
  ]);

  const lastMoveHighlight = useMemo(() => {
    if (viewMode === 'retry') return null;
    if (isExploring) return exploreLastMove;
    if (!currentMove) return null;
    return { from: currentMove.from, to: currentMove.to };
  }, [viewMode, isExploring, exploreLastMove, currentMove]);

  // Chess.com Real Win Probability & Eval Bar State (respects live exploration & orientation)
  const activeEvalCp = useMemo(() => {
    if (isExploring && exploreEvalCp !== null) return exploreEvalCp;
    return currentMove ? currentMove.evalAfterCp : (reviewResult?.evalHistory[currentPly] ?? INITIAL_CP);
  }, [isExploring, exploreEvalCp, currentMove, reviewResult, currentPly]);

  const winProbWhite = useMemo(() => {
    const clamped = 50 + 50 * whiteWinChances(activeEvalCp, null);
    return Math.min(97, Math.max(3, clamped));
  }, [activeEvalCp]);

  const evalLabel = useMemo(() => {
    if (Math.abs(activeEvalCp) >= 25000) {
      return activeEvalCp > 0 ? '+M' : '-M';
    }
    const score = activeEvalCp / 100;
    return `${score > 0 ? '+' : ''}${score.toFixed(1)}`;
  }, [activeEvalCp]);

  // Mascot Mood & Summary Header
  const mascotMood = useMemo(() => {
    if (!reviewResult) return { expression: 'idle', title: t('Game analysed'), desc: '' };
    const userAcc = userColor === 'white' ? reviewResult.whiteAccuracy : reviewResult.blackAccuracy;
    const oppAcc = userColor === 'white' ? reviewResult.blackAccuracy : reviewResult.whiteAccuracy;
    const res = game.result;

    const isWin =
      (userColor === 'white' && res === '1-0') || (userColor === 'black' && res === '0-1');
    const isLoss =
      (userColor === 'white' && res === '0-1') || (userColor === 'black' && res === '1-0');

    if (isWin) {
      return {
        expression: 'happy' as const,
        title: t('You won'),
        desc: t('Your accuracy: {you}%. Your opponent’s: {opp}%.', { you: userAcc.toFixed(1), opp: oppAcc.toFixed(1) }),
      };
    }
    if (isLoss) {
      return {
        expression: 'sad' as const,
        title: t('You lost'),
        desc: t('Your accuracy: {you}%. Your opponent’s: {opp}%.', { you: userAcc.toFixed(1), opp: oppAcc.toFixed(1) }),
      };
    }
    return {
      expression: 'idle' as const,
      title: game.result === '1/2-1/2' ? t('Draw') : t('Game analysed'),
      desc: t('Your accuracy: {you}%. Your opponent’s: {opp}%.', { you: userAcc.toFixed(1), opp: oppAcc.toFixed(1) }),
    };
  }, [reviewResult, userColor, game.result, t]);

  // Move validation handler for Retry Mistakes Mode
  const handleRetryBoardMove = (move: { from: string; to: string; san: string; promotion?: string }) => {
    if (!activeMistake) return;
    const playedUci = `${move.from}${move.to}`;
    const bestUci = activeMistake.bestUci.slice(0, 4);

    if (move.san === activeMistake.bestSan || playedUci === bestUci) {
      // Correct best move!
      setRetryStatus('solved');
      setRetryResults((prev) => ({ ...prev, [retryIndex]: true }));
    } else if (move.san === activeMistake.playedSan || playedUci === activeMistake.playedUci) {
      // Repeated original mistake
      setRetryStatus('played');
    } else {
      // Wrong move
      setRetryStatus('wrong');
      setRetryResults((prev) => ({ ...prev, [retryIndex]: false }));
    }
  };

  const handleNextMistake = () => {
    if (retryIndex + 1 < retryMistakes.length) {
      setRetryIndex((i) => i + 1);
      setRetryStatus('asking');
    } else {
      // Done with all mistakes
      setViewMode('report');
    }
  };

  const handleStartRetry = () => {
    if (retryMistakes.length === 0) return;
    setRetryIndex(0);
    setRetryStatus('asking');
    setRetryResults({});
    setViewMode('retry');
  };

  const classificationOrder: MoveClassification[] = [
    'brilliant',
    'great',
    'best',
    'forced',
    'excellent',
    'good',
    'book',
    'inaccuracy',
    'mistake',
    'miss',
    'blunder',
  ];

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-scrim backdrop-blur-md p-2 sm:p-4 lg:p-6 overflow-hidden select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className="relative w-full max-w-[1240px] h-[95vh] max-h-[920px] rounded-2xl border border-fg/10 bg-surface text-fg flex flex-col shadow-2xl overflow-hidden"
      >
        {/* ========================================================================= */}
        {/* TOP MODAL BAR: Breadcrumbs, View Switcher Tabs, Settings & Close         */}
        {/* ========================================================================= */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-fg/[0.08] bg-canvas shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-win text-on-ink font-black text-xs shrink-0">
              CC
            </span>
            <div className="truncate">
              <h2 className="text-sm font-bold text-fg truncate flex items-center gap-2">
                <span>{t('Game Review')}</span>
                <span className="text-xs font-mono text-fg-2 font-normal">
                  ({game.white} vs {game.black})
                </span>
              </h2>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1 bg-fg/5 p-1 rounded-xl border border-fg/10">
            <button
              type="button"
              onClick={() => setViewMode('report')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'report'
                  ? 'bg-win text-on-ink'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>{t('Report')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('detail');
                if (currentPly === 0) setCurrentPly(1);
              }}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'detail'
                  ? 'bg-win text-on-ink'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>{t('Analysis')}</span>
            </button>
            <button
              type="button"
              onClick={handleStartRetry}
              disabled={retryMistakes.length === 0}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${
                viewMode === 'retry'
                  ? 'bg-win text-on-ink'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{t('Retry ({n})', { n: retryMistakes.length })}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('insights')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'insights'
                  ? 'bg-win text-on-ink'
                  : 'text-fg-2 hover:text-fg'
              }`}
            >
              <ChartLineUp className="h-3.5 w-3.5" weight="bold" />
              <span>{t('Insights')}</span>
            </button>
          </div>

          {/* Actions: Sound, Re-analyze, Close */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="p-1.5 rounded-lg text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors"
              title={soundEnabled ? t('Mute sounds') : t('Turn sounds on')}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleForceReanalyze}
              className="p-1.5 rounded-lg text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors"
              title={t('Force Engine Re-analysis')}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-fg-2 hover:text-fg hover:bg-fg/10 transition-colors ml-1"
              title={t('Close Review')}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* LOADING OVERLAY: Engine Calculation Progress                              */}
        {/* ========================================================================= */}
        {isLoading && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-surface/95 backdrop-blur-md px-6">
            <div className="w-full max-w-md p-6 rounded-2xl bg-raised border border-fg/10 shadow-2xl text-center flex flex-col items-center gap-4">
              <div className="relative">
                <Loader2 className="h-10 w-10 text-win animate-spin" />
                <Cpu className="h-5 w-5 text-fg absolute inset-0 m-auto" />
              </div>
              <div>
                <h3 className="text-base font-bold text-fg">{t('Stockfish 19 NNUE Engine Review')}</h3>
                <p className="text-xs text-fg-2 mt-1 font-mono">{progressText}</p>
              </div>
              <div className="w-full bg-fg/10 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-win h-full rounded-full transition duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* FALLBACK ERROR STATE: Retry if engine analysis failed                     */}
        {/* ========================================================================= */}
        {!isLoading && !reviewResult && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
            <p className="text-sm font-bold text-loss">
              {analysisError || t('Could not complete the engine review.')}
            </p>
            <button
              type="button"
              onClick={handleForceReanalyze}
              className="rounded-xl bg-win hover:bg-win text-on-ink font-bold text-xs px-4 py-2 cursor-pointer"
            >
              {t('Retry Engine Analysis')}
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW MODE 1: REPORT VIEW (Overview, Dual Accuracy Rings, Table, CTAs)      */}
        {/* ========================================================================= */}
        {viewMode === 'report' && reviewResult && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-4xl mx-auto w-full">
            {/* Mascot Coach Speech Bubble (ChessAtlas Ct in useEngineEnabled-CClyn6Sc.js) */}
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-win/20 text-win border border-win/30 shrink-0">
                {mascotMood.expression === 'happy' ? (
                  <Smile className="h-8 w-8 sm:h-9 sm:w-9" />
                ) : mascotMood.expression === 'sad' ? (
                  <Frown className="h-8 w-8 sm:h-9 sm:w-9" />
                ) : (
                  <Meh className="h-8 w-8 sm:h-9 sm:w-9" />
                )}
              </div>
              <div className="relative flex-1 min-w-0 rounded-2xl bg-raised px-4 py-3 text-fg shadow-[0_6px_20px_-6px_rgba(0,0,0,0.5)]">
                <div className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rotate-45 bg-raised" />
                <p className="relative text-sm sm:text-base font-extrabold text-fg">{mascotMood.title}</p>
                <p className="relative text-xs sm:text-sm text-fg-3 mt-0.5 leading-relaxed">{mascotMood.desc}</p>
              </div>
            </div>

            {/* Dual Circular SVG Accuracy Rings */}
            <div className="grid grid-cols-2 gap-4">
              {/* White Player Ring */}
              <div
                className={`p-4 rounded-2xl border flex flex-col items-center text-center gap-3 transition-colors ${
                  userColor === 'white'
                    ? 'border-win/40 bg-win/5'
                    : 'border-fg/10 bg-fg/[0.02]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-raised ring-2 ring-fg/20" />
                  <span className="text-xs font-bold text-fg truncate max-w-[140px]">
                    {game.white}
                  </span>
                  {game.whiteRating && (
                    <span className="text-2xs font-mono text-fg-2">({game.whiteRating})</span>
                  )}
                </div>
                <AccuracyRing accuracy={reviewResult.whiteAccuracy} />
                <span className="text-2xs text-fg-2 font-semibold">
                  {t('White Accuracy')}
                </span>
              </div>

              {/* Black Player Ring */}
              <div
                className={`p-4 rounded-2xl border flex flex-col items-center text-center gap-3 transition-colors ${
                  userColor === 'black'
                    ? 'border-win/40 bg-win/5'
                    : 'border-fg/10 bg-fg/[0.02]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-surface border border-fg/50" />
                  <span className="text-xs font-bold text-fg truncate max-w-[140px]">
                    {game.black}
                  </span>
                  {game.blackRating && (
                    <span className="text-2xs font-mono text-fg-2">({game.blackRating})</span>
                  )}
                </div>
                <AccuracyRing accuracy={reviewResult.blackAccuracy} />
                <span className="text-2xs text-fg-2 font-semibold">
                  {t('Black Accuracy')}
                </span>
              </div>
            </div>

            {/* Interactive Monotone Evaluation Area Chart */}
            <div className="rounded-2xl border border-fg/10 bg-canvas p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs text-fg-2 font-medium px-1">
                <span>{t('Evaluation Timeline')}</span>
                <span className="text-2xs font-mono">{t('Click point to jump to ply')}</span>
              </div>
              <EvaluationAreaChart
                moves={reviewResult.moves}
                currentPly={currentPly}
                onSelectPly={(ply) => {
                  setCurrentPly(ply);
                  setViewMode('detail');
                }}
                height={84}
              />
            </div>

            {/* 4-Column Move Classification Breakdown Table */}
            <div className="rounded-2xl border border-fg/10 bg-fg/[0.02] overflow-hidden p-4">
              <div className="grid grid-cols-[1fr_3.5rem_2.5rem_3.5rem] items-center gap-2 pb-2 mb-2 border-b border-fg/10 text-xs text-fg-2 font-semibold px-2">
                <span>{t('Classification')}</span>
                <span className="text-center">{t('White')}</span>
                <span className="text-center">{t('Icon')}</span>
                <span className="text-center">{t('Black')}</span>
              </div>

              <div className="flex flex-col gap-1.5">
                {classificationOrder.map((cat) => {
                  const meta = CLASSIFICATION_META[cat];
                  const wCount = reviewResult.counts.white[cat] || 0;
                  const bCount = reviewResult.counts.black[cat] || 0;
                  if (wCount === 0 && bCount === 0) return null;

                  return (
                    <div
                      key={cat}
                      className="grid grid-cols-[1fr_3.5rem_2.5rem_3.5rem] items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-fg/[0.04] transition-colors text-xs"
                    >
                      <span className="font-semibold text-fg">{meta.label}</span>
                      <span
                        className="text-center font-mono font-bold text-sm"
                        style={{ color: wCount > 0 ? meta.dotColor : 'var(--fg-3)' }}
                      >
                        {wCount}
                      </span>
                      <div className="flex items-center justify-center">
                        <ClassificationIcon classification={cat} size={24} />
                      </div>
                      <span
                        className="text-center font-mono font-bold text-sm"
                        style={{ color: bCount > 0 ? meta.dotColor : 'var(--fg-3)' }}
                      >
                        {bCount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons: Start Review + Secondary Row (Retry Mistakes & Insights) */}
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setViewMode('detail');
                  setCurrentPly(1);
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-win hover:bg-win py-3.5 text-sm font-extrabold text-on-ink transition-transform active:scale-[0.98] cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{t('Start Review')}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleStartRetry}
                  disabled={retryMistakes.length === 0}
                  className="flex items-center justify-center gap-2 rounded-xl border border-fg/15 bg-fg/5 hover:bg-fg/10 py-3 text-xs sm:text-sm font-bold text-fg transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4 text-ink" />
                  <span>{t('Retry mistakes ({n})', { n: retryMistakes.length })}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('insights')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-fg/15 bg-fg/5 hover:bg-fg/10 py-3 text-xs sm:text-sm font-bold text-fg transition-colors cursor-pointer"
                >
                  <ChartLineUp className="h-4 w-4 text-win" weight="bold" />
                  <span>{t('Insights')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW MODE 2: DETAIL VIEW (Board + EvalBar + Coach Box + Move List)        */}
        {/* ========================================================================= */}
        {viewMode === 'detail' && reviewResult && (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* Left Column: Board + Eval Bar + Navigation */}
            <div className="flex-1 flex flex-col items-center justify-center p-3 sm:p-5 overflow-y-auto">
              <div className="w-full max-w-[560px] flex flex-col gap-3">
                {/* Board Container with Left-attached Vertical EvalBar */}
                <div className="relative flex items-stretch gap-2.5 w-full">
                  {/* Full-Height Eval Bar */}
                  <div
                    className={`w-4 sm:w-5 rounded-md bg-side-b border border-fg/10 flex flex-col ${
                      boardOrientation === 'white' ? 'justify-end' : 'justify-start'
                    } overflow-hidden relative`}
                  >
                    <div
                      className="w-full bg-side-w transition-[height] duration-300"
                      style={{ height: `${winProbWhite}%` }}
                    />
                    <div
                      className={`pointer-events-none absolute inset-x-0 flex items-center justify-center ${
                        (activeEvalCp >= 0 && boardOrientation === 'white') ||
                        (activeEvalCp < 0 && boardOrientation === 'black')
                          ? 'bottom-1'
                          : 'top-1'
                      }`}
                    >
                      <span
                        className={`text-2xs font-mono font-extrabold drop-shadow-xs ${
                          activeEvalCp >= 0 ? 'text-side-b' : 'text-side-w'
                        }`}
                      >
                        {evalLabel}
                      </span>
                    </div>
                  </div>

                  {/* Interactive ChessBoard with Destination Square Badge Glyph & End-of-game King Badges */}
                  <div className="flex-1 min-w-0">
                    <ChessBoard
                      align="start"
                      fen={currentFen}
                      orientation={boardOrientation}
                      interactive={true}
                      onMove={handleExploreBoardMove}
                      lastMove={lastMoveHighlight}
                      sound={soundEnabled}
                      arrows={boardArrows}
                      classificationBadge={classificationBadge}
                      pieceBadges={endOfGameBadges}
                    />
                  </div>
                </div>

                {/* Bottom Board Navigation Controls */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPly(0);
                        setShowBestMove(false);
                      }}
                      disabled={currentPly <= 0}
                      className="p-2 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      title={t('First Move')}
                    >
                      <ChevronsLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPly((p) => Math.max(0, p - 1));
                        setShowBestMove(false);
                      }}
                      disabled={currentPly <= 0}
                      className="p-2 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      title={t('Previous Move')}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="p-2 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg transition-colors"
                      title={isPlaying ? 'Pause' : 'Play'}
                    >
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPly((p) => Math.min(totalPlies, p + 1));
                        setShowBestMove(false);
                      }}
                      disabled={currentPly >= totalPlies}
                      className="p-2 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      title={t('Next Move')}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPly(totalPlies);
                        setShowBestMove(false);
                      }}
                      disabled={currentPly >= totalPlies}
                      className="p-2 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      title={t('Last Move')}
                    >
                      <ChevronsRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Centered Ply Counter */}
                  <span className="text-xs font-mono font-bold text-fg-2">
                    {currentPly} / {totalPlies}
                  </span>

                  <button
                    type="button"
                    onClick={() => setBoardOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                    className="p-2 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg transition-colors text-xs font-bold"
                    title={t('Flip Board')}
                  >
                    {t('Flip')}
                  </button>
                </div>

                {/* Mini Evaluation Area Chart */}
                <div className="rounded-xl border border-fg/10 bg-canvas p-2">
                  <EvaluationAreaChart
                    moves={reviewResult.moves}
                    currentPly={currentPly}
                    onSelectPly={(ply) => setCurrentPly(ply)}
                    height={54}
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Coach Narration Box + Scrollable Move List */}
            <div className="w-full lg:w-[420px] border-t lg:border-t-0 lg:border-l border-fg/10 bg-canvas flex flex-col min-h-0">
              {/* Back to Overview CTA */}
              <div className="px-4 py-2.5 border-b border-fg/[0.08] flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('report')}
                  className="flex items-center gap-1.5 text-xs font-bold text-win hover:text-win transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>{t('Overview Report')}</span>
                </button>
                {retryMistakes.length > 0 && (
                  <button
                    type="button"
                    onClick={handleStartRetry}
                    className="flex items-center gap-1.5 text-xs font-bold text-ink hover:text-ink transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{t('Retry mistakes ({n})', { n: retryMistakes.length })}</span>
                  </button>
                )}
              </div>

              {/* Live Stockfish 19 NNUE MultiPV Engine Bar */}
              <LiveEngineBar
                engine={detailLiveEngine}
                fen={currentFen}
                orientation={boardOrientation}
                defaultShowLines={false}
                onPlayMoves={(moves) => {
                  const last = moves[moves.length - 1];
                  if (last) {
                    setExploreFen(last.fen);
                    setExploreLastMove(last.lastMove);
                  }
                }}
                className="mx-3 mt-2.5 shrink-0"
              />

              {/* Coach Narration Speech Bubble (ChessAtlas jn in coach-narration-DW2jGx1m.js) */}
              <div className="p-3.5 border-b border-fg/[0.08] bg-surface shrink-0">
                {currentMove ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-3">
                      <div className="shrink-0">
                        <ClassificationIcon classification={currentMove.classification} size={34} />
                      </div>
                      <div className="relative flex-1 min-w-0 rounded-2xl bg-raised px-3.5 py-2.5 text-fg shadow-[0_6px_20px_-6px_rgba(0,0,0,0.45)]">
                        <div className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rotate-45 bg-raised" />
                        <div className="relative flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-fg truncate">
                            {Math.ceil(currentMove.ply / 2)}.
                            {currentMove.ply % 2 === 1 ? '' : '..'} {currentMove.san} · {t(CLASSIFICATION_META[currentMove.classification]?.label ?? '')}
                          </span>
                          <span className="shrink-0 rounded-md bg-fg/10 px-1.5 py-0.5 font-mono text-2xs font-bold text-fg">
                            {evalLabel}
                          </span>
                        </div>
                        <p className="relative mt-1 text-xs leading-snug text-fg-3">
                          {currentComment?.comment}
                          {currentMove.bestMove &&
                            currentMove.bestMove.san !== currentMove.san &&
                            (currentMove.classification === 'inaccuracy' ||
                              currentMove.classification === 'mistake' ||
                              currentMove.classification === 'miss' ||
                              currentMove.classification === 'blunder') && (
                              <span className="ml-1 font-bold text-win">
                                {t('Best was {move}.', { move: currentMove.bestMove.san })}
                              </span>
                            )}
                        </p>
                      </div>
                    </div>

                    {/* Repertoire Match or Deviation Banner (ChessAtlas Rn / yr) */}
                    {currentMove.isRepertoireMove && (
                      <div className="flex items-center gap-2 rounded-xl border border-win/30 bg-win/10 px-3 py-1.5 text-xs font-semibold text-win">
                        <BookOpen className="h-3.5 w-3.5 shrink-0 text-win" />
                        <span>{t('Matches your opening repertoire preparation')}</span>
                      </div>
                    )}
                    {currentMove.isDeviation && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-loss/30 bg-loss/10 px-3 py-2 text-xs">
                        <div className="flex items-center gap-2 text-loss">
                          <span className="size-2 rounded-full bg-loss shrink-0" />
                          <span>
                            {t('Repertoire deviation: your prepared move was')}{' '}
                            <strong className="font-mono text-fg">{currentMove.expectedRepertoireSan}</strong>
                          </span>
                        </div>
                        {onAddToTraining && (
                          <button
                            type="button"
                            onClick={() => onAddToTraining(fenToNodeId(currentMove.fenBefore))}
                            className="shrink-0 rounded-lg bg-loss/20 hover:bg-loss/30 border border-loss/40 px-2 py-1 text-2xs font-bold text-loss transition-colors cursor-pointer"
                          >
                            {t('Train')}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Best Move Arrow Toggle & Collapsible SF 19 NNUE Live Engine Header */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setEnginePanelOpen((o) => !o)}
                        className="flex items-center gap-1.5 text-2xs font-mono font-bold text-fg-2 hover:text-fg transition-colors cursor-pointer"
                      >
                        <Cpu className="h-3.5 w-3.5 text-win" />
                        <span>{t('SF 19 NNUE')}</span>
                        <span className="rounded bg-fg/10 px-1.5 py-0.2 text-2xs text-win">
                          {evalLabel}
                        </span>
                      </button>

                      {currentMove.bestMove && (
                        <button
                          type="button"
                          onClick={() => setShowBestMove((b) => !b)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            showBestMove
                              ? 'bg-win text-on-ink'
                              : 'bg-fg/5 border border-fg/10 text-win hover:bg-fg/10'
                          }`}
                        >
                          <Lightbulb className="h-3.5 w-3.5" />
                          <span>{t('Best: {move}', { move: currentMove.bestMove.san })}</span>
                        </button>
                      )}
                    </div>

                    {enginePanelOpen && currentComment?.explanation && (
                      <div className="p-2.5 rounded-xl bg-fg/[0.03] border border-fg/[0.06] text-xs text-fg-2 font-sans leading-relaxed">
                        {currentComment?.explanation}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-3">
                    <p className="text-xs text-fg-2">
                      {t('Starting position. Use arrow keys or play moves on the board to explore variations.')}
                    </p>
                  </div>
                )}
              </div>

              {/* Exploring Variation Banner (ChessAtlas Os in useEngineEnabled-CClyn6Sc.js) */}
              {isExploring && (
                <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-ink/20 bg-ink/10 text-xs shrink-0">
                  <span className="font-semibold text-ink">{t('Exploring variation on board')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setExploreFen(null);
                      setExploreLastMove(null);
                    }}
                    className="flex items-center gap-1 font-bold text-ink hover:text-fg transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{t('Reset')}</span>
                  </button>
                </div>
              )}

              {/* Scrollable Move List (ChessAtlas Pn in replay-positions-D4kalvHx.js) */}
              <div ref={moveListRef} className="flex-1 overflow-y-auto p-2 divide-y divide-fg/[0.03]">
                {Array.from({ length: Math.ceil(totalPlies / 2) }).map((_, moveNumberIdx) => {
                  const moveNumber = moveNumberIdx + 1;
                  const whitePly = moveNumberIdx * 2 + 1;
                  const blackPly = moveNumberIdx * 2 + 2;

                  const whiteMove = reviewResult.moves[whitePly - 1];
                  const blackMove = reviewResult.moves[blackPly - 1];

                  return (
                    <div
                      key={moveNumber}
                      className="grid grid-cols-[2.5rem_1fr_1fr] items-center gap-1.5 py-1 px-2 hover:bg-fg/[0.02] rounded-lg text-xs font-mono"
                    >
                      <span className="text-fg-3 font-semibold">{moveNumber}.</span>

                      {/* White Move Button */}
                      {whiteMove ? (
                        <button
                          type="button"
                          ref={currentPly === whitePly ? activeMoveButtonRef : undefined}
                          onClick={() => {
                            setCurrentPly(whitePly);
                            setShowBestMove(false);
                          }}
                          className={`flex items-center justify-between px-2 py-1 rounded-md transition-colors cursor-pointer ${
                            currentPly === whitePly
                              ? 'bg-win text-on-ink font-bold'
                              : 'hover:bg-fg/5 text-fg'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <ClassificationIcon classification={whiteMove.classification} size={15} />
                            <span>{whiteMove.san}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            {whiteMove.isDeviation && (
                              <span
                                className="text-2xs text-loss"
                                title={t('Repertoire deviation (expected {move})', { move: whiteMove.expectedRepertoireSan ?? '' })}
                              >
                                ●
                              </span>
                            )}
                            {whiteMove.isTransposition && (
                              <span className="text-2xs text-ink" title={t('Transposed into repertoire')}>
                                ⇄
                              </span>
                            )}
                          </span>
                        </button>
                      ) : (
                        <span />
                      )}

                      {/* Black Move Button */}
                      {blackMove ? (
                        <button
                          type="button"
                          ref={currentPly === blackPly ? activeMoveButtonRef : undefined}
                          onClick={() => {
                            setCurrentPly(blackPly);
                            setShowBestMove(false);
                          }}
                          className={`flex items-center justify-between px-2 py-1 rounded-md transition-colors cursor-pointer ${
                            currentPly === blackPly
                              ? 'bg-win text-on-ink font-bold'
                              : 'hover:bg-fg/5 text-fg'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <ClassificationIcon classification={blackMove.classification} size={15} />
                            <span>{blackMove.san}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            {blackMove.isDeviation && (
                              <span
                                className="text-2xs text-loss"
                                title={t('Repertoire deviation (expected {move})', { move: blackMove.expectedRepertoireSan ?? '' })}
                              >
                                ●
                              </span>
                            )}
                            {blackMove.isTransposition && (
                              <span className="text-2xs text-ink" title={t('Transposed into repertoire')}>
                                ⇄
                              </span>
                            )}
                          </span>
                        </button>
                      ) : (
                        <span />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW MODE 3: RETRY MISTAKES VIEW (Interactive Mistake Solving Mode)       */}
        {/* ========================================================================= */}
        {viewMode === 'retry' && activeMistake && (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* Left: Board with Pre-Mistake Position */}
            <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto">
              <div className="w-full max-w-[540px] flex flex-col gap-3">
                {/* Stepper Progress */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-ink">
                      Mistake {retryIndex + 1} of {retryMistakes.length}
                    </span>
                    <span className="text-2xs font-mono text-fg-2">
                      (Move {activeMistake.moveNumber} for {activeMistake.turn})
                    </span>
                  </div>

                  {/* Progress Dots */}
                  <div className="flex items-center gap-1.5">
                    {retryMistakes.map((_, idx) => (
                      <span
                        key={idx}
                        className={`size-2 rounded-full transition ${
                          retryResults[idx] === true
                            ? 'bg-win'
                            : retryResults[idx] === false
                            ? 'bg-loss'
                            : idx === retryIndex
                            ? 'bg-ink scale-125'
                            : 'bg-fg/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Interactive ChessBoard */}
                <div>
                  <ChessBoard
                    fen={activeMistake.fenBefore}
                    orientation={userColor}
                    sound={soundEnabled}
                    onMove={
                      retryStatus === 'asking' || retryStatus === 'wrong' || retryStatus === 'played'
                        ? handleRetryBoardMove
                        : undefined
                    }
                    interactive={
                      retryStatus === 'asking' || retryStatus === 'wrong' || retryStatus === 'played'
                    }
                    arrows={boardArrows}
                  />
                </div>
              </div>
            </div>

            {/* Right: Coach Feedback, Solution & Progression */}
            <div className="w-full lg:w-[400px] border-t lg:border-t-0 lg:border-l border-fg/10 bg-canvas p-5 flex flex-col justify-between">
              <div className="flex flex-col gap-4">
                <button
                  type="button"
                  onClick={() => setViewMode('report')}
                  className="flex items-center gap-1.5 text-xs font-bold text-fg-2 hover:text-fg transition-colors cursor-pointer self-start"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>{t('Back to Report')}</span>
                </button>

                <div className="flex items-center gap-3 p-4 rounded-xl bg-fg/[0.03] border border-fg/10">
                  <ClassificationIcon classification={activeMistake.classification} size={32} />
                  <div>
                    <h3 className="text-sm font-bold text-fg">{t('Find the Best Move')}</h3>
                    <p className="text-xs text-fg-2 mt-0.5">
                      {t('In the game you played')}{' '}
                      <span className="font-mono font-bold text-loss">{activeMistake.playedSan}</span>.
                    </p>
                  </div>
                </div>

                {/* Live Feedback Box */}
                {retryStatus === 'asking' && (
                  <div className="p-4 rounded-xl bg-ink/10 border border-ink/20 text-xs text-ink">
                    {t('Play the move you think is best on the board.')}
                  </div>
                )}

                {retryStatus === 'played' && (
                  <div className="p-4 rounded-xl bg-ink/15 border border-ink/30 text-xs text-ink flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{t('That is the move you played in the game. Look for a better one.')}</span>
                  </div>
                )}

                {retryStatus === 'wrong' && (
                  <div className="p-4 rounded-xl bg-loss/15 border border-loss/30 text-xs text-loss flex items-center gap-2">
                    <X className="h-4 w-4 shrink-0" />
                    <span>{t('Not the best move. Try again, or show the solution.')}</span>
                  </div>
                )}

                {retryStatus === 'solved' && (
                  <div className="p-4 rounded-xl bg-win/20 border border-win/40 text-xs text-win flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-win" />
                    <div>
                      <span className="font-extrabold block text-sm">{t('Solved!')}</span>
                      <span>
                        <strong className="font-mono text-fg">{activeMistake.bestSan}</strong> {t('is the best move in this position.')}
                      </span>
                    </div>
                  </div>
                )}

                {retryStatus === 'revealed' && (
                  <div className="p-4 rounded-xl bg-win/15 border border-win/30 text-xs text-win">
                    {t('The best move was')} <strong className="font-mono text-fg">{activeMistake.bestSan}</strong> {t('(shown by the green arrow).')}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 pt-4">
                {retryStatus === 'solved' || retryStatus === 'revealed' ? (
                  <button
                    type="button"
                    onClick={handleNextMistake}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-win hover:bg-win py-3.5 text-sm font-extrabold text-on-ink transition-transform active:scale-[0.98] cursor-pointer"
                  >
                    <span>{retryIndex + 1 < retryMistakes.length ? t('Next mistake') : t('Finish')}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setRetryStatus('revealed')}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-fg/15 bg-fg/5 hover:bg-fg/10 py-3 text-xs font-bold text-fg hover:text-fg transition-colors cursor-pointer"
                    >
                      <Eye className="h-4 w-4" />
                      <span>{t('Show Solution')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMistake}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-transparent hover:bg-fg/5 py-2 text-xs font-semibold text-fg-2 hover:text-fg transition-colors cursor-pointer"
                    >
                      <span>{t('Skip this mistake')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW MODE 4: INSIGHTS VIEW (ChessAtlas sr / er in useEngineEnabled-CClyn6Sc) */}
        {/* ========================================================================= */}
        {viewMode === 'insights' && reviewResult && insightsData && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-5 max-w-4xl mx-auto w-full">
            {/* Header & Back to Report */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewMode('report')}
                className="flex items-center gap-1.5 text-xs font-bold text-fg-2 hover:text-fg transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>{t('Back to Report')}</span>
              </button>
              <span className="text-xs font-bold text-win">
                {t('Game Insights')}
              </span>
            </div>

            {/* 1. Opening Card (ChessAtlas Zn) */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-fg/10 bg-fg/[0.03] px-4 py-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink/15 text-ink border border-ink/30">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-extrabold text-fg">
                    {insightsData.openingName ?? t('Unknown opening')}
                  </p>
                  {insightsData.openingEco && (
                    <span className="rounded bg-fg/10 px-1.5 py-0.5 text-2xs font-mono font-bold text-fg">
                      {insightsData.openingEco}
                    </span>
                  )}
                </div>
                {insightsData.lastBookPly > 0 && (
                  <p className="text-xs text-fg-2 mt-0.5">
                    {t('Last book move: move {n}', { n: Math.ceil(insightsData.lastBookPly / 2) })}
                  </p>
                )}
              </div>
            </div>

            {/* 2. Accuracy by Phase (ChessAtlas Un + nr) */}
            <div className="rounded-2xl border border-fg/10 bg-fg/[0.02] p-4 sm:p-5 flex flex-col gap-4">
              <p className="text-2xs font-bold text-fg-2">
                {t('Accuracy by Phase')}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(
                  [
                    ['opening', tk('Opening')],
                    ['middlegame', tk('Middlegame')],
                    ['endgame', tk('Endgame')],
                  ] as const
                ).map(([phaseKey, phaseLabel]) => {
                  const phaseObj = insightsData.phases[phaseKey];
                  const userPhaseAcc = phaseObj
                    ? userColor === 'white'
                      ? phaseObj.whiteAccuracy
                      : phaseObj.blackAccuracy
                    : null;
                  const oppPhaseAcc = phaseObj
                    ? userColor === 'white'
                      ? phaseObj.blackAccuracy
                      : phaseObj.whiteAccuracy
                    : null;
                  const oppName = userColor === 'white' ? game.black : game.white;

                  return (
                    <div
                      key={phaseKey}
                      className="flex flex-col items-center gap-2.5 rounded-xl border border-fg/[0.06] bg-fg/[0.02] p-3.5"
                    >
                      <span className="text-xs font-bold text-fg">{t(phaseLabel)}</span>

                      {userPhaseAcc !== null ? (
                        <>
                          <AccuracyRing
                            accuracy={userPhaseAcc}
                            shown={`${userPhaseAcc.toFixed(0)}%`}
                            className="size-20"
                          />
                          {oppPhaseAcc !== null && (
                            <span className="text-2xs text-fg-2 truncate max-w-full">
                              {oppName}: <strong className="font-mono text-fg">{oppPhaseAcc.toFixed(0)}%</strong>
                            </span>
                          )}

                          {/* Phase Error Badges (clickable to jump to ply in Detail view) */}
                          <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
                            {phaseObj && phaseObj.userErrors.length === 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-win/15 border border-win/30 px-2 py-0.5 text-2xs font-bold text-win">
                                <CheckCircle2 className="h-3 w-3" /> {t('No errors')}
                              </span>
                            ) : (
                              phaseObj?.userErrors.slice(0, 6).map((err) => (
                                <button
                                  key={err.ply}
                                  type="button"
                                  onClick={() => {
                                    setCurrentPly(err.ply);
                                    setViewMode('detail');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md bg-fg/5 hover:bg-fg/15 border border-fg/10 px-1.5 py-0.5 text-2xs font-mono font-bold text-fg transition-colors cursor-pointer"
                                  title={t('Go to {move} (−{n}% win chance)', { move: `${err.moveNum}. ${err.san}`, n: err.winDrop })}
                                >
                                  <ClassificationIcon classification={err.classification} size={13} />
                                  <span>{err.san}</span>
                                </button>
                              ))
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="flex size-20 items-center justify-center">
                          <span className="text-xs text-fg-3">{t('Not reached')}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Key Moments: Costliest Move & Longest Think */}
            {(insightsData.costliestMove || insightsData.longestThink) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {insightsData.costliestMove && (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPly(insightsData.costliestMove!.ply);
                      setViewMode('detail');
                    }}
                    className="flex items-center gap-3.5 rounded-2xl border border-fg/10 bg-fg/[0.03] hover:bg-fg/[0.06] px-4 py-3.5 text-left transition-colors cursor-pointer"
                  >
                    <ClassificationIcon
                      classification={insightsData.costliestMove.classification}
                      size={32}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-2xs font-bold text-fg-2">
                        {t('Costliest Move')}
                      </p>
                      <p className="text-sm font-extrabold text-fg mt-0.5">
                        {insightsData.costliestMove.moveNum}
                        {userColor === 'white' ? '. ' : '... '}
                        {insightsData.costliestMove.san}{' '}
                        <span className="font-mono text-xs font-bold text-loss">
                          {t('(−{n}% win chance)', { n: insightsData.costliestMove.winDrop })}
                        </span>
                      </p>
                      {insightsData.costliestMove.bestSan && (
                        <p className="text-xs text-win mt-0.5 font-mono">
                          {t('Best was {move}', { move: insightsData.costliestMove.bestSan })}
                        </p>
                      )}
                    </div>
                  </button>
                )}

                {insightsData.longestThink && (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPly(insightsData.longestThink!.ply);
                      setViewMode('detail');
                    }}
                    className="flex items-center gap-3.5 rounded-2xl border border-fg/10 bg-fg/[0.03] hover:bg-fg/[0.06] px-4 py-3.5 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ink/15 text-ink border border-ink/30">
                      <Clock className="h-5 w-5" weight="bold" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-2xs font-bold text-fg-2">
                        {t('Longest Think')}
                      </p>
                      <p className="text-sm font-extrabold text-fg mt-0.5">
                        {insightsData.longestThink.timeSeconds}s{' '}
                        <span className="font-normal text-xs text-fg-2">
                          {t('on')} {insightsData.longestThink.moveNum}
                          {userColor === 'white' ? '. ' : '... '}
                          {insightsData.longestThink.san}
                        </span>
                      </p>
                    </div>
                  </button>
                )}
              </div>
            )}

            {/* 4. Player Comparison Table (Rating, ACPL, Avg Move Time) */}
            <div className="rounded-2xl border border-fg/10 bg-fg/[0.02] p-4 sm:p-5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 pb-3 mb-3 border-b border-fg/10">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="size-2.5 rounded-full bg-raised ring-2 ring-fg/20 shrink-0" />
                  <span className="text-xs font-bold text-fg truncate">{game.white}</span>
                </div>
                <span className="text-2xs font-bold text-fg-3">{t('vs')}</span>
                <div className="flex items-center justify-end gap-2 min-w-0">
                  <span className="text-xs font-bold text-fg truncate">{game.black}</span>
                  <span className="size-2.5 rounded-full bg-surface border border-fg/50 shrink-0" />
                </div>
              </div>

              <div className="flex flex-col divide-y divide-fg/[0.05]">
                {/* Rating recorded in the game */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5">
                  <span className="text-sm font-mono font-extrabold text-fg tabular-nums">
                    {insightsData.whiteRating ?? '—'}
                  </span>
                  <span className="text-xs font-semibold text-fg-2">{t('Rating')}</span>
                  <span className="text-right text-sm font-mono font-extrabold text-fg tabular-nums">
                    {insightsData.blackRating ?? '—'}
                  </span>
                </div>

                {/* ACPL */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5">
                  <span className="text-sm font-mono font-bold text-fg">
                    {insightsData.whiteAcpl ?? '—'}
                  </span>
                  <span className="text-xs font-semibold text-fg-2">{t('Avg Centipawn Loss (ACPL)')}</span>
                  <span className="text-right text-sm font-mono font-bold text-fg">
                    {insightsData.blackAcpl ?? '—'}
                  </span>
                </div>

                {/* Avg Move Time (if clock data available) */}
                {(insightsData.whiteAvgMoveTime !== null || insightsData.blackAvgMoveTime !== null) && (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5">
                    <span className="text-sm font-mono font-bold text-fg">
                      {insightsData.whiteAvgMoveTime !== null ? `${insightsData.whiteAvgMoveTime}s` : '—'}
                    </span>
                    <span className="text-xs font-semibold text-fg-2">{t('Avg Move Time')}</span>
                    <span className="text-right text-sm font-mono font-bold text-fg">
                      {insightsData.blackAvgMoveTime !== null ? `${insightsData.blackAvgMoveTime}s` : '—'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
