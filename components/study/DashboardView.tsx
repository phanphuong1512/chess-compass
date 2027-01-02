'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Crown,
  Flame,
  GraduationCap,
  Plus,
  Puzzle,
  Repeat,
  RotateCcw,
  ScanSearch,
  Swords,
  Target,
  Trophy,
  UserRound,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import type { Translator } from '@/lib/i18n';
import { useAuth } from '@/lib/auth/useAuth';
import { db } from '@/lib/db';
import type { StudyNavTab } from '@/lib/navigation/routes';
import { StackedBar, ColumnChart, LegendDot } from './charts';
import {
  Flame3DIcon,
  Trophy3DIcon,
  Search3DIcon,
  Book3DIcon,
  Target3DIcon,
  Swords3DIcon,
  Blunder3DIcon,
  LeaguePiece3DIcon,
} from '@/components/icons/Tactile3DIcons';
import { InfoTip } from './InfoTip';
import MiniBoard from './MiniBoard';
import RepertoireCard, { LEVEL_COLORS } from './RepertoireCard';
import { LeaguePiece } from './LeagueStrip';
import PlayerAvatar from './PlayerAvatar';
import { LEAGUES } from '@/lib/progress/leagues';
import type { LeaderboardData } from '@/lib/db/leaderboardRepository';
import { drillCards, drillTargets, dueForecast, lastReviewedAt, levelMix } from '@/lib/fsrs/dashboard';
import { SRS_STEP_DAYS, isCardDueForReview } from '@/lib/fsrs/scheduler';
import { applyOrder, moveBefore, moveBy, repertoireThumbnail } from '@/lib/chess/repertoireOrder';
import { countDueMistakes } from '@/lib/chess/mistakeDeck';
import { loadSavedOpponents } from '@/lib/chess/opponentScout';
import { readConnectedAccounts } from '@/lib/chess/connectedAccounts';
import { fetchLichessGames } from '@/lib/api/lichess';
import { fetchChessComGames } from '@/lib/api/chesscom';
import { buildDossier } from '@/lib/chess/dossier';
import { psychologyRadar } from '@/lib/chess/dossier/report';
import { type OpponentGameSummary } from '@/lib/chess/opponentScout';
import { accuracyStats, filterGames, ratingSeries, timeClassCounts } from '@/lib/chess/personalStats';
import type { TimeClass } from '@/lib/chess/scoutFilters';
import { reviewHeatmap, type HeatmapCell } from '@/lib/progress/heatmap';
import { streakState } from '@/lib/progress/streakWeek';
import { countedReviews, levelFor, XP_PER_LEVEL, xpFor } from '@/lib/progress/xp';
import { overallProgress, parseTacticsProgress, TACTICS_PROGRESS_KEY } from '@/lib/tactics/progress';
import { TACTIC_TOPICS } from '@/lib/tactics/catalog';
import type { FSRSCard, ImportedGame, Repertoire, RepertoireEdge } from '@/types/chess';

const GETTING_STARTED_KEY = 'cc_getting_started_hidden';
const ORDER_KEY = 'cc_repertoire_order';
const STARTING_POSITION = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const BOARD_CACHE_TTL_MS = 5 * 60_000;
const CARD_ELEVATED = 'rounded-2xl border border-line-strong bg-raised shadow-[0_3px_0_var(--line-strong),inset_0_1px_0_rgba(255,255,255,0.06)]';

const memBoardCache = new Map<string, { at: number; data: LeaderboardData }>();

function useWeeklyBoard(userId: string | null): LeaderboardData | null {
  const [board, setBoard] = useState<LeaderboardData | null>(null);
  useEffect(() => {
    if (!userId) {
      setBoard(null);
      return;
    }
    const now = Date.now();
    const mem = memBoardCache.get(userId);
    if (mem && now - mem.at < BOARD_CACHE_TTL_MS) {
      setBoard(mem.data);
      return;
    }
    try {
      const raw = sessionStorage.getItem(`cc_dash_board:${userId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { at?: number; data?: LeaderboardData };
        if (parsed.at && parsed.data && Array.isArray(parsed.data.entries) && now - parsed.at < BOARD_CACHE_TTL_MS) {
          memBoardCache.set(userId, { at: parsed.at, data: parsed.data });
          setBoard(parsed.data);
          return;
        }
      }
    } catch {}

    let alive = true;
    fetch('/api/leaderboard?period=week')
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { data?: LeaderboardData } | null) => {
        if (!alive || !body?.data || !Array.isArray(body.data.entries)) return;
        const entry = { at: Date.now(), data: body.data };
        memBoardCache.set(userId, entry);
        try {
          sessionStorage.setItem(`cc_dash_board:${userId}`, JSON.stringify(entry));
        } catch {}
        setBoard(body.data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId]);
  return board;
}

const HEAT_CLASS: Record<HeatmapCell['level'], string> = {
  0: 'bg-fg/[0.07]',
  1: 'bg-ink/25',
  2: 'bg-ink/50',
  3: 'bg-ink/75',
  4: 'bg-ink',
};

interface DashboardViewProps {
  repertoires: Repertoire[];
  allCards: FSRSCard[];
  allEdges: RepertoireEdge[];
  onSelectRepertoire: (id: string) => void;
  onOpenCreateModal: () => void;
  onOpenLibrary: () => void;
  onOpenPgnModal?: (repertoireId: string, tab: 'import' | 'export') => void;
  onDeleteRepertoire?: (repertoireId: string) => Promise<void> | void;
  onStartReview: (repertoireId?: string) => void;
  onDrillMistakes: () => void;
  onNavigate: (tab: StudyNavTab) => void;
}

export default function DashboardView({
  repertoires,
  allCards,
  allEdges,
  onSelectRepertoire,
  onOpenCreateModal,
  onOpenLibrary,
  onOpenPgnModal,
  onDeleteRepertoire,
  onStartReview,
  onDrillMistakes,
  onNavigate,
}: DashboardViewProps) {
  const { t, tp, tag, num } = useI18n();
  const { user, loginWithGoogle } = useAuth();
  const weeklyBoard = useWeeklyBoard(user?.id ?? null);
  const me = weeklyBoard?.me ?? null;

  const reviewLogs = useLiveQuery(() => db.reviewLogs.toArray(), []) ?? [];
  const allGames = useLiveQuery(() => db.games.toArray(), []) ?? [];
  const deviationsCount = useLiveQuery(() => db.deviations.count(), []) ?? 0;

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Getting-started dismissal, scouted opponents, solved mistakes & tactics progress live in localStorage.
  const [showGettingStarted, setShowGettingStarted] = useState(true);
  const [scouted, setScouted] = useState(false);
  const [mistakesSolved, setMistakesSolved] = useState(0);
  const dueMistakes = useLiveQuery(() => countDueMistakes(), []) ?? 0;
  const [tacticsSummary, setTacticsSummary] = useState(() => overallProgress(TACTIC_TOPICS, {}));
  const [connectedHandles, setConnectedHandles] = useState<Set<string>>(() => new Set());

  const [connectedAccounts, setConnectedAccounts] = useState<ReturnType<typeof readConnectedAccounts>>([]);
  const [syncingGames, setSyncingGames] = useState(false);
  const [ratingAccountIdx, setRatingAccountIdx] = useState<number>(0);
  const [ratingTc, setRatingTc] = useState<'blitz' | 'rapid'>('rapid');
  const [hoverRatingIdx, setHoverRatingIdx] = useState<number | null>(null);
  const [liveRatingMap, setLiveRatingMap] = useState<Record<string, number>>({});
  const [liveHistoryMap, setLiveHistoryMap] = useState<Record<string, Array<{ date: string; rating: number }>>>({});
  const [dailyPuzzleElo, setDailyPuzzleElo] = useState<number | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(GETTING_STARTED_KEY) === '1') setShowGettingStarted(false);
    } catch {}
    setScouted(loadSavedOpponents().length > 0);
    try {
      const raw = localStorage.getItem('cc_mistakes_solved');
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setMistakesSolved(parsed.length);
    } catch {
      setMistakesSolved(0);
    }
    try {
      const progress = parseTacticsProgress(localStorage.getItem(TACTICS_PROGRESS_KEY));
      setTacticsSummary(overallProgress(TACTIC_TOPICS, progress));
    } catch {}
    const accs = readConnectedAccounts();
    setConnectedAccounts(accs);
    setConnectedHandles(
      new Set(accs.map((a) => a.username.trim().toLowerCase()).filter(Boolean))
    );

    // Load daily puzzle Elo (cached per day in sessionStorage)
    const dayKey = new Date().toISOString().slice(0, 10);
    try {
      const cached = sessionStorage.getItem(`cc_dash_daily_puzzle:${dayKey}`);
      if (cached) {
        const rating = Number(cached);
        if (Number.isFinite(rating) && rating > 0) {
          setDailyPuzzleElo(rating);
          return;
        }
      }
    } catch {}
    fetch('/api/puzzles/daily')
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { data?: { rating?: number } } | null) => {
        const rating = body?.data?.rating;
        if (typeof rating === 'number' && rating > 0) {
          setDailyPuzzleElo(rating);
          try {
            sessionStorage.setItem(`cc_dash_daily_puzzle:${dayKey}`, String(rating));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  // Auto-sync recent games once per session per connected account when that account has < 2 games in db.games.
  useEffect(() => {
    if (connectedAccounts.length === 0) return;
    const missing = connectedAccounts.slice(0, 3).filter((acc) => {
      const guardKey = `cc_dash_synced:${acc.platform}:${acc.username.toLowerCase()}`;
      try {
        if (sessionStorage.getItem(guardKey) === '1') return false;
      } catch {}
      const handle = acc.username.trim().toLowerCase();
      const count = allGames.filter(
        (g) =>
          g.platform === acc.platform &&
          (g.white.trim().toLowerCase() === handle || g.black.trim().toLowerCase() === handle)
      ).length;
      return count < 2;
    });
    if (missing.length === 0) return;

    for (const acc of missing) {
      try {
        sessionStorage.setItem(`cc_dash_synced:${acc.platform}:${acc.username.toLowerCase()}`, '1');
      } catch {}
    }

    let alive = true;
    setSyncingGames(true);
    (async () => {
      try {
        const fetched: ImportedGame[] = [];
        for (const acc of missing) {
          try {
            if (acc.platform === 'lichess') {
              fetched.push(...(await fetchLichessGames(acc.username, 60)));
            } else {
              fetched.push(...(await fetchChessComGames(acc.username, 4)));
            }
          } catch {}
        }
        if (alive && fetched.length > 0) {
          fetched.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          await db.games.bulkPut(fetched.slice(0, 100));
        }
      } finally {
        if (alive) setSyncingGames(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [connectedAccounts, allGames]);

  // Repertoire telemetry (strictly scoped to user's own drill positions)
  const targets = useMemo(() => drillTargets(repertoires, allEdges), [repertoires, allEdges]);
  const cards = useMemo(() => drillCards(allCards, targets), [allCards, targets]);

  const { totalDueCount, totalMistakesCount, topDueRepertoire, dueByRep } = useMemo(() => {
    const due = cards.filter((c) => isCardDueForReview(c, now));
    const mistakes = cards.filter((c) => c.lapses > 0);
    const repDueMap = new Map<string, number>();
    for (const card of due) {
      const repId =
        card.repertoireId ||
        allEdges.find((e) => e.toNodeId === card.nodeId)?.repertoireId;
      if (repId) repDueMap.set(repId, (repDueMap.get(repId) ?? 0) + 1);
    }
    let topRep: Repertoire | null = null;
    let maxDue = -1;
    for (const rep of repertoires) {
      const count = repDueMap.get(rep.id) ?? 0;
      if (count > maxDue) {
        maxDue = count;
        topRep = rep;
      }
    }
    return {
      totalDueCount: due.length,
      totalMistakesCount: mistakes.length,
      topDueRepertoire: topRep ?? repertoires[0] ?? null,
      dueByRep: repDueMap,
    };
  }, [cards, allEdges, repertoires, now]);

  const forecast = useMemo(() => dueForecast(cards), [cards]);
  const lastReview = useMemo(() => lastReviewedAt(cards), [cards]);
  const learnedTotal = useMemo(() => cards.filter((c) => c.reps > 0).length, [cards]);
  const totalLinesAll = useMemo(() => {
    let total = 0;
    for (const rep of repertoires) total += targets.get(rep.id)?.size ?? 0;
    return total;
  }, [repertoires, targets]);
  const repertoireMix = useMemo(() => levelMix(cards, totalLinesAll), [cards, totalLinesAll]);
  const studiedTotal = repertoireMix.total - repertoireMix.unseen;
  const repertoirePct = repertoireMix.total > 0 ? Math.round((studiedTotal / repertoireMix.total) * 100) : 0;

  // Streak, XP & Heatmap (all from real reviewLogs + server progress)
  const reviewedAt = useMemo(
    () => reviewLogs.map((l) => l.reviewedAt).filter((x) => Number.isFinite(x)),
    [reviewLogs]
  );
  const localStreak = useMemo(() => streakState(reviewedAt, now), [reviewedAt, now]);
  const currentStreak = Math.max(localStreak.streak, me?.streak ?? 0);
  const bestStreak = Math.max(localStreak.best, currentStreak);

  const localXp = useMemo(
    () =>
      xpFor(
        countedReviews(
          reviewLogs
            .filter((l) => Number.isFinite(l.reviewedAt))
            .map((l) => ({ cardId: l.cardId, reviewedAt: l.reviewedAt }))
        )
      ),
    [reviewLogs]
  );
  const totalXp = me ? Math.max(me.totalXp, localXp) : localXp;
  const currentLevel = me ? Math.max(me.level, levelFor(totalXp)) : levelFor(totalXp);
  const xpInLevel = totalXp % XP_PER_LEVEL;

  // Compact 14-week heatmap for the Dashboard card (zero horizontal or vertical scroll)
  const heat = useMemo(() => reviewHeatmap(reviewedAt, now, 14), [reviewedAt, now]);
  const heatScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = heatScrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [heat]);

  const dayFmt = useMemo(() => new Intl.DateTimeFormat(tag, { weekday: 'short' }), [tag]);
  const dayTooltipFmt = useMemo(
    () => new Intl.DateTimeFormat(tag, { weekday: 'short', day: 'numeric', month: 'short' }),
    [tag]
  );
  const narrowWeekdayFmt = useMemo(
    () => new Intl.DateTimeFormat(tag, { weekday: 'narrow', timeZone: 'UTC' }),
    [tag]
  );
  const monthFmt = useMemo(() => new Intl.DateTimeFormat(tag, { month: 'short' }), [tag]);
  const weekdayFmt = useMemo(() => new Intl.DateTimeFormat(tag, { weekday: 'short' }), [tag]);
  const shortMonth = (ms: number) => (tag.startsWith('vi') ? `T${new Date(ms).getMonth() + 1}` : monthFmt.format(ms));
  const weekdayLabels = useMemo(
    () => [0, 1, 2, 3, 4, 5, 6].map((i) => weekdayFmt.format(new Date(2024, 0, 1 + i))),
    [weekdayFmt]
  );
  const monthLabels = heat.weeks.map((w, i) => {
    const m = new Date(w[0].date).getMonth();
    return i === 0 || m !== new Date(heat.weeks[i - 1][0].date).getMonth() ? shortMonth(w[0].date) : '';
  });

  const nextDue = forecast.slice(1).find((d) => d.count > 0);
  const firstLearnAt = useMemo(
    () => cards.filter((c) => c.reps > 0).map((c) => c.dueDate).sort((a, b) => a - b)[0],
    [cards]
  );

  // Repertoire thumbnails & top 4 repertoires (prioritize those with due cards)
  const thumbnails = useMemo(() => {
    const byRep = new Map<string, RepertoireEdge[]>();
    for (const e of allEdges) {
      const list = byRep.get(e.repertoireId);
      if (list) list.push(e);
      else byRep.set(e.repertoireId, [e]);
    }
    return new Map(repertoires.map((r) => [r.id, repertoireThumbnail(byRep.get(r.id) ?? [])]));
  }, [repertoires, allEdges]);

  // Drag-and-drop repertoire order (shared with RepertoireDashboard)
  const orderKey = `${ORDER_KEY}:${user?.id ?? 'guest'}`;
  const [order, setOrder] = useState<string[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  useEffect(() => {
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
    } catch {}
  };

  const featuredRepertoires = useMemo(() => {
    const ordered = applyOrder(repertoires, order);
    return ordered.slice(0, 4).map((rep) => {
      const repEdges = allEdges.filter((e) => e.repertoireId === rep.id);
      const repTargetIds = targets.get(rep.id) ?? new Set<string>();
      const repCards = cards.filter(
        (c) => repTargetIds.has(c.nodeId) && (!c.repertoireId || c.repertoireId === rep.id)
      );
      const totalLines = repTargetIds.size;
      const learnedCount = repCards.filter((c) => c.reps > 0).length;
      const dueCount = repCards.filter((c) => isCardDueForReview(c, now)).length;
      const mistakesCount = repCards.filter((c) => c.lapses > 0).length;
      const progressPercent = totalLines > 0 ? Math.min(100, Math.round((learnedCount / totalLines) * 100)) : 0;
      const rootEdges = repEdges.filter((e) => e.fromNodeId.includes('rnbqkbnr/pppppppp'));
      const chaptersCount = Math.max(rootEdges.length, repEdges.length > 0 ? 1 : 0);
      const mix = levelMix(repCards, totalLines);
      return {
        rep,
        stats: {
          totalLines,
          learnedCount,
          dueCount,
          mistakesCount,
          progressPercent,
          chaptersCount,
          levels: mix.levels,
        },
      };
    });
  }, [repertoires, order, allEdges, targets, cards, now]);

  // Recent games sorted newest first
  const recentGames = useMemo(() => {
    return [...allGames]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 4);
  }, [allGames]);

  // Getting-started checklist (6 real steps)
  const steps: Array<{
    done: boolean;
    label: string;
    cta: string;
    Icon: typeof BookOpen;
    tint: string;
    action: () => void;
    note?: string;
  }> = [
    {
      done: learnedTotal > 0,
      label: t('First lines'),
      cta: repertoires.length ? t('Learn') : t('Browse Library'),
      Icon: GraduationCap,
      tint: 'text-ink bg-ink/12',
      action: () => (topDueRepertoire ? onSelectRepertoire(topDueRepertoire.id) : onOpenLibrary()),
    },
    {
      done: Boolean(user),
      label: t('Your account'),
      cta: t('Sign in'),
      Icon: UserRound,
      tint: 'text-win bg-win/12',
      action: () => loginWithGoogle('/dashboard'),
    },
    {
      done: allGames.length > 0,
      label: t('Your games'),
      cta: t('See my games'),
      Icon: Swords,
      tint: 'text-warn bg-warn/12',
      action: () => onNavigate('games'),
    },
    {
      done: deviationsCount > 0 || mistakesSolved > 0,
      label: t('Your mistakes'),
      cta: t('Find my mistakes'),
      Icon: Target,
      tint: 'text-loss bg-loss/12',
      action: () => onNavigate('blunder-review'),
    },
    {
      done: scouted,
      label: t('Scouting'),
      cta: t('Scout a player'),
      Icon: ScanSearch,
      tint: 'text-ink bg-ink/12',
      action: () => onNavigate('scout'),
    },
    {
      done: cards.some((c) => c.reps > 1),
      label: t('First review'),
      cta: t('Review'),
      Icon: Repeat,
      tint: 'text-win bg-win/12',
      action: () => onStartReview(topDueRepertoire?.id),
      note: learnedTotal > 0 && firstLearnAt ? relativeDue(firstLearnAt, t) : undefined,
    },
  ];
  const stepsDone = steps.filter((s) => s.done).length;
  // Personal statistics & rating sparkline from synced games
  const playerStats = useMemo(() => {
    const accounts = connectedAccounts.map((a) => ({ platform: a.platform, username: a.username }));
    const filtered = filterGames(
      allGames,
      accounts,
      { account: 'all', platform: 'all', color: 'both', period: 'all', timeClass: 'all' },
      now
    );
    const acc = accuracyStats(filtered);
    let scoreSum = 0;
    for (const g of filtered) scoreSum += g.score;
    const winRate = filtered.length > 0 ? Math.round((scoreSum / filtered.length) * 100) : null;

    const chosenAcc = connectedAccounts[ratingAccountIdx] ?? connectedAccounts[0] ?? null;
    const chosenKey = chosenAcc ? `${chosenAcc.platform}:${chosenAcc.username.toLowerCase()}` : null;
    const chosenGames = chosenKey
      ? filterGames(
          allGames,
          accounts,
          { account: chosenKey, platform: 'all', color: 'both', period: 'all', timeClass: 'all' },
          now
        )
      : filtered;

    const primaryAccount = chosenAcc;
    const bestTc: TimeClass = ratingTc;
    const sixMonthsAgo = now - 180 * 86_400_000;
    const syncedPoints = ratingSeries(chosenGames, bestTc).filter(
      (p) => new Date(p.date).getTime() >= sixMonthsAgo
    );
    const liveKey = chosenKey ? `${chosenKey}:${bestTc}` : '';
    const liveHist = (liveKey ? liveHistoryMap[liveKey] ?? [] : []).filter(
      (p) => new Date(p.date).getTime() >= sixMonthsAgo
    );
    const rawPoints = syncedPoints.length >= 2 ? syncedPoints : liveHist.length >= 2 ? liveHist : syncedPoints;
    const currentRating =
      rawPoints.length > 0
        ? rawPoints[rawPoints.length - 1].rating
        : liveKey && liveRatingMap[liveKey]
        ? liveRatingMap[liveKey]
        : null;
    const points =
      rawPoints.length >= 2
        ? rawPoints
        : currentRating !== null
        ? [
            { date: '—', rating: currentRating },
            { date: t('Today'), rating: currentRating },
          ]
        : [];
    const ratingDelta = rawPoints.length >= 2 ? rawPoints[rawPoints.length - 1].rating - rawPoints[0].rating : 0;

    let sparkPath = '';
    let areaPath = '';
    let sparkCoords: Array<{ x: number; y: number; date: string; rating: number }> = [];
    if (points.length >= 2) {
      const vals = points.map((p) => p.rating);
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const span = Math.max(10, max - min);
      sparkCoords = points.map((p, i) => ({
        x: (i / (points.length - 1)) * 280,
        y: 68 - ((p.rating - min) / span) * 54,
        date: p.date,
        rating: p.rating,
      }));
      const pts = sparkCoords;
      sparkPath = pts.reduce((acc, p, i) => {
        if (i === 0) return `M ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        const prev = pts[i - 1];
        const cx = ((prev.x + p.x) / 2).toFixed(1);
        return `${acc} C ${cx},${prev.y.toFixed(1)} ${cx},${p.y.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }, '');
      areaPath = `${sparkPath} L 280,76 L 0,76 Z`;
    }

    return {
      avgAccuracy: acc.avgAccuracy,
      winRate,
      gamesCount: filtered.length,
      primaryAccount,
      bestTc,
      points,
      currentRating,
      ratingDelta,
      sparkPath,
      areaPath,
      sparkCoords,
    };
  }, [allGames, connectedAccounts, ratingAccountIdx, ratingTc, liveRatingMap, liveHistoryMap, now, t]);

  // Pre-fetch live Blitz & Rapid ratings + Lichess rating history with 10-min sessionStorage cache.
  useEffect(() => {
    if (connectedAccounts.length === 0) return;
    const cacheKey = `cc_dash_live_ratings_v2:${connectedAccounts.map((a) => `${a.platform}:${a.username}`).join(',')}`;
    try {
      const raw = sessionStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          at?: number;
          data?: Record<string, number>;
          history?: Record<string, Array<{ date: string; rating: number }>>;
        };
        if (parsed.at && parsed.data && Date.now() - parsed.at < 10 * 60_000) {
          setLiveRatingMap(parsed.data);
          if (parsed.history) setLiveHistoryMap(parsed.history);
          return;
        }
      }
    } catch {}
    let alive = true;
    (async () => {
      const next: Record<string, number> = {};
      const nextHist: Record<string, Array<{ date: string; rating: number }>> = {};
      for (const acc of connectedAccounts.slice(0, 4)) {
        const prefix = `${acc.platform}:${acc.username.toLowerCase()}`;
        try {
          if (acc.platform === 'lichess') {
            const [r, hr] = await Promise.all([
              fetch(`https://lichess.org/api/user/${encodeURIComponent(acc.username)}`),
              fetch(`https://lichess.org/api/user/${encodeURIComponent(acc.username)}/rating-history`),
            ]);
            if (r.ok) {
              const data = (await r.json()) as { perfs?: Record<string, { rating?: number }> };
              if (data.perfs?.blitz?.rating) next[`${prefix}:blitz`] = data.perfs.blitz.rating;
              if (data.perfs?.rapid?.rating) next[`${prefix}:rapid`] = data.perfs.rapid.rating;
            }
            if (hr.ok) {
              const histData = (await hr.json()) as Array<{ name?: string; points?: Array<[number, number, number, number]> }>;
              for (const entry of histData) {
                const key = entry.name === 'Blitz' ? `${prefix}:blitz` : entry.name === 'Rapid' ? `${prefix}:rapid` : null;
                if (key && Array.isArray(entry.points) && entry.points.length > 0) {
                  const cutoff = Date.now() - 180 * 86_400_000;
                  const recent = entry.points
                    .map(([y, m, d, rating]) => ({
                      ts: Date.UTC(y, m, d),
                      date: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
                      rating,
                    }))
                    .filter((p) => p.ts >= cutoff);
                  const chosen = recent.length >= 2 ? recent : entry.points.slice(-30).map(([y, m, d, rating]) => ({
                    ts: Date.UTC(y, m, d),
                    date: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
                    rating,
                  }));
                  nextHist[key] = chosen.map(({ date, rating }) => ({ date, rating }));
                }
              }
            }
          } else {
            const uname = encodeURIComponent(acc.username.toLowerCase());
            const [r, ar] = await Promise.all([
              fetch(`https://api.chess.com/pub/player/${uname}/stats`),
              fetch(`https://api.chess.com/pub/player/${uname}/games/archives`),
            ]);
            if (r.ok) {
              const data = (await r.json()) as Record<string, { last?: { rating?: number } }>;
              if (data.chess_blitz?.last?.rating) next[`${prefix}:blitz`] = data.chess_blitz.last.rating;
              if (data.chess_rapid?.last?.rating) next[`${prefix}:rapid`] = data.chess_rapid.last.rating;
            }
            if (ar.ok) {
              const { archives } = (await ar.json()) as { archives?: string[] };
              const recentUrls = (archives ?? []).slice(-3);
              const blitzPts: Array<{ date: string; rating: number }> = [];
              const rapidPts: Array<{ date: string; rating: number }> = [];
              const monthResps = await Promise.all(recentUrls.map((u) => fetch(u).then((res) => (res.ok ? res.json() : null)).catch(() => null)));
              for (const mData of monthResps) {
                const games = (mData as { games?: Array<{ time_class?: string; end_time?: number; white?: { username?: string; rating?: number }; black?: { username?: string; rating?: number } }> } | null)?.games ?? [];
                for (const g of games) {
                  if (!g.end_time) continue;
                  const tc = g.time_class;
                  if (tc !== 'blitz' && tc !== 'rapid') continue;
                  const isW = g.white?.username?.toLowerCase() === acc.username.toLowerCase();
                  const rating = isW ? g.white?.rating : g.black?.rating;
                  if (!rating) continue;
                  const date = new Date(g.end_time * 1000).toISOString().slice(0, 10);
                  (tc === 'blitz' ? blitzPts : rapidPts).push({ date, rating });
                }
              }
              if (blitzPts.length >= 2) nextHist[`${prefix}:blitz`] = blitzPts.slice(-40);
              if (rapidPts.length >= 2) nextHist[`${prefix}:rapid`] = rapidPts.slice(-40);
            }
          }
        } catch {}
      }
      if (alive && (Object.keys(next).length > 0 || Object.keys(nextHist).length > 0)) {
        setLiveRatingMap((prev) => ({ ...prev, ...next }));
        setLiveHistoryMap((prev) => ({ ...prev, ...nextHist }));
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), data: next, history: nextHist }));
        } catch {}
      }
    })();
    return () => {
      alive = false;
    };
  }, [connectedAccounts]);

  const todayBucket = Math.floor(now / 86_400_000);

  // Scout 6-axis Hexagon Radar: analyzes combined games across ALL connected accounts (last 6 months, max 100 games)
  const scoutHexagon = useMemo(() => {
    if (connectedAccounts.length === 0 || allGames.length === 0) return null;
    const handleMap = new Map(
      connectedAccounts.map((a) => [`${a.platform}:${a.username.trim().toLowerCase()}`, a])
    );
    const threeMonthsAgo = todayBucket * 86_400_000 - 90 * 86_400_000;
    const recentGames = [...allGames]
      .filter((g) => (new Date(g.date).getTime() || 0) >= threeMonthsAgo)
      .sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0))
      .slice(0, 100);
    const summaries: OpponentGameSummary[] = [];
    for (const g of recentGames) {
      const wKey = `${g.platform}:${g.white.trim().toLowerCase()}`;
      const bKey = `${g.platform}:${g.black.trim().toLowerCase()}`;
      const isWhite = handleMap.has(wKey);
      const isBlack = handleMap.has(bKey);
      if (!isWhite && !isBlack) continue;
      const color: 'white' | 'black' = isWhite ? 'white' : 'black';
      const result: 'win' | 'loss' | 'draw' =
        g.result === '1/2-1/2'
          ? 'draw'
          : (color === 'white' && g.result === '1-0') || (color === 'black' && g.result === '0-1')
          ? 'win'
          : 'loss';
      summaries.push({
        id: g.id,
        platform: g.platform,
        side: isWhite ? 'w' : 'b',
        result,
        rating: (isWhite ? g.whiteRating : g.blackRating) ?? null,
        rated: g.rated ?? null,
        otherPlayer: isWhite ? g.black : g.white,
        playedAt: g.date,
        timeControl: g.timeControl ?? '',
        opening: g.opening ?? null,
        url: g.url ?? null,
        moves: [],
        termination: g.termination as OpponentGameSummary['termination'],
        otherRating: (isWhite ? g.blackRating : g.whiteRating) ?? null,
      });
    }
    if (summaries.length === 0) return null;
    const primary = connectedAccounts[0];
    const dossier = buildDossier(summaries, {
      username: primary.username,
      platform: primary.platform,
      latestRating: playerStats.currentRating,
    });
    return psychologyRadar(dossier);
  }, [allGames, connectedAccounts, playerStats.currentRating, todayBucket]);

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <h1 className="sr-only">{t('Dashboard')}</h1>
      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left main column */}
        <div className="min-w-0 space-y-6">
          {/* 1. Reviews due & 7-day forecast hero (ChessAtlas / ChessCompass style) */}
          <section
            aria-labelledby="dash-due-heading"
            className={`${CARD_ELEVATED} p-5 sm:p-6`}
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 id="dash-due-heading" className="text-sm font-semibold text-fg">
                  {t('Due for review')}
                </h2>
                <p className="mt-1.5 font-narrow text-5xl font-bold leading-none text-fg tabular-nums">
                  {totalDueCount}
                </p>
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
                  <p className="mt-1 text-xs text-fg-3">
                    {t('Last review {when}', { when: relativeDay(lastReview, t) })}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-2">
                  {totalDueCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => onStartReview(topDueRepertoire?.id)}
                      className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      {t('Start review')}
                    </button>
                  ) : repertoires.length > 0 && topDueRepertoire ? (
                    <button
                      type="button"
                      onClick={() => onSelectRepertoire(topDueRepertoire.id)}
                      className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
                    >
                      <GraduationCap className="h-4 w-4" aria-hidden="true" />
                      {t('Learn new lines')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenLibrary}
                      className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
                    >
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      {t('Browse Library')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('repertoire')}
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold"
                  >
                    {t('My Repertoire')}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="w-full sm:max-w-[290px]">
                <p className="mb-2 text-xs font-medium text-fg-3">{t('Next 7 days')}</p>
                <ColumnChart
                  label={t('Reviews due over the next 7 days')}
                  height={104}
                  emptyText={t('No reviews scheduled this week')}
                  data={forecast.map((d, i) => ({
                    key: String(d.day),
                    label: dayFmt.format(d.day),
                    value: d.count,
                    highlight: i === 0,
                  }))}
                />
              </div>
            </div>
          </section>

          {/* 2. Overview section (ChessFlare inspired: Activity + Current rating + Chess Compass insights) */}
          <section aria-labelledby="dash-overview-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="dash-overview-heading" className="font-narrow text-xl font-bold text-fg">
                {t('Your progress')}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('statistics')}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-fg-2 transition-colors hover:text-fg"
              >
                {t('View statistics')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[auto_minmax(0,1fr)]">
              {/* Activity calendar */}
              <section className={`${CARD_ELEVATED} p-5`}>
                <div className="flex items-center justify-between gap-4">
                  <h3 className="whitespace-nowrap text-sm font-semibold text-fg">{t('Activity calendar')}</h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('profile')}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-fg-2 transition-colors hover:text-fg"
                  >
                    {t('View profile')}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>

                <div ref={heatScrollRef} className="mt-3.5 overflow-visible">
                  <div className="flex w-max gap-2.5">
                    <div
                      className="grid shrink-0 grid-rows-[1rem_repeat(7,10px)] gap-[3px] pr-1 text-[10px] leading-[10px] text-fg-3"
                      aria-hidden="true"
                    >
                      <span />
                      {weekdayLabels.map((d, i) => (
                        <span key={i} className="whitespace-nowrap">
                          {d}
                        </span>
                      ))}
                    </div>
                    <div
                      className="grid gap-[3px]"
                      style={{ gridTemplateColumns: `repeat(${heat.weeks.length}, 10px)` }}
                    >
                      {monthLabels.map((label, i) => (
                        <span
                          key={`m${i}`}
                          className="h-4 overflow-visible whitespace-nowrap text-[10px] leading-4 text-fg-3"
                        >
                          {label}
                        </span>
                      ))}
                      {heat.weeks.map((week, w) => (
                        <div
                          key={w}
                          className="grid grid-rows-7 gap-[3px]"
                          style={{ gridColumn: w + 1, gridRow: 2 }}
                        >
                          {week.map((cell) =>
                            cell.future ? (
                              <span key={cell.date} className="h-[10px] w-[10px]" />
                            ) : (
                              <span
                                key={cell.date}
                                title={t('{n} reviews · {date}', {
                                  n: num(cell.count),
                                  date: dayTooltipFmt.format(cell.date),
                                })}
                                className={`h-[10px] w-[10px] rounded-[2px] ${HEAT_CLASS[cell.level]}`}
                              />
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-fg-2 tabular-nums">
                  <span>
                    {t('{n} reviews', { n: num(heat.total) })} · {t('{n} active days', { n: num(heat.activeDays) })}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-fg-3" aria-hidden="true">
                    {([0, 1, 2, 3, 4] as const).map((lvl) => (
                      <span key={lvl} className={`h-2 w-2 rounded-[2px] ${HEAT_CLASS[lvl]}`} />
                    ))}
                  </span>
                </div>
              </section>

              {/* Current rating card */}
              <section className={`flex flex-col justify-between ${CARD_ELEVATED} p-5`}>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-fg">{t('Current rating')}</h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Blitz / Rapid selector */}
                      <div className="flex items-center whitespace-nowrap rounded-lg border border-line bg-surface p-0.5 text-2xs">
                        {(['blitz', 'rapid'] as const).map((tc) => (
                          <button
                            key={tc}
                            type="button"
                            onClick={() => {
                              setRatingTc(tc);
                              setHoverRatingIdx(null);
                            }}
                            aria-pressed={ratingTc === tc} className={`cursor-pointer rounded-md px-2 py-0.5 font-semibold transition-colors ${
                              ratingTc === tc ? 'bg-raised text-fg' : 'text-fg-2 hover:text-fg'
                            }`}
                          >
                            {t(tc === 'blitz' ? 'Blitz' : 'Rapid')}
                          </button>
                        ))}
                      </div>
                      {/* Platform / Account selector */}
                      {connectedAccounts.length > 1 && (
                        <div className="flex items-center whitespace-nowrap rounded-lg border border-line bg-surface p-0.5 text-2xs">
                          {connectedAccounts.map((acc, idx) => {
                            const active =
                              playerStats.primaryAccount?.username === acc.username &&
                              playerStats.primaryAccount?.platform === acc.platform;
                            return (
                              <button
                                key={`${acc.platform}:${acc.username}`}
                                type="button"
                                onClick={() => {
                                  setRatingAccountIdx(idx);
                                  setHoverRatingIdx(null);
                                }}
                                aria-pressed={active} className={`cursor-pointer rounded-md px-2 py-0.5 font-semibold transition-colors ${
                                  active ? 'bg-raised text-fg' : 'text-fg-2 hover:text-fg'
                                }`}
                              >
                                {acc.platform === 'lichess' ? 'Lichess' : 'Chess.com'}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {playerStats.currentRating !== null ? (
                    <>
                      <div className="mt-1.5 flex items-center gap-2.5">
                        <span className="font-narrow text-3xl font-bold leading-none tabular-nums text-fg">
                          {num(playerStats.currentRating)}
                        </span>
                        {playerStats.points.length >= 2 && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${
                              playerStats.ratingDelta >= 0
                                ? 'bg-win/15 text-win'
                                : 'bg-loss/15 text-loss'
                            }`}
                          >
                            {playerStats.ratingDelta >= 0 ? `+${playerStats.ratingDelta}` : playerStats.ratingDelta}
                          </span>
                        )}
                      </div>
                      {playerStats.sparkPath && (
                        <div
                          className="relative mt-3"
                          onMouseLeave={() => setHoverRatingIdx(null)}
                        >
                          <svg
                            viewBox="0 0 280 78"
                            preserveAspectRatio="none"
                            className="h-20 w-full overflow-visible"
                            onMouseMove={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                              const idx = Math.round(frac * (playerStats.sparkCoords.length - 1));
                              setHoverRatingIdx(idx);
                            }}
                          >
                            <defs>
                              <linearGradient id="dashRatingGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="var(--warn)" stopOpacity="0.28" />
                                <stop offset="100%" stopColor="var(--warn)" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                            {playerStats.areaPath && (
                              <path d={playerStats.areaPath} fill="url(#dashRatingGrad)" />
                            )}
                            <path
                              d={playerStats.sparkPath}
                              fill="none"
                              stroke="var(--warn)"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {(() => {
                              const pt =
                                hoverRatingIdx !== null
                                  ? playerStats.sparkCoords[hoverRatingIdx]
                                  : playerStats.sparkCoords[playerStats.sparkCoords.length - 1];
                              if (!pt) return null;
                              return (
                                <>
                                  {hoverRatingIdx !== null && (
                                    <line
                                      x1={pt.x}
                                      y1={0}
                                      x2={pt.x}
                                      y2={76}
                                      stroke="var(--line-strong)"
                                      strokeWidth="1.25"
                                    />
                                  )}
                                  <circle cx={pt.x} cy={pt.y} r="3.5" fill="var(--warn)" stroke="var(--raised)" strokeWidth="1.5" />
                                </>
                              );
                            })()}
                          </svg>
                          {hoverRatingIdx !== null && playerStats.sparkCoords[hoverRatingIdx] && (
                            <div className="pointer-events-none absolute top-0 left-2 rounded-lg border border-line-strong bg-surface/95 px-2.5 py-1.5 text-[11px] shadow-md">
                              <p className="font-semibold text-fg">{playerStats.sparkCoords[hoverRatingIdx].date}</p>
                              <p className="font-mono font-bold text-warn tabular-nums">
                                {num(playerStats.sparkCoords[hoverRatingIdx].rating)}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : syncingGames ? (
                    <div className="mt-4 space-y-2.5">
                      <div className="h-8 w-24 animate-pulse rounded-lg bg-fg/[0.08]" />
                      <div className="h-16 animate-pulse rounded-lg bg-fg/[0.06]" />
                    </div>
                  ) : playerStats.primaryAccount ? (
                    <div className="mt-4 space-y-2">
                      <p className="font-narrow text-3xl font-bold leading-none text-fg-3">–</p>
                      <p className="text-xs text-fg-2">
                        {t('Connected as {name}. Open Games to sync your rating history.', {
                          name: playerStats.primaryAccount.username,
                        })}
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('games')}
                        className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('See my games')}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2">
                      <p className="font-narrow text-3xl font-bold leading-none text-fg-3">–</p>
                      <p className="text-xs text-fg-2">
                        {t('Sync your Lichess or Chess.com games to track your rating trend.')}
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('games')}
                        className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('Import games')}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </section>

          {/* 3. My Repertoires preview (ChessFlare Courses section inspired) */}
          <section aria-labelledby="dash-reps-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="dash-reps-heading" className="font-narrow text-xl font-bold text-fg">
                {t('My Repertoire')}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('repertoire')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-fg-2 transition-colors hover:text-fg"
              >
                {t('View all')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {!user ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-fg">{t('Sign in to sync your repertoires')}</p>
                  <p className="mt-0.5 text-xs text-fg-2">
                    {t('Build opening lines, track spaced repetition, and review across devices.')}
                  </p>
                </div>
                <button
                  type="button"
                  data-cta="signin-dashboard"
                  onClick={() => loginWithGoogle('/dashboard')}
                  className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold"
                >
                  {t('Sign in')}
                </button>
              </div>
            ) : featuredRepertoires.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-line-strong bg-surface p-5">
                <div>
                  <p className="text-sm font-semibold text-fg">{t('Your repertoire library is empty')}</p>
                  <p className="mt-0.5 text-xs text-fg-2">
                    {t('Start from a curated opening course or create a repertoire from scratch.')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onOpenLibrary}
                    className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('Browse Library')}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCreateModal}
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('New repertoire')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(() => {
                  const ids = featuredRepertoires.map((item) => item.rep.id);
                  const reorder = (nextIds: string[]) => {
                    const others = order.filter((id) => !nextIds.includes(id));
                    saveOrder([...nextIds, ...others]);
                  };
                  return featuredRepertoires.map(({ rep, stats }) => (
                    <RepertoireCard
                      key={rep.id}
                      rep={rep}
                      stats={stats}
                      thumbnail={thumbnails.get(rep.id) ?? { fen: STARTING_POSITION }}
                      dragging={dragId === rep.id}
                      dropTarget={overId === rep.id && dragId !== null && dragId !== rep.id}
                      onOpen={() => onSelectRepertoire(rep.id)}
                      onOpenPgnModal={onOpenPgnModal}
                      onDelete={onDeleteRepertoire}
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
                  ));
                })()}
              </div>
            )}
          </section>

          {/* 4. Recent games (ChessFlare Game history inspired) */}
          <section aria-labelledby="dash-games-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="dash-games-heading" className="font-narrow text-xl font-bold text-fg">
                {t('Recent games')}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-fg-2 transition-colors hover:text-fg"
              >
                {t('See all')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {recentGames.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4">
                <p className="text-sm text-fg-2">
                  {t('Sync your Lichess or Chess.com games to spot opening deviations.')}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('games')}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                >
                  <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Import games')}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {recentGames.map((game) => (
                  <RecentGameRow
                    key={game.id}
                    game={game}
                    connectedHandles={connectedHandles}
                    onOpenGames={() => onNavigate('games')}
                    t={t}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right "Today" column (ChessFlare Today + ChessAtlas Streak/Drill inspired) */}
        <aside className="space-y-4">
          {/* 1. Streak & Level card */}
          <section aria-labelledby="dash-streak-heading" className={`${CARD_ELEVATED} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Flame3DIcon className="h-20 w-20 shrink-0" />
                <div>
                  <p id="dash-streak-heading" className="text-sm font-semibold text-fg-2">
                    {t('Streak')}
                  </p>
                  <p className="font-narrow text-3xl font-bold leading-none tabular-nums text-fg">
                    {tp(currentStreak, '{n} day', '{n} days')}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-sunken px-2.5 py-1 text-[11px] font-semibold tabular-nums text-fg-2">
                {t('Best: {n}d', { n: bestStreak })}
              </span>
            </div>

            {/* 7-day circle checkmarks (reconciles local Dexie logs with server streak count) */}
            <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-label={t('Last 7 days')}>
              {(() => {
                const week = localStreak.week;
                const endIdx = localStreak.reviewedToday ? week.length - 1 : week.length - 2;
                const serverBackfillStart =
                  currentStreak > localStreak.streak ? Math.max(0, endIdx - currentStreak + 1) : week.length;
                return week.map((d, idx) => {
                  const active = d.active || (idx >= serverBackfillStart && idx <= endIdx);
                  return (
                    <li key={d.day} className="flex flex-col items-center gap-1.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                          active
                            ? 'bg-warn text-on-mark shadow-[0_3px_0_#925B05,inset_0_1px_0_rgba(255,255,255,0.28)]'
                            : d.isToday
                            ? 'border-2 border-dashed border-warn/60 text-warn shadow-[0_2.5px_0_var(--line-strong)]'
                            : 'bg-fg/[0.08] text-fg-3 shadow-[0_2.5px_0_var(--line-strong),inset_0_1px_0_rgba(255,255,255,0.05)]'
                        }`}
                        aria-label={active ? t('Reviewed') : t('No review')}
                      >
                        {active && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                      </span>
                      <span
                        className={`text-[11px] leading-none ${
                          d.isToday ? 'font-bold text-warn' : 'text-fg-3'
                        }`}
                      >
                        {narrowWeekdayFmt.format(new Date(d.day * 86_400_000))}
                      </span>
                    </li>
                  );
                });
              })()}
            </ol>

            <p className="mt-3 text-xs text-fg-2">
              {localStreak.reviewedToday
                ? t('Reviewed today — your streak is safe.')
                : currentStreak > 0
                ? t('Review one position today to keep your streak.')
                : t('Complete a review today to start your streak.')}
            </p>

            {/* Level & XP bar */}
            <div className="mt-4 border-t border-line pt-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-warn">{t('Lv. {n}', { n: currentLevel })}</span>
                <span className="tabular-nums text-fg-2">
                  {num(xpInLevel)} / {num(XP_PER_LEVEL)} XP
                </span>
              </div>
              <div
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-fg/10"
                role="progressbar"
                aria-label={t('Progress to level {n}', { n: currentLevel + 1 })}
                aria-valuemin={0}
                aria-valuemax={XP_PER_LEVEL}
                aria-valuenow={xpInLevel}
              >
                <div
                  className="h-full rounded-full bg-warn transition-all"
                  style={{ width: `${(xpInLevel / XP_PER_LEVEL) * 100}%` }}
                />
              </div>
            </div>
          </section>

          {/* 2. Getting started compact checklist (ChessFlare Get Started inspired) */}
          {showGettingStarted && stepsDone < steps.length && (
            <section
              aria-labelledby="dash-start-heading"
              className={`${CARD_ELEVATED} p-4`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 id="dash-start-heading" className="text-sm font-bold text-fg">
                    {t('Getting started')}
                  </h2>
                  <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold tabular-nums text-fg-2">
                    {stepsDone}/{steps.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowGettingStarted(false);
                    try {
                      localStorage.setItem(GETTING_STARTED_KEY, '1');
                    } catch {}
                  }}
                  aria-label={t('Dismiss getting started')}
                  className="rounded-md p-1 text-fg-3 transition-colors hover:bg-fg/5 hover:text-fg"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-3 space-y-1">
                {steps.filter((s) => !s.done).map((step) => {
                  const Icon = step.Icon;
                  return (
                    <li key={step.label}>
                      <button
                        type="button"
                        onClick={step.action}
                        className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm text-fg transition-colors hover:bg-sunken"
                      >
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${step.tint}`}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 font-semibold">{step.cta}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-fg-3" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {dueMistakes > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('blunder-review')}
              className={`group flex w-full items-center justify-between gap-3 ${CARD_ELEVATED} p-4 text-left transition-colors hover:border-ink/50`}
            >
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-fg-2">{t('Your own mistakes')}</span>
                <span className="block text-sm font-bold tabular-nums text-fg">{tp(dueMistakes, '{n} position due today', '{n} positions due today')}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-fg-3" aria-hidden="true" />
            </button>
          )}

          {/* 3. Drill mistakes card (ChessAtlas inspired) */}
          <button
            type="button"
            onClick={() => {
              if (totalMistakesCount > 0) onDrillMistakes();
              else onNavigate('blunder-review');
            }}
            className={`group flex w-full items-center justify-between gap-3 ${CARD_ELEVATED} p-4 text-left transition-colors hover:border-ink/50`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center">
                <Blunder3DIcon className="h-9 w-9" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-fg-2">
                  {t('Drill mistakes')}
                </p>
                <p className="truncate text-sm font-bold text-fg tabular-nums">
                  {totalMistakesCount > 0
                    ? tp(totalMistakesCount, '{n} position to retrain', '{n} positions to retrain')
                    : t('Mistake review')}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-fg-3 transition-transform group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden="true" />
          </button>

          {/* 4. Quick practice tiles (Puzzles with Elo & 3D icons + Endgames) */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('puzzles')}
              className={`group relative flex cursor-pointer items-end justify-between overflow-hidden ${CARD_ELEVATED} p-4 text-left transition-colors hover:border-ink/50`}
            >
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-bold text-fg">{t('Puzzles')}</p>
                <p className="text-xs font-semibold tabular-nums text-fg-2">
                  {dailyPuzzleElo ? `${num(dailyPuzzleElo)} Elo` : t('Daily tactics')}
                </p>
              </div>
              {/* 3D layered calendar-puzzle SVG */}
              <svg width="42" height="42" viewBox="0 0 44 44" fill="none" className="shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5" aria-hidden="true">
                <rect x="6" y="10" width="32" height="30" rx="7" fill="#C2410C" />
                <rect x="6" y="7" width="32" height="30" rx="7" fill="#F97316" />
                <rect x="13" y="4" width="4" height="7" rx="2" fill="#52525B" />
                <rect x="27" y="4" width="4" height="7" rx="2" fill="#52525B" />
                <path
                  d="M20 15.5a2.5 2.5 0 0 1 4.8-.9c.3.7 1 .9 1.7.9H28a1.5 1.5 0 0 1 1.5 1.5v2.2c0 .6.4 1.1 1 1.2a2.2 2.2 0 0 1 0 4.2c-.6.1-1 .6-1 1.2V28a1.5 1.5 0 0 1-1.5 1.5h-2.5c-.6 0-1.1-.4-1.2-1a2.2 2.2 0 0 0-4.2 0c-.1.6-.6 1-1.2 1H16a1.5 1.5 0 0 1-1.5-1.5v-2.5c0-.6-.4-1.1-1-1.2a2.2 2.2 0 0 1 0-4.2c.6-.1 1-.6 1-1.2V17a1.5 1.5 0 0 1 1.5-1.5h2.3c.7 0 1.4-.2 1.7-.9Z"
                  fill="#FFF7ED"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('endgames')}
              className={`group relative flex cursor-pointer items-end justify-between overflow-hidden ${CARD_ELEVATED} p-4 text-left transition-colors hover:border-ink/50`}
            >
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-bold text-fg">{t('Endgames')}</p>
                <p className="text-xs font-medium text-fg-2">{t('Technique')}</p>
              </div>
              {/* 3D layered crown SVG */}
              <svg width="42" height="42" viewBox="0 0 44 44" fill="none" className="shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5" aria-hidden="true">
                <rect x="6" y="10" width="32" height="30" rx="7" fill="#15803D" />
                <rect x="6" y="7" width="32" height="30" rx="7" fill="#22C55E" />
                <path
                  d="M12.5 27.5L11 16.5l6.5 4.5L22 14l4.5 7 6.5-4.5-1.5 11h-19Z"
                  fill="#F0FDF4"
                />
                <rect x="12.5" y="29" width="19" height="2.5" rx="1.25" fill="#DCFCE7" />
              </svg>
            </button>
          </div>

          {/* 5. Weekly League Leaderboard card (cached, always visible) */}
          <section
            aria-label={t('Leaderboard')}
            onClick={() => onNavigate('leaderboard')}
            className={`cursor-pointer overflow-hidden ${CARD_ELEVATED} transition-colors hover:border-ink/50`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                {weeklyBoard ? (
                  <LeaguePiece3DIcon
                    tier={LEAGUES[weeklyBoard.league]?.id ?? 'bronze'}
                    className="h-8 w-8 shrink-0"
                  />
                ) : (
                  <Trophy3DIcon className="h-7 w-7 shrink-0" />
                )}
                <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-fg">
                  {weeklyBoard
                    ? t('{name} League', { name: t(LEAGUES[weeklyBoard.league]?.name ?? 'Bronze') })
                    : t('Leaderboard')}
                </h2>
                <p className="mt-0.5 truncate text-xs text-fg-2 tabular-nums">
                  {weeklyBoard ? (
                    <>
                      {weeklyBoard.promoteCount <= 0
                        ? t('The top league')
                        : t('Top {n} advance', { n: weeklyBoard.promoteCount })}
                      {' · '}
                      {(() => {
                        const mins = Math.max(0, Math.floor((weeklyBoard.weekEndsAt - now) / 60_000));
                        const d = Math.floor(mins / 1440);
                        const h = Math.floor((mins % 1440) / 60);
                        const m = mins % 60;
                        return d > 0
                          ? t('{d} d {h} h left', { d, h })
                          : t('{h} h {m} min left', { h, m });
                      })()}
                    </>
                  ) : user ? (
                    t('Weekly league standings')
                  ) : (
                    t('Sign in to join the weekly league')
                  )}
                </p>
                </div>
              </div>
            </div>

            {!user ? (
              <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-fg-2">
                <span>{t('Earn XP from reviews to climb the leagues.')}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-fg-3" aria-hidden="true" />
              </div>
            ) : !weeklyBoard ? (
              <div className="space-y-2 px-4 py-3">
                <div className="h-6 animate-pulse rounded-lg bg-fg/[0.06]" />
                <div className="h-6 animate-pulse rounded-lg bg-fg/[0.06]" />
                <div className="h-6 animate-pulse rounded-lg bg-fg/[0.06]" />
              </div>
            ) : weeklyBoard.entries.length === 0 ? (
              <div className="px-4 py-3 text-xs text-fg-2">
                {t('Complete a review this week to join the leaderboard.')}
              </div>
            ) : (
              (() => {
                const rows = weeklyBoard.entries;
                const myIdx = rows.findIndex((r) => r.isMe);
                const start = myIdx >= 0 ? Math.max(0, Math.min(myIdx - 1, rows.length - 3)) : 0;
                const slice = rows.slice(start, start + 3);
                return (
                  <ol className="divide-y divide-line">
                    {slice.map((row) => (
                      <li
                        key={`${row.rank}-${row.name}`}
                        className={`flex items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                          row.isMe ? 'bg-warn/12' : ''
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                              row.isMe ? 'bg-warn text-on-mark' : 'text-fg-2'
                            }`}
                          >
                            {row.rank}
                          </span>
                          <PlayerAvatar avatar={row.avatar} name={row.name} size={26} />
                          <span className={`truncate font-semibold ${row.isMe ? 'text-fg' : 'text-fg-2'}`}>
                            {row.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums text-fg">
                          {t('{xp} XP', { xp: num(row.xp) })}
                        </span>
                      </li>
                    ))}
                  </ol>
                );
              })()
            )}
          </section>
          {/* 6. Your Chess Compass 6-axis Hexagon Radar (using Scout's 6 psychologyRadar metrics) */}
          <section className={`${CARD_ELEVATED} p-4`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-fg">{t('Your Chess Compass')}</h2>
              <button
                type="button"
                onClick={() => onNavigate('scout')}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-fg-2 hover:text-fg"
              >
                {t('Scout')}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
            {(() => {
              const dims = scoutHexagon ?? [
                { id: 'stability', label: 'Stability', resilience: null, value: '–' },
                { id: 'tilt', label: 'Tilt', resilience: null, value: '–' },
                { id: 'recovery', label: 'Recovery', resilience: null, value: '–' },
                { id: 'timeouts', label: 'Timeouts', resilience: null, value: '–' },
                { id: 'streak', label: 'Streak', resilience: null, value: '–' },
                { id: 'resigns', label: 'Resigns', resilience: null, value: '–' },
              ];
              const size = 240;
              const c = size / 2;
              const r = 74;
              const pt = (i: number, v: number) => {
                const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
                return [c + Math.cos(a) * r * (v / 100), c + Math.sin(a) * r * (v / 100)] as const;
              };
              const poly = dims.map((d, i) => pt(i, d.resilience ?? 0).join(',')).join(' ');
              return (
                <div className="mt-2">
                  <svg
                    viewBox={`-44 -4 ${size + 88} ${size + 8}`}
                    className="mx-auto w-full max-w-[280px]"
                    role="img"
                    aria-label={t('Your Chess Compass')}
                  >
                    {[25, 50, 75, 100].map((ring) => (
                      <polygon
                        key={ring}
                        points={dims.map((_, i) => pt(i, ring).join(',')).join(' ')}
                        className="fill-none stroke-line"
                        strokeWidth={ring === 100 ? 1 : 0.75}
                        strokeDasharray={ring === 100 ? undefined : '2 3'}
                      />
                    ))}
                    {dims.map((_, i) => {
                      const [x, y] = pt(i, 100);
                      return (
                        <line
                          key={i}
                          x1={c}
                          y1={c}
                          x2={x}
                          y2={y}
                          className="stroke-line"
                          strokeWidth={0.75}
                          strokeDasharray="2 3"
                        />
                      );
                    })}
                    <polygon
                      points={poly}
                      className="fill-win/15 stroke-win"
                      strokeWidth={2}
                      strokeLinejoin="round"
                    />
                    {dims.map((d, i) => {
                      const [x, y] = pt(i, d.resilience ?? 0);
                      return (
                        <circle
                          key={d.id}
                          cx={x}
                          cy={y}
                          r={3.2}
                          className={d.resilience === null ? 'fill-fg-3' : 'fill-win'}
                        />
                      );
                    })}
                    {dims.map((d, i) => {
                      const [x, y] = pt(i, 122);
                      return (
                        <text
                          key={d.id}
                          x={x}
                          y={y + 4}
                          textAnchor={Math.abs(x - c) < 4 ? 'middle' : x > c ? 'start' : 'end'}
                          className="fill-fg text-[10px] font-semibold"
                        >
                          {t(d.label)}
                        </text>
                      );
                    })}
                  </svg>
                </div>
              );
            })()}
          </section>
        </aside>
      </div>
    </div>
  );
}

function RecentGameRow({
  game,
  connectedHandles,
  onOpenGames,
  t,
}: {
  game: ImportedGame;
  connectedHandles: Set<string>;
  onOpenGames: () => void;
  t: Translator;
}) {
  const isWhiteUser = connectedHandles.has(game.white.trim().toLowerCase());
  const isBlackUser = connectedHandles.has(game.black.trim().toLowerCase());

  let outcome: 'win' | 'loss' | 'draw' | 'neutral' = 'neutral';
  if (game.result === '1/2-1/2') outcome = 'draw';
  else if (isWhiteUser && !isBlackUser) outcome = game.result === '1-0' ? 'win' : game.result === '0-1' ? 'loss' : 'neutral';
  else if (isBlackUser && !isWhiteUser) outcome = game.result === '0-1' ? 'win' : game.result === '1-0' ? 'loss' : 'neutral';

  const barClass =
    outcome === 'win'
      ? 'bg-win'
      : outcome === 'loss'
      ? 'bg-loss'
      : outcome === 'draw'
      ? 'bg-draw'
      : 'bg-line-strong';

  const whiteScore = game.result === '1-0' ? '1' : game.result === '0-1' ? '0' : '½';
  const blackScore = game.result === '0-1' ? '1' : game.result === '1-0' ? '0' : '½';
  const outcomeBadge =
    outcome === 'win'
      ? { label: '+', cls: 'bg-win text-canvas shadow-[0_2.5px_0_var(--win-lip)]' }
      : outcome === 'loss'
      ? { label: '−', cls: 'bg-loss text-canvas shadow-[0_2.5px_0_var(--loss-lip)]' }
      : { label: '=', cls: 'bg-draw text-canvas shadow-[0_2.5px_0_var(--draw-lip)]' };

  return (
    <button
      type="button"
      onClick={onOpenGames}
      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-sunken/70"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span aria-hidden="true" className={`h-8 w-1 shrink-0 rounded-full ${barClass}`} />

        {/* Players (White top, Black bottom, matching Games page) */}
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5 truncate text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-line-strong bg-white" aria-hidden="true" />
            <span className={`truncate ${isWhiteUser ? 'font-semibold text-fg' : 'text-fg-2'}`}>
              {game.white}
            </span>
            {game.whiteRating ? (
              <span className="shrink-0 tabular-nums text-fg-3">{game.whiteRating}</span>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5 truncate text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-line-strong bg-zinc-900" aria-hidden="true" />
            <span className={`truncate ${isBlackUser ? 'font-semibold text-fg' : 'text-fg-2'}`}>
              {game.black}
            </span>
            {game.blackRating ? (
              <span className="shrink-0 tabular-nums text-fg-3">{game.blackRating}</span>
            ) : null}
          </div>
        </div>

        {/* Opening & Platform / TimeControl (hidden on very narrow screens) */}
        <div className="hidden min-w-0 flex-1 sm:block">
          <p className="truncate text-xs font-medium text-fg-2">
            {game.opening || t('Opening')}
          </p>
          <p className="truncate text-[11px] text-fg-3">
            {game.platform === 'lichess' ? 'Lichess' : 'Chess.com'}
            {game.timeControl ? ` · ${game.timeControl}` : ''}
            {game.date ? ` · ${game.date.slice(0, 10)}` : ''}
          </p>
        </div>
      </div>

      {/* Stacked Score + Outcome badge */}
      <div className="flex shrink-0 items-center gap-2.5">
        <div className="flex flex-col items-center text-[11px] font-bold leading-tight tabular-nums text-fg-2">
          <span>{whiteScore}</span>
          <span>{blackScore}</span>
        </div>
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${outcomeBadge.cls}`}
        >
          {outcomeBadge.label}
        </span>
        <ChevronRight className="h-4 w-4 text-fg-3" aria-hidden="true" />
      </div>
    </button>
  );
}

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
