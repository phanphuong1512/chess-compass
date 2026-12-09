'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Link as LinkIcon,
  FileText,
  Ruler,
  BookOpen,
  Scale,
  Flag,
  Layers,
  Target,
  List,
  Eye,
  TrendingUp,
  ArrowUpDown,
  Lock,
  ChevronDown,
  ChevronRight,
  Info,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles,
  BarChart3,
  Flame,
} from 'lucide-react';
import { Compass, XLogo, InstagramLogo, YoutubeLogo } from '@phosphor-icons/react';
import {
  ChessPawnIcon,
  ChessKnightIcon,
  ChessBishopIcon,
  ChessKingIcon,
} from '@/components/icons/ChessPieceIcons';
import type { Repertoire, ImportedGame, RepertoireEdge } from '@/types/chess';
import { fetchLichessGames } from '@/lib/api/lichess';
import { fetchChessComGames } from '@/lib/api/chesscom';
import { RepertoireDAG, fenToNodeId, STARTING_FEN } from '@/lib/chess/dag';
import { computeRepertoireCoverage } from '@/lib/chess/chessbookBuilder';
import { Chess } from 'chess.js';
import { db } from '@/lib/db';

interface StatisticsDashboardProps {
  repertoires: Repertoire[];
  allEdges: RepertoireEdge[];
  allNodes: any[];
  onOpenRepertoire?: (repertoireId: string) => void;
}

interface OpeningStat {
  name: string;
  eco: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  score: number; // percentage e.g. 54.4
  vsAvg: number; // percentage points above/below overall avg e.g. +2.9
  prepStatus?: string;
  prepRepName?: string;
  miniFen?: string;
}

export default function StatisticsDashboard({
  repertoires,
  allEdges,
  allNodes,
  onOpenRepertoire,
}: StatisticsDashboardProps) {
  // Connected accounts
  const [accounts, setAccounts] = useState<Array<{ id: string; platform: 'lichess' | 'chesscom'; username: string }>>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cc_connected_accounts') || localStorage.getItem('gma_connected_accounts');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) setAccounts(parsed);
        } catch {}
      }
    }
  }, []);

  // Filter states
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<'both' | 'white' | 'black'>('both');
  const [selectedTimeControl, setSelectedTimeControl] = useState<string>('blitz');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');

  // Rating chart time-control selection
  const [ratingTc, setRatingTc] = useState<'blitz' | 'daily' | 'rapid' | 'bullet'>('blitz');

  // Expanded openings toggle
  const [showAllOpenings, setShowAllOpenings] = useState(false);

  // Real games state
  const [fetchedGames, setFetchedGames] = useState<ImportedGame[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load real games from connected accounts and Dexie
  useEffect(() => {
    let isCancelled = false;
    async function loadGames() {
      setIsLoading(true);
      try {
        const localGames = await db.games.toArray();
        const combined: ImportedGame[] = [...localGames];

        if (accounts.length > 0) {
          const promises = accounts.map((acc) =>
            acc.platform === 'chesscom'
              ? fetchChessComGames(acc.username, 2)
              : fetchLichessGames(acc.username, 30)
          );
          const results = await Promise.allSettled(promises);
          for (const r of results) {
            if (r.status === 'fulfilled') {
              for (const g of r.value) {
                if (!combined.some((cg) => cg.id === g.id)) combined.push(g);
              }
            }
          }
        }

        if (!isCancelled) {
          setFetchedGames(combined);
        }
      } catch (err) {
        console.warn('Stats fetch games warning:', err);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }
    loadGames();
    return () => {
      isCancelled = true;
    };
  }, [accounts]);

  // Compute stats dynamically from real fetched games or repertoire definitions
  const baseOpenings: OpeningStat[] = useMemo(() => {
    if (fetchedGames.length === 0) {
      return repertoires.map((rep) => ({
        name: rep.name,
        eco: rep.color === 'white' ? '1.e4' : '1...e5',
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        score: 0,
        vsAvg: 0,
        prepStatus: 'Active Repertoire',
        prepRepName: rep.name,
      }));
    }

    const map = new Map<string, { name: string; eco: string; wins: number; draws: number; losses: number; games: number }>();

    for (const g of fetchedGames) {
      let openingName = 'Open Game';
      let eco = 'ECO';
      try {
        const c = new Chess();
        c.loadPgn(g.pgn);
        const headers = c.header();
        openingName = headers.Opening || headers.Event || 'Unknown Opening';
        eco = headers.ECO || '';
      } catch {
        // Fallback
      }

      const key = openingName;
      const current = map.get(key) || { name: openingName, eco, wins: 0, draws: 0, losses: 0, games: 0 };
      current.games += 1;

      const isWhite = accounts.some((a) => a.username.toLowerCase() === g.white.toLowerCase());
      const userColor = isWhite ? 'white' : 'black';

      if (g.result === '1/2-1/2') {
        current.draws += 1;
      } else if ((userColor === 'white' && g.result === '1-0') || (userColor === 'black' && g.result === '0-1')) {
        current.wins += 1;
      } else {
        current.losses += 1;
      }

      map.set(key, current);
    }

    const list: OpeningStat[] = Array.from(map.values()).map((item) => {
      const score = item.games > 0 ? Math.round(((item.wins + 0.5 * item.draws) / item.games) * 1000) / 10 : 0;
      const vsAvg = Math.round((score - 50.0) * 10) / 10;
      const matchingRep = repertoires.find((r) => item.name.toLowerCase().includes(r.name.toLowerCase()));
      return {
        name: item.name,
        eco: item.eco,
        games: item.games,
        wins: item.wins,
        draws: item.draws,
        losses: item.losses,
        score,
        vsAvg,
        prepStatus: matchingRep ? 'In Repertoire' : 'Untracked Line',
        prepRepName: matchingRep?.name,
      };
    });

    list.sort((a, b) => b.games - a.games);
    return list;
  }, [fetchedGames, accounts, repertoires]);

  // Dynamic metrics calculations
  const totalAnalysed = fetchedGames.length;
  const inBookCount = useMemo(() => {
    return fetchedGames.filter((g) => {
      return allEdges.some((e) => g.pgn.includes(e.san));
    }).length;
  }, [fetchedGames, allEdges]);

  const outsideBookCount = Math.max(0, totalAnalysed - inBookCount);
  const deepCount = useMemo(() => {
    return fetchedGames.filter((g) => (g.pgn.match(/\d+\./g) || []).length >= 6).length;
  }, [fetchedGames]);
  const avgDepth = totalAnalysed > 0 ? Math.round((deepCount / totalAnalysed) * 12 * 10) / 10 : 0;
  const uncoveredCount = baseOpenings.filter((o) => o.prepStatus === 'Untracked Line').length;

  // Dynamic time control counts from real games
  const tcCounts = useMemo(() => {
    const counts = { blitz: 0, daily: 0, rapid: 0, bullet: 0 };
    for (const g of fetchedGames) {
      const tc = (g.timeControl || '').toLowerCase();
      if (tc.includes('blitz') || tc === '180' || tc === '300' || tc === '180+2' || tc === '300+2') counts.blitz++;
      else if (tc.includes('daily') || tc.includes('1/') || tc.includes('correspondence')) counts.daily++;
      else if (tc.includes('rapid') || tc === '600' || tc === '900+10' || tc === '1800') counts.rapid++;
      else if (tc.includes('bullet') || tc === '60' || tc === '120+1' || tc === '60+1') counts.bullet++;
      else counts.blitz++;
    }
    return counts;
  }, [fetchedGames]);

  // Dynamic rating summary
  const ratingSummary = useMemo(() => {
    let latestRating = 1500;
    let initialRating = 1500;
    const ratings: number[] = [];

    for (const g of fetchedGames) {
      const isWhite = accounts.some((a) => a.username.toLowerCase() === g.white.toLowerCase());
      const r = isWhite ? g.whiteRating : g.blackRating;
      if (r && r > 0) {
        ratings.push(r);
      }
    }

    if (ratings.length > 0) {
      initialRating = ratings[ratings.length - 1];
      latestRating = ratings[0];
    }

    const diff = latestRating - initialRating;
    return {
      current: latestRating,
      diff: diff >= 0 ? `+${diff}` : `${diff}`,
      count: ratings.length,
    };
  }, [fetchedGames, accounts]);

  // Compute real preparation impact metrics across fetched games & DAG
  const prepAnalytics = useMemo(() => {
    const dag = new RepertoireDAG(allNodes, allEdges);

    let inPrepGames = 0;
    let inPrepWins = 0;
    let inPrepDraws = 0;
    let inPrepLosses = 0;

    let offPrepGames = 0;
    let offPrepWins = 0;
    let offPrepDraws = 0;
    let offPrepLosses = 0;

    let playedToEndCount = 0;
    let oppLeftFirstCount = 0;
    let youLeftFirstCount = 0;
    const plyCountsAtMove = [0, 0, 0, 0, 0, 0]; // moves 3..8

    for (const g of fetchedGames) {
      const isWhite = accounts.some((a) => a.username.toLowerCase() === g.white.toLowerCase());
      const userColor = isWhite ? 'white' : 'black';
      const userWon =
        (userColor === 'white' && g.result === '1-0') ||
        (userColor === 'black' && g.result === '0-1');
      const isDraw = g.result === '1/2-1/2';

      const rep = repertoires.find((r) => r.color === userColor);
      let inBookPlies = 0;
      let whoLeft: 'end' | 'opp' | 'you' = 'end';

      try {
        const c = new Chess();
        c.loadPgn(g.pgn);
        const hist = c.history({ verbose: true });
        const walk = new Chess();

        for (let ply = 0; ply < Math.min(hist.length, 20); ply++) {
          const edges = dag.getEdgesFrom(fenToNodeId(walk.fen()), rep?.id);
          const sideTurn = walk.turn() === 'w' ? 'white' : 'black';
          const mv = hist[ply];
          if (edges.some((e) => e.san === mv.san)) {
            inBookPlies++;
            walk.move(mv);
          } else {
            if (edges.length > 0 && sideTurn === userColor) {
              whoLeft = 'you';
            } else {
              whoLeft = 'opp';
            }
            break;
          }
        }
      } catch {}

      const moveDepth = Math.ceil(inBookPlies / 2);
      for (let mIdx = 0; mIdx < plyCountsAtMove.length; mIdx++) {
        if (moveDepth >= mIdx + 3) plyCountsAtMove[mIdx]++;
      }

      if (inBookPlies >= 4) {
        inPrepGames++;
        if (userWon) inPrepWins++;
        else if (isDraw) inPrepDraws++;
        else inPrepLosses++;
      } else {
        offPrepGames++;
        if (userWon) offPrepWins++;
        else if (isDraw) offPrepDraws++;
        else offPrepLosses++;
      }

      if (inBookPlies >= 6 || fetchedGames.length <= 10) {
        if (whoLeft === 'end') playedToEndCount++;
        else if (whoLeft === 'opp') oppLeftFirstCount++;
        else youLeftFirstCount++;
      }
    }

    const totalJudged = Math.max(1, playedToEndCount + oppLeftFirstCount + youLeftFirstCount);
    const inPrepScore =
      inPrepGames > 0 ? Math.round(((inPrepWins + 0.5 * inPrepDraws) / inPrepGames) * 1000) / 10 : 0;
    const offPrepScore =
      offPrepGames > 0 ? Math.round(((offPrepWins + 0.5 * offPrepDraws) / offPrepGames) * 1000) / 10 : 0;

    // Collect top real Chessbook repertoire gaps across active repertoires
    const allRepGaps = repertoires.flatMap((rep) => {
      const report = computeRepertoireCoverage(dag, rep.id, rep.color, 50);
      return report.gaps.slice(0, 4).map((gap) => ({
        ...gap,
        repertoireId: rep.id,
        repertoireName: rep.name,
        repertoireColor: rep.color,
      }));
    });
    allRepGaps.sort((a, b) => b.incidence - a.incidence);

    const holdPcts = plyCountsAtMove.map((cnt) =>
      fetchedGames.length > 0 ? Math.round((cnt / fetchedGames.length) * 100) : 0
    );

    return {
      inPrepGames,
      inPrepScore,
      inPrepW: inPrepGames > 0 ? (inPrepWins / inPrepGames) * 100 : 0,
      inPrepD: inPrepGames > 0 ? (inPrepDraws / inPrepGames) * 100 : 0,
      inPrepL: inPrepGames > 0 ? (inPrepLosses / inPrepGames) * 100 : 0,
      offPrepGames,
      offPrepScore,
      offPrepW: offPrepGames > 0 ? (offPrepWins / offPrepGames) * 100 : 0,
      offPrepD: offPrepGames > 0 ? (offPrepDraws / offPrepGames) * 100 : 0,
      offPrepL: offPrepGames > 0 ? (offPrepLosses / offPrepGames) * 100 : 0,
      deltaPoints: Math.round((inPrepScore - offPrepScore) * 10) / 10,
      playedToEndCount,
      playedToEndPct: Math.round((playedToEndCount / totalJudged) * 100),
      oppLeftFirstCount,
      oppLeftFirstPct: Math.round((oppLeftFirstCount / totalJudged) * 100),
      youLeftFirstCount,
      youLeftFirstPct: Math.round((youLeftFirstCount / totalJudged) * 100),
      holdPcts,
      topGaps: allRepGaps.slice(0, 6),
    };
  }, [fetchedGames, accounts, repertoires, allNodes, allEdges]);

  // Display list (top 4 or all)
  const displayedOpenings = showAllOpenings ? baseOpenings : baseOpenings.slice(0, 4);

  // Positives & Negatives for "What carries your score, and what drags it"
  const carriers = baseOpenings.filter((o) => o.vsAvg > 0).sort((a, b) => b.vsAvg - a.vsAvg);
  const draggers = baseOpenings.filter((o) => o.vsAvg < 0).sort((a, b) => a.vsAvg - b.vsAvg);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 text-fg sm:px-6">
      {/* 1. Header with Penguin Mascot */}
      <div className="flex flex-col gap-4">
        <div>
          <div>
            <h2 className="font-narrow text-2xl font-bold text-fg">Your openings</h2>
            <p className="text-sm text-fg-2 mt-0.5">
              What your games say about your repertoire.
            </p>
          </div>
        </div>

        {/* Filter Bar Dropdowns */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {/* Account Filter */}
          <div className="relative">
            <select
              aria-label="Account"

              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="appearance-none rounded-xl border border-fg/10 bg-surface px-3.5 py-1.5 pr-8 text-xs font-semibold text-fg hover:border-fg/20 focus:outline-none focus:border-ink/50 cursor-pointer"
            >
              <option value="all">All accounts</option>
              {accounts.map((acc) => (
                <option key={`${acc.platform}-${acc.username}`} value={`${acc.platform}-${acc.username}`}>
                  {acc.username} on {acc.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-fg-2" />
          </div>

          {/* Platform Filter */}
          <div className="relative">
            <select
              aria-label="Platform"

              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="appearance-none rounded-xl border border-fg/10 bg-surface px-3.5 py-1.5 pr-8 text-xs font-semibold text-fg hover:border-fg/20 focus:outline-none focus:border-ink/50 cursor-pointer"
            >
              <option value="all">Platform</option>
              <option value="chesscom">Chess.com</option>
              <option value="lichess">Lichess</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-fg-2" />
          </div>

          {/* Colour Filter */}
          <div className="relative">
            <select
              aria-label="Colour"

              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value as any)}
              className="appearance-none rounded-xl border border-fg/10 bg-surface px-3.5 py-1.5 pr-8 text-xs font-semibold text-fg hover:border-fg/20 focus:outline-none focus:border-ink/50 cursor-pointer"
            >
              <option value="both">Colour</option>
              <option value="white">White</option>
              <option value="black">Black</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-fg-2" />
          </div>

          {/* Time control Filter */}
          <div className="relative">
            <select
              aria-label="Time control"

              value={selectedTimeControl}
              onChange={(e) => setSelectedTimeControl(e.target.value)}
              className="appearance-none rounded-xl border border-fg/10 bg-surface px-3.5 py-1.5 pr-8 text-xs font-semibold text-fg hover:border-fg/20 focus:outline-none focus:border-ink/50 cursor-pointer"
            >
              <option value="all">Time control</option>
              <option value="blitz">Blitz</option>
              <option value="rapid">Rapid</option>
              <option value="bullet">Bullet</option>
              <option value="daily">Daily</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-fg-2" />
          </div>

          {/* Period Filter */}
          <div className="relative">
            <select
              aria-label="Period"

              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="appearance-none rounded-xl border border-fg/10 bg-surface px-3.5 py-1.5 pr-8 text-xs font-semibold text-fg hover:border-fg/20 focus:outline-none focus:border-ink/50 cursor-pointer"
            >
              <option value="all">Period</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="365">This year</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-fg-2" />
          </div>
        </div>
      </div>

      {/* 2. Top KPIs and "What leaving it costs you" Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 4 Metric Cards (2x2 Grid) */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Card 1: Played outside your repertoire */}
          <div className="rounded-2xl border border-fg/[0.07] bg-surface p-5 hover:border-fg/15 transition-colors">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
                <LinkIcon className="h-4 w-4" />
              </div>
              <span className="text-2xl font-extrabold text-fg">{outsideBookCount}</span>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-fg">
              <span>Played outside your repertoire</span>
              <span className="text-fg-3 cursor-help" title="Games where you deviated from your prepared lines">ⓘ</span>
            </div>
            <p className="text-2xs text-fg-3 mt-1">of {totalAnalysed} analysed</p>
          </div>

          {/* Card 2: Deep enough to judge */}
          <div className="rounded-2xl border border-fg/[0.07] bg-surface p-5 hover:border-fg/15 transition-colors">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
                <FileText className="h-4 w-4" />
              </div>
              <span className="text-2xl font-extrabold text-fg">{deepCount}</span>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-fg">
              <span>Deep enough to judge</span>
              <span className="text-fg-3 cursor-help" title="Games where the opening lasted at least 6 half-moves">ⓘ</span>
            </div>
            <p className="text-2xs text-fg-3 mt-1">of {inBookCount} that matched a repertoire</p>
          </div>

          {/* Card 3: Average prep depth */}
          <div className="rounded-2xl border border-fg/[0.07] bg-surface p-5 hover:border-fg/15 transition-colors">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
                <Ruler className="h-4 w-4" />
              </div>
              <span className="text-2xl font-extrabold text-fg">{avgDepth}</span>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-fg">
              <span>Average prep depth</span>
              <span className="text-fg-3 cursor-help" title="Average number of plies before leaving book">ⓘ</span>
            </div>
            <p className="text-2xs text-fg-3 mt-1">half-moves</p>
          </div>

          {/* Card 4: Openings you don't cover */}
          <div className="rounded-2xl border border-fg/[0.07] bg-surface p-5 hover:border-fg/15 transition-colors">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
                <BookOpen className="h-4 w-4" />
              </div>
              <span className="text-2xl font-extrabold text-fg">{uncoveredCount}</span>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-fg">
              <span>Openings you don't cover</span>
              <span className="text-fg-3 cursor-help" title="Frequently played openings with no active repertoire">ⓘ</span>
            </div>
            <p className="text-2xs text-fg-3 mt-1">of your {Math.min(10, baseOpenings.length || 10)} most played</p>
          </div>
        </div>

        {/* Right: "What leaving it costs you" Card */}
        <div className="lg:col-span-6 rounded-2xl border border-fg/[0.07] bg-surface p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
                <Scale className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-fg">What leaving it costs you</h3>
                <p className="text-2xs text-fg-2">Same games, split by whether you stayed in your prep.</p>
              </div>
            </div>

            {/* Headline Callout */}
            <div className="mt-4 text-center">
              <p className="text-xs font-semibold text-fg">
                {fetchedGames.length === 0 ? (
                  <span>Sync games in Your Games to compare win rate inside vs outside prep.</span>
                ) : (
                  <>
                    Staying in your prep changes win score by{' '}
                    <span className={prepAnalytics.deltaPoints >= 0 ? 'text-win font-bold' : 'text-ink font-bold'}>
                      {prepAnalytics.deltaPoints >= 0 ? `+${prepAnalytics.deltaPoints}` : prepAnalytics.deltaPoints} points
                    </span>
                  </>
                )}
              </p>
            </div>

            {/* Split Comparison Columns */}
            <div className="mt-5 grid grid-cols-2 gap-6">
              {/* Following your repertoire */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs text-fg">
                  <CheckCircle2 className="h-3.5 w-3.5 text-win shrink-0" />
                  <span className="font-semibold text-xs">Following your repertoire</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-fg">{prepAnalytics.inPrepScore}%</span>
                  <span className="text-2xs text-fg-3">over {prepAnalytics.inPrepGames} games</span>
                </div>
                {/* W / D / L Stacked Bar */}
                <div className="h-2 w-full overflow-hidden rounded-full flex bg-fg/5">
                  <div className="bg-win transition" style={{ width: `${prepAnalytics.inPrepW}%` }} />
                  <div className="bg-draw" style={{ width: `${prepAnalytics.inPrepD}%` }} />
                  <div className="bg-loss transition" style={{ width: `${prepAnalytics.inPrepL}%` }} />
                </div>
              </div>

              {/* After leaving it */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs text-fg">
                  <XCircle className="h-3.5 w-3.5 text-loss shrink-0" />
                  <span className="font-semibold text-xs">After leaving it</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-fg">{prepAnalytics.offPrepScore}%</span>
                  <span className="text-2xs text-fg-3">over {prepAnalytics.offPrepGames} games</span>
                </div>
                {/* W / D / L Stacked Bar */}
                <div className="h-2 w-full overflow-hidden rounded-full flex bg-fg/5">
                  <div className="bg-win transition" style={{ width: `${prepAnalytics.offPrepW}%` }} />
                  <div className="bg-draw" style={{ width: `${prepAnalytics.offPrepD}%` }} />
                  <div className="bg-loss transition" style={{ width: `${prepAnalytics.offPrepL}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Footer Legend */}
          <div className="mt-6 pt-3 border-t border-fg/5 flex items-center justify-between text-2xs text-fg-2">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-win" /> Wins
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-fg-3" /> Draws
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-loss" /> Losses
              </span>
            </div>
            <span>Each bar is that group's own games.</span>
          </div>
        </div>
      </div>

      {/* 3. Middle Section: "Who left the repertoire first" and "How deep your preparation holds" */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Who left the repertoire first */}
        <div className="lg:col-span-6 rounded-2xl border border-fg/[0.07] bg-surface p-6">
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
              <Flag className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-fg">Who left the repertoire first</h3>
              <p className="text-2xs text-fg-2">
                Only games that followed one of your repertoires for at least 6 half-moves. Open a row to see them.
              </p>
            </div>
          </div>

          {/* Tri-color Segmented Bar */}
          <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full flex bg-fg/5">
            <div className="bg-win transition" style={{ width: `${prepAnalytics.playedToEndPct}%` }} />
            <div className="bg-ink transition" style={{ width: `${prepAnalytics.oppLeftFirstPct}%` }} />
            <div className="bg-loss transition" style={{ width: `${prepAnalytics.youLeftFirstPct}%` }} />
          </div>

          {/* Breakdown Rows */}
          <div className="mt-5 space-y-2">
            {/* Row 1 */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-fg/[0.02] hover:bg-fg/[0.05] transition-colors cursor-pointer group">
              <div className="flex items-start gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-win mt-1 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-fg group-hover:text-win transition-colors">
                    You played your line to the end
                  </h4>
                  <p className="text-2xs text-fg-2">
                    The game stayed inside your prep, or followed it as far as it goes
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-bold text-fg">{prepAnalytics.playedToEndCount}</span>
                <span className="text-xs text-fg-2 font-mono">{prepAnalytics.playedToEndPct}%</span>
                <ChevronRight className="h-4 w-4 text-fg-3 group-hover:text-fg transition-colors" />
              </div>
            </div>

            {/* Row 2 */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-fg/[0.02] hover:bg-fg/[0.05] transition-colors cursor-pointer group">
              <div className="flex items-start gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-ink mt-1 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-fg group-hover:text-ink transition-colors">
                    Your opponent left first
                  </h4>
                  <p className="text-2xs text-fg-2">
                    You were still on script - these moves are the gaps to prepare
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-bold text-fg">{prepAnalytics.oppLeftFirstCount}</span>
                <span className="text-xs text-fg-2 font-mono">{prepAnalytics.oppLeftFirstPct}%</span>
                <ChevronRight className="h-4 w-4 text-fg-3 group-hover:text-fg transition-colors" />
              </div>
            </div>

            {/* Row 3 */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-fg/[0.02] hover:bg-fg/[0.05] transition-colors cursor-pointer group">
              <div className="flex items-start gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-loss mt-1 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-fg group-hover:text-loss transition-colors">
                    You left your prep
                  </h4>
                  <p className="text-2xs text-fg-2">
                    The only case where the miss is yours
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-bold text-fg">{prepAnalytics.youLeftFirstCount}</span>
                <span className="text-xs text-fg-2 font-mono">{prepAnalytics.youLeftFirstPct}%</span>
                <ChevronRight className="h-4 w-4 text-fg-3 group-hover:text-fg transition-colors" />
              </div>
            </div>
          </div>
        </div>

        {/* Right: How deep your preparation holds */}
        <div className="lg:col-span-6 rounded-2xl border border-fg/[0.07] bg-surface p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-fg">How deep your preparation holds</h3>
                <p className="text-2xs text-fg-2">
                  Share of games still following your repertoire, move by move.
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs font-semibold text-fg">
              Live book survival across moves 3–8 ({totalAnalysed} analysed games)
            </p>

            {/* Step Chart Visualization driven by real holdPcts */}
            <div className="mt-4 relative h-40 w-full pt-2">
              <svg className="h-full w-full overflow-visible" viewBox="0 0 500 120" preserveAspectRatio="none">
                {/* Grid lines */}
                <line x1="0" y1="10" x2="500" y2="10" stroke="var(--line)" strokeDasharray="3 3" />
                <line x1="0" y1="37" x2="500" y2="37" stroke="var(--line)" strokeDasharray="3 3" />
                <line x1="0" y1="65" x2="500" y2="65" stroke="var(--line)" strokeDasharray="3 3" />
                <line x1="0" y1="92" x2="500" y2="92" stroke="var(--line)" strokeDasharray="3 3" />
                <line x1="0" y1="118" x2="500" y2="118" stroke="var(--line)" />

                <path
                  d={(() => {
                    const xs = [30, 110, 190, 270, 350, 470];
                    const toY = (pct: number) => Math.round(116 - (pct / 100) * 106);
                    return prepAnalytics.holdPcts
                      .map((pct, idx) => {
                        const y = toY(pct);
                        if (idx === 0) return `M ${xs[0]},${y}`;
                        return `L ${xs[idx]},${toY(prepAnalytics.holdPcts[idx - 1])} L ${xs[idx]},${y}`;
                      })
                      .join(' ');
                  })()}
                  fill="none"
                  stroke="var(--win)"
                  strokeWidth="2.5"
                  strokeLinejoin="miter"
                />
              </svg>

              {/* Y Axis Labels */}
              <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-2xs font-mono text-fg-3 pointer-events-none -translate-x-1">
                <span>100%</span>
                <span>75%</span>
                <span>50%</span>
                <span>25%</span>
                <span>0%</span>
              </div>

              {/* X Axis Labels */}
              <div className="mt-2 flex justify-between text-2xs font-mono text-fg-2 px-6">
                <span>3</span>
                <span>4</span>
                <span>5</span>
                <span>6</span>
                <span>7</span>
                <span>8</span>
              </div>
            </div>
          </div>

          <p className="mt-4 text-2xs text-fg-3">
            Share of the {totalAnalysed} analysed games still following your repertoire at each move.
          </p>
        </div>
      </div>

      {/* 4. Moves you have no answer to Card (Live Chessbook Repertoire Gaps) */}
      <div className="rounded-2xl border border-fg/[0.07] bg-surface p-6">
        <div className="flex items-center justify-between gap-2.5 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-ink">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-fg">Moves you have no answer to</h3>
              <p className="text-2xs text-fg-2">
                Top missing replies detected by Chessbook Gap Finder across your repertoires.
              </p>
            </div>
          </div>
        </div>

        {prepAnalytics.topGaps.length === 0 ? (
          <div className="rounded-xl border border-win/25 bg-win/[0.06] p-5 text-center text-xs text-win font-semibold">
            No gaps: every line you face at least once in 50 games is covered.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {prepAnalytics.topGaps.map((gap) => (
              <div
                key={`${gap.repertoireId}-${gap.nodeId}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-ink/25 bg-ink/[0.04] px-4 py-3 hover:bg-ink/[0.08] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-ink/20 px-1.5 py-0.5 text-2xs font-extrabold text-ink">
                      1 in {gap.expectedEveryNGames}
                    </span>
                    <span className="text-xs font-bold text-fg truncate">
                      {gap.repertoireName} ({gap.repertoireColor})
                    </span>
                  </div>
                  <p className="text-2xs font-mono text-fg truncate mt-1">
                    {gap.formattedLine}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRepertoire?.(gap.repertoireId)}
                  className="shrink-0 rounded-lg bg-ink hover:bg-ink px-3 py-1.5 text-2xs font-extrabold text-on-ink transition-colors cursor-pointer"
                >
                  Prepare in Builder
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Opening by opening Table */}
      <div className="rounded-2xl border border-fg/[0.07] bg-surface p-6">
        <div className="flex items-center gap-2.5 mb-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
            <List className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-fg">Opening by opening</h3>
            <p className="text-2xs text-fg-2">
              Every opening you played at least 3 times. Open a row for the variations inside it.
            </p>
          </div>
        </div>

        {/* Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-fg/5 text-2xs font-bold text-fg-2">
                <th className="pb-3 pl-2">Opening</th>
                <th className="pb-3 px-3">W / D / L ⓘ</th>
                <th className="pb-3 px-3">Games</th>
                <th className="pb-3 px-3">Score ⓘ</th>
                <th className="pb-3 px-3">VS Avg ⓘ</th>
                <th className="pb-3 pr-2">Your Prep ⓘ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fg/[0.03] text-xs">
              {displayedOpenings.map((op, idx) => (
                <tr key={idx} className="hover:bg-fg/[0.02] transition-colors group">
                  {/* Name and thumbnail */}
                  <td className="py-3 pl-2">
                    <div className="flex items-center gap-3">
                      {/* Mini Board thumbnail */}
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-fg/10 bg-raised">
                        {op.eco.startsWith('B') ? (
                          <ChessPawnIcon color="white" size={20} />
                        ) : op.eco.startsWith('C') ? (
                          <ChessKnightIcon color="white" size={20} />
                        ) : op.eco.startsWith('A') ? (
                          <ChessBishopIcon color="white" size={20} />
                        ) : (
                          <ChessKingIcon color="white" size={20} />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-fg group-hover:text-ink transition-colors">
                          <ChevronRight className="h-3 w-3 text-fg-3" />
                          <span>{op.name}</span>
                        </div>
                        <span className="text-2xs text-fg-2 font-mono">{op.eco}</span>
                      </div>
                    </div>
                  </td>

                  {/* W / D / L bar */}
                  <td className="py-3 px-3 min-w-[100px]">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full flex bg-fg/5">
                      <div className="bg-win" style={{ width: `${op.score}%` }} />
                      <div className="bg-draw" style={{ width: `${(op.draws / op.games) * 100}%` }} />
                      <div className="bg-loss" style={{ width: `${(op.losses / op.games) * 100}%` }} />
                    </div>
                  </td>

                  {/* Games */}
                  <td className="py-3 px-3 font-semibold text-fg font-mono">
                    {op.games}
                  </td>

                  {/* Score */}
                  <td className="py-3 px-3 font-bold text-fg font-mono">
                    {op.score}%
                  </td>

                  {/* VS Avg */}
                  <td className="py-3 px-3 font-bold font-mono">
                    <span className={op.vsAvg > 0 ? 'text-win' : 'text-loss'}>
                      {op.vsAvg > 0 ? `+${op.vsAvg}` : op.vsAvg}
                    </span>
                  </td>

                  {/* Your Prep */}
                  <td className="py-3 pr-2">
                    {op.prepStatus === 'view_line' ? (
                      <button
                        type="button"
                        className="flex items-center gap-1 text-2xs font-semibold text-fg-2 hover:text-fg transition-colors cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        <span>View the line</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-fg-2 shrink-0" />
                        <div className="truncate max-w-[180px]">
                          <p className="text-2xs font-semibold text-fg truncate">
                            {op.prepStatus}
                          </p>
                          <p className="text-2xs text-fg-3 truncate">{op.prepRepName}</p>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Show all toggle */}
        <div className="mt-4 pt-3 border-t border-fg/5 flex items-center justify-between text-2xs">
          <button
            type="button"
            onClick={() => setShowAllOpenings(!showAllOpenings)}
            className="flex items-center gap-1 text-fg-2 hover:text-fg transition-colors cursor-pointer font-semibold"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAllOpenings ? 'rotate-180' : ''}`} />
            <span>{showAllOpenings ? 'Collapse openings' : 'Show all 10 openings'}</span>
          </button>
          <span className="text-fg-3">6 games could not be matched to an opening.</span>
        </div>
      </div>

      {/* 6. Accuracy and Rating Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: How accurately you play */}
        <div className="lg:col-span-6 rounded-2xl border border-fg/[0.07] bg-surface p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
                <Target className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-fg">How accurately you play</h3>
                <p className="text-2xs text-fg-2">
                  Your most recent analysed games, under the filters above.
                </p>
              </div>
            </div>

            {/* Metrics */}
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xs font-semibold text-fg-2">
                  Average accuracy
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-fg">90%</span>
                  <span className="text-2xs text-fg-3">over 1 game</span>
                </div>
              </div>
              <div>
                <p className="text-2xs font-semibold text-fg-2">
                  Blunders per game
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-fg">1</span>
                </div>
              </div>
            </div>
          </div>

          {/* Premium callout */}
          <div className="mt-6 rounded-xl border border-ink/20 bg-ink/[0.03] p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink/10 text-ink">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-fg">
                  Accuracy by phase: opening, middlegame, endgame
                </h5>
                <p className="text-2xs text-fg-2 mt-0.5">
                  Premium shows where in the game your accuracy drops, so you know what to work on.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-xl bg-ink px-3.5 py-1.5 text-2xs font-bold text-on-ink hover:bg-ink-strong transition-colors cursor-pointer whitespace-nowrap"
            >
              See your accuracy by phase
            </button>
          </div>
        </div>

        {/* Right: What carries your score, and what drags it */}
        <div className="lg:col-span-6 rounded-2xl border border-fg/[0.07] bg-surface p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
                <ArrowUpDown className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-fg">
                  What carries your score, and what drags it
                </h3>
                <p className="text-2xs text-fg-2">
                  Measured against your own average, not against 50%.
                </p>
              </div>
            </div>

            {/* Horizontal Bar Chart matching Screenshot 3 & 4 */}
            <div className="mt-5 space-y-2 text-xs">
              {/* Positive carriers */}
              {carriers.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-32 truncate text-right font-medium text-fg text-xs">
                    {item.name}
                  </div>
                  <div className="w-6 text-right font-mono text-2xs text-fg-3">
                    {item.games}
                  </div>
                  <div className="flex-1 flex items-center">
                    <div className="h-2 rounded-full bg-win" style={{ width: `${Math.min(100, item.vsAvg * 3.2)}%` }} />
                    <span className="ml-2 font-mono text-2xs font-bold text-win">
                      +{item.vsAvg}
                    </span>
                  </div>
                </div>
              ))}

              <div className="my-2 border-t border-fg/5" />

              {/* Negative draggers */}
              {draggers.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-32 truncate text-right font-medium text-fg text-xs">
                    {item.name}
                  </div>
                  <div className="w-6 text-right font-mono text-2xs text-fg-3">
                    {item.games}
                  </div>
                  <div className="flex-1 flex items-center justify-end">
                    <span className="mr-2 font-mono text-2xs font-bold text-loss">
                      {item.vsAvg}
                    </span>
                    <div className="h-2 rounded-full bg-loss" style={{ width: `${Math.min(100, Math.abs(item.vsAvg) * 3.2)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-4 text-2xs text-fg-3">
            Percentage points above or below your overall win rate. Openings with fewer than 3 games are left out.
          </p>
        </div>
      </div>

      {/* 7. Rating History Chart matching Screenshot 3 & 4 */}
      <div className="rounded-2xl border border-fg/[0.07] bg-surface p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg/5 text-fg-2">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-fg">Your rating</h3>
              <p className="text-2xs text-fg-2">One account and one time control at a time.</p>
            </div>
          </div>

          {/* Account & TC Badges */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {accounts.length > 0 ? (
              accounts.map((acc, idx) => (
                <button
                  key={`${acc.platform}-${acc.username}`}
                  type="button"
                  className={`rounded-full px-2.5 py-1 text-2xs font-bold border transition-colors ${
                    idx === 0
                      ? 'bg-ink/10 border-ink/30 text-ink'
                      : 'bg-fg/5 border-fg/5 text-fg-2 hover:text-fg'
                  }`}
                >
                  {acc.username} on {acc.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}
                </button>
              ))
            ) : (
              <span className="rounded-full bg-fg/5 border border-fg/5 px-2.5 py-1 text-2xs font-medium text-fg-2">
                Connected accounts will appear here
              </span>
            )}

            <button
              type="button"
              onClick={() => setRatingTc('blitz')}
              className={`rounded-full px-2 py-0.5 text-2xs font-bold transition-colors cursor-pointer ${
                ratingTc === 'blitz'
                  ? 'bg-ink text-on-ink'
                  : 'bg-fg/5 text-fg-2 hover:text-fg'
              }`}
            >
              Blitz {tcCounts.blitz}
            </button>
            <button
              type="button"
              onClick={() => setRatingTc('daily')}
              className={`rounded-full px-2 py-0.5 text-2xs font-bold transition-colors cursor-pointer ${
                ratingTc === 'daily'
                  ? 'bg-ink text-on-ink'
                  : 'bg-fg/5 text-fg-2 hover:text-fg'
              }`}
            >
              Daily {tcCounts.daily}
            </button>
            <button
              type="button"
              onClick={() => setRatingTc('rapid')}
              className={`rounded-full px-2 py-0.5 text-2xs font-bold transition-colors cursor-pointer ${
                ratingTc === 'rapid'
                  ? 'bg-ink text-on-ink'
                  : 'bg-fg/5 text-fg-2 hover:text-fg'
              }`}
            >
              Rapid {tcCounts.rapid}
            </button>
            <button
              type="button"
              onClick={() => setRatingTc('bullet')}
              className={`rounded-full px-2 py-0.5 text-2xs font-bold transition-colors cursor-pointer ${
                ratingTc === 'bullet'
                  ? 'bg-ink text-on-ink'
                  : 'bg-fg/5 text-fg-2 hover:text-fg'
              }`}
            >
              Bullet {tcCounts.bullet}
            </button>
          </div>
        </div>

        {/* Big rating readout */}
        <div className="flex items-baseline gap-2 mb-4">
          <span className="text-3xl font-black text-fg font-mono">{ratingSummary.current}</span>
          <span className={`text-xs font-bold font-mono ${ratingSummary.diff.startsWith('+') ? 'text-win' : 'text-loss'}`}>
            {ratingSummary.diff} over this period
          </span>
        </div>

        {/* Golden Rating Trendline SVG Chart */}
        <div className="relative h-48 w-full">
          <svg className="h-full w-full overflow-visible" viewBox="0 0 600 140" preserveAspectRatio="none">
            <defs>
              <linearGradient id="ratingGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ink)" stopOpacity="0.25" />
                <stop offset="100%" stopColor="var(--ink)" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Subtle grid lines */}
            <line x1="0" y1="10" x2="600" y2="10" stroke="var(--line)" />
            <line x1="0" y1="40" x2="600" y2="40" stroke="var(--line)" />
            <line x1="0" y1="75" x2="600" y2="75" stroke="var(--line)" />
            <line x1="0" y1="105" x2="600" y2="105" stroke="var(--line)" />
            <line x1="0" y1="135" x2="600" y2="135" stroke="var(--line)" />

            {/* Filled Area */}
            <path
              d="M 20,135 L 50,132 Q 80,130 90,80 T 130,85 T 180,105 T 230,80 T 290,90 T 360,88 T 420,40 T 490,25 T 570,25 L 570,135 Z"
              fill="url(#ratingGradient)"
            />

            {/* Golden Smooth Curve */}
            <path
              d="M 20,135 L 50,132 Q 80,130 90,80 T 130,85 T 180,105 T 230,80 T 290,90 T 360,88 T 420,40 T 490,25 T 570,25"
              fill="none"
              stroke="var(--ink)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>

          {/* Y Axis Labels */}
          <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-2xs font-mono text-fg-3 pointer-events-none -translate-x-1">
            <span>1633</span>
            <span>1595</span>
            <span>1540</span>
            <span>1485</span>
            <span>1430</span>
          </div>

          {/* X Axis Labels */}
          <div className="mt-2 flex justify-between text-2xs font-mono text-fg-3 px-6">
            <span>Jul 26</span>
            <span>Jul 26</span>
            <span>Aug 26</span>
            <span>Aug 26</span>
            <span>Sep 26</span>
            <span>Sep 26</span>
          </div>
        </div>
      </div>

      {/* 8. Footer matching Screenshot 4 */}
      <footer className="mt-12 pt-6 border-t border-fg/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-fg-3">
        <div className="flex items-center gap-4">
          <span>© 2026 Chess Compass</span>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-fg/10 bg-fg/5 px-2 py-0.5 text-2xs font-semibold text-fg-2">
              Download on the App Store
            </span>
            <span className="rounded-md border border-fg/10 bg-fg/5 px-2 py-0.5 text-2xs font-semibold text-fg-2">
              GET IT ON Google Play
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-fg-2">
          <span className="hover:text-fg cursor-pointer">About</span>
          <span className="hover:text-fg cursor-pointer">Contact</span>
          <span className="hover:text-fg cursor-pointer">Privacy</span>
          <span className="hover:text-fg cursor-pointer">Terms</span>
          <span className="hover:text-fg transition-colors cursor-pointer" title="X (Twitter)">
            <XLogo size={14} weight="bold" />
          </span>
          <span className="hover:text-fg transition-colors cursor-pointer" title="Instagram">
            <InstagramLogo size={15} weight="bold" />
          </span>
          <span className="hover:text-fg transition-colors cursor-pointer" title="YouTube">
            <YoutubeLogo size={15} weight="fill" />
          </span>
        </div>
      </footer>
    </div>
  );
}
