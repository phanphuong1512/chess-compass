'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  Flame,
  Lightbulb,
  Flag,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Loader2,
  ScanSearch,
  Trophy,
  SlidersHorizontal,
} from 'lucide-react';
import ChessBoard from '@/components/study/ChessBoard';
import LiveEngineBar from '@/components/study/LiveEngineBar';
import { db } from '@/lib/db';
import {
  analyzeFullGameAsync,
  gameReviewMemoryCache,
  type GameReviewResult,
} from '@/lib/chess/gameReview';
import { analyzeMoveHeuristics } from '@/lib/chess/chessflareHeuristics';
import { playCheckSound, playErrorSound, playMoveSound } from '@/lib/chess/audio';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import type { ImportedGame } from '@/types/chess';

type CadenceFilter = 'all' | 'bullet' | 'blitz' | 'rapid' | 'classical';

interface BlunderDrillItem {
  id: string;
  source: 'personal' | 'curated';
  cadence: Exclude<CadenceFilter, 'all'>;
  white: string;
  black: string;
  fenBefore: string;
  turn: 'white' | 'black';
  moveNumber: number;
  playedSan: string;
  playedUci: string;
  bestSan: string;
  bestUci: string;
  classification: 'blunder' | 'mistake' | 'miss';
  evalDropPawns: number;
  opening?: string;
}

const CURATED_STARTER_DRILLS: BlunderDrillItem[] = [
  {
    id: 'curated-vienna-mate',
    source: 'curated',
    cadence: 'blitz',
    white: 'Sample Player',
    black: 'Opening Trap Drill',
    fenBefore: 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5',
    turn: 'white',
    moveNumber: 5,
    playedSan: 'Bxf7+',
    playedUci: 'c4f7',
    bestSan: 'Nxe4',
    bestUci: 'c3e4',
    classification: 'mistake',
    evalDropPawns: 1.8,
    opening: 'Vienna / Frankenstein-Dracula Fork Trick',
  },
  {
    id: 'curated-fried-liver-defense',
    source: 'curated',
    cadence: 'blitz',
    white: 'Club Player',
    black: 'Two Knights Trap',
    fenBefore: 'r1bqkb1r/ppp2ppp/2np1n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 5',
    turn: 'white',
    moveNumber: 5,
    playedSan: 'Ng5',
    playedUci: 'f3g5',
    bestSan: 'O-O',
    bestUci: 'e1g1',
    classification: 'mistake',
    evalDropPawns: 1.2,
    opening: 'Italian Game: Anti-Fried Liver',
  },
  {
    id: 'curated-scholars-punish',
    source: 'curated',
    cadence: 'rapid',
    white: 'Aggressive Attack',
    black: 'You',
    fenBefore: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
    turn: 'black',
    moveNumber: 3,
    playedSan: 'Nf6',
    playedUci: 'g8f6',
    bestSan: 'g6',
    bestUci: 'g7g6',
    classification: 'blunder',
    evalDropPawns: 6.5,
    opening: "Scholar's Mate Defense",
  },
  {
    id: 'curated-legal-trap',
    source: 'curated',
    cadence: 'blitz',
    white: 'You',
    black: 'Pinned Bishop',
    fenBefore: 'r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 2 5',
    turn: 'white',
    moveNumber: 5,
    playedSan: 'h3',
    playedUci: 'h2h3',
    bestSan: 'Nxe5',
    bestUci: 'f3e5',
    classification: 'miss',
    evalDropPawns: 3.1,
    opening: "Philidor / Légal's Mate Motif",
  },
  {
    id: 'curated-caro-smothered',
    source: 'curated',
    cadence: 'bullet',
    white: 'You',
    black: 'Caro-Kann Defense',
    fenBefore: 'r1bqkbnr/pp2pppp/2n5/3pN3/3P4/2N5/PPP2PPP/R1BQKB1R b KQkq - 1 5',
    turn: 'black',
    moveNumber: 5,
    playedSan: 'Qc7',
    playedUci: 'd8c7',
    bestSan: 'Nxe5',
    bestUci: 'c6e5',
    classification: 'mistake',
    evalDropPawns: 1.9,
    opening: 'Caro-Kann Two Knights',
  },
  {
    id: 'curated-qgd-elephant-trap',
    source: 'curated',
    cadence: 'classical',
    white: 'You',
    black: 'QGD Bait',
    fenBefore: 'r2qkbnr/ppp2ppp/2n5/3pP3/3P2b1/2N5/PP3PPP/R1BQKBNR w KQkq - 0 7',
    turn: 'white',
    moveNumber: 7,
    playedSan: 'Qxg4',
    playedUci: 'd1g4',
    bestSan: 'Be2',
    bestUci: 'f1e2',
    classification: 'blunder',
    evalDropPawns: 3.4,
    opening: "Queen's Gambit Tactical Alert",
  },
];

function inferCadenceFromTc(tc?: string): Exclude<CadenceFilter, 'all'> {
  const s = (tc || '').trim().toLowerCase();
  if (s === 'bullet' || s === 'blitz' || s === 'rapid' || s === 'classical') return s;
  const base = Number(s.split('+')[0]);
  if (!Number.isFinite(base) || base <= 0) return 'blitz';
  if (base < 180) return 'bullet';
  if (base < 600) return 'blitz';
  if (base < 1800) return 'rapid';
  return 'classical';
}

function extractBlundersFromReview(
  review: GameReviewResult,
  reviewId: string,
  userColor?: 'white' | 'black',
  meta?: { white?: string; black?: string; timeControl?: string }
): BlunderDrillItem[] {
  const items: BlunderDrillItem[] = [];
  const cadence = inferCadenceFromTc(meta?.timeControl);
  const white = meta?.white || 'White';
  const black = meta?.black || 'Black';

  for (const m of review.moves) {
    if (userColor && m.turn !== userColor) continue;
    if (
      m.classification !== 'blunder' &&
      m.classification !== 'mistake' &&
      m.classification !== 'miss'
    ) {
      continue;
    }
    if (!m.bestMove || m.bestMove.san === m.san) continue;

    items.push({
      id: `${reviewId}-${m.ply}`,
      source: 'personal',
      cadence,
      white,
      black,
      fenBefore: m.fenBefore,
      turn: m.turn,
      moveNumber: Math.ceil(m.ply / 2),
      playedSan: m.san,
      playedUci: `${m.from}${m.to}`,
      bestSan: m.bestMove.san,
      bestUci: `${m.bestMove.from}${m.bestMove.to}`,
      classification: m.classification,
      evalDropPawns: Number((m.centipawnLoss / 100).toFixed(1)),
    });
  }

  return items;
}

export default function BlunderReviewView() {
  const [personalDrills, setPersonalDrills] = useState<BlunderDrillItem[]>([]);
  const [cadenceFilter, setCadenceFilter] = useState<CadenceFilter>('all');
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'asking' | 'wrong' | 'hinted' | 'solved' | 'solution'>('asking');
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());
  const [loadingDb, setLoadingDb] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState<string | null>(null);

  const loadStoredBlunders = useCallback(async () => {
    setLoadingDb(true);
    try {
      const collected: BlunderDrillItem[] = [];
      const seenIds = new Set<string>();

      let gameMap = new Map<string, ImportedGame>();
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('cc_imported_games');
          if (raw) {
            const list = JSON.parse(raw) as ImportedGame[];
            for (const g of list) gameMap.set(g.id, g);
          }
        } catch {}
      }

      // 1. In-memory cached reviews
      for (const [key, review] of gameReviewMemoryCache.entries()) {
        const rawGameId = key.includes(':') ? key.split(':').slice(1).join(':') : key;
        const gm = gameMap.get(rawGameId);
        for (const item of extractBlundersFromReview(review, key, undefined, gm)) {
          if (!seenIds.has(item.id)) {
            seenIds.add(item.id);
            collected.push(item);
          }
        }
      }

      // 2. IndexedDB stored reviews
      try {
        const stored = await db.gameReviews.toArray();
        for (const record of stored) {
          if (record.result) {
            const parsed = record.result as GameReviewResult;
            const gm = gameMap.get(record.gameId);
            for (const item of extractBlundersFromReview(
              parsed,
              record.id,
              record.userColor,
              gm
            )) {
              if (!seenIds.has(item.id)) {
                seenIds.add(item.id);
                collected.push(item);
              }
            }
          }
        }
      } catch {}

      setPersonalDrills(collected);
    } finally {
      setLoadingDb(false);
    }
  }, []);

  useEffect(() => {
    loadStoredBlunders();
  }, [loadStoredBlunders]);

  const handleScanSyncedGames = async () => {
    if (typeof window === 'undefined') return;
    setScanning(true);
    setScanMsg(null);
    try {
      const raw = localStorage.getItem('cc_imported_games');
      const games = raw ? (JSON.parse(raw) as ImportedGame[]) : [];
      if (!Array.isArray(games) || games.length === 0) {
        setScanMsg('No synced games found. Sync Chess.com or Lichess games in the Games tab first.');
        return;
      }

      const targetGames = games.slice(0, 3);
      for (let i = 0; i < targetGames.length; i++) {
        const g = targetGames[i];
        setScanMsg(`Scanning game ${i + 1}/${targetGames.length} (${g.white} vs ${g.black}) with SF 19 NNUE...`);
        await analyzeFullGameAsync(g, 'white');
      }
      await loadStoredBlunders();
      setIndex(0);
      setPhase('asking');
      setScanMsg(`Scanned ${targetGames.length} recent games with Stockfish 19 NNUE!`);
    } catch {
      setScanMsg('Failed to scan games. Try opening Game Review in the Games tab.');
    } finally {
      setScanning(false);
    }
  };

  const allDrills =
    personalDrills.length > 0 ? personalDrills : CURATED_STARTER_DRILLS;

  const cadenceCounts = useMemo(() => {
    const counts: Record<CadenceFilter, number> = {
      all: allDrills.length,
      bullet: 0,
      blitz: 0,
      rapid: 0,
      classical: 0,
    };
    for (const d of allDrills) counts[d.cadence]++;
    return counts;
  }, [allDrills]);

  const visibleDrills = useMemo(() => {
    if (cadenceFilter === 'all') return allDrills;
    return allDrills.filter((d) => d.cadence === cadenceFilter);
  }, [allDrills, cadenceFilter]);

  const safeIdx = visibleDrills.length > 0 ? index % visibleDrills.length : 0;
  const active = visibleDrills[safeIdx] ?? null;

  const heuristicExplanation = useMemo(() => {
    if (!active) return null;
    return analyzeMoveHeuristics({
      fen: active.fenBefore,
      sanOrUci: active.bestSan,
      rankIndex: 0,
      cpFromSide: 120,
      bestCpFromSide: 120,
    });
  }, [active]);

  const boardArrows = useMemo(() => {
    if (!active) return [];
    if (phase === 'solved' || phase === 'solution') {
      return [
        {
          from: active.bestUci.slice(0, 2),
          to: active.bestUci.slice(2, 4),
          color: '#10B981',
        },
      ];
    }
    if (phase === 'asking' || phase === 'wrong') {
      return [
        {
          from: active.playedUci.slice(0, 2),
          to: active.playedUci.slice(2, 4),
          color: '#EF4444',
        },
      ];
    }
    return [];
  }, [active, phase]);

  const handleBoardMove = (move: {
    from: string;
    to: string;
    san: string;
    promotion?: string;
  }) => {
    if (!active || phase === 'solved' || phase === 'solution') return;
    const uci = `${move.from}${move.to}${move.promotion || ''}`;
    if (move.san === active.bestSan || uci.slice(0, 4) === active.bestUci.slice(0, 4)) {
      playCheckSound();
      setPhase('solved');
      setSolvedIds((prev) => new Set(prev).add(active.id));
    } else {
      playErrorSound();
      setPhase('wrong');
    }
  };

  const handleNext = () => {
    if (visibleDrills.length === 0) return;
    playMoveSound();
    setIndex((prev) => (prev + 1) % visibleDrills.length);
    setPhase('asking');
  };

  const solvedCount = visibleDrills.filter((d) => solvedIds.has(d.id)).length;
  const progressPct =
    visibleDrills.length > 0
      ? Math.round((solvedCount / visibleDrills.length) * 100)
      : 0;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5 text-white">
      {/* Top Bar: Title, Personal vs Curated Indicator, Cadence Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 border border-rose-500/35 text-rose-400 shrink-0">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold text-white">Blunder Review</h1>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                  personalDrills.length > 0
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : 'bg-amber-400/15 border-amber-400/35 text-amber-300'
                }`}
              >
                {personalDrills.length > 0
                  ? `${personalDrills.length} Personal Blunders`
                  : 'Starter Drills'}
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Practice fixing your real game blunders and critical missed tactics.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Cadence Filter Pills (ChessFlare BlunderReviewPage) */}
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#141B29] p-1">
            {(['all', 'bullet', 'blitz', 'rapid', 'classical'] as CadenceFilter[]).map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  disabled={c !== 'all' && cadenceCounts[c] === 0}
                  onClick={() => {
                    setCadenceFilter(c);
                    setIndex(0);
                    setPhase('asking');
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none ${
                    cadenceFilter === c
                      ? 'bg-amber-400 text-stone-950'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {c} ({cadenceCounts[c]})
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={handleScanSyncedGames}
            disabled={scanning}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-bold text-emerald-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            {scanning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ScanSearch className="h-3.5 w-3.5" />
            )}
            <span>{scanning ? 'Scanning...' : 'Scan Synced Games'}</span>
          </button>
        </div>
      </div>

      {scanMsg && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs font-semibold text-amber-200">
          {scanMsg}
        </div>
      )}

      {loadingDb ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
          <span>Loading your blunder queue...</span>
        </div>
      ) : active ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,520px)_1fr] gap-6 items-start">
          {/* Left: Board */}
          <div className="rounded-2xl border border-white/10 bg-[#141B29] p-3 sm:p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-2.5 px-1 text-xs">
              <span className="font-bold text-gray-200">
                Move {active.moveNumber} · {active.turn === 'white' ? 'White to play' : 'Black to play'}
              </span>
              <span className="font-mono text-gray-400 capitalize">{active.cadence}</span>
            </div>

            <div className="aspect-square rounded-xl overflow-hidden border border-white/10">
              <ChessBoard
                fen={active.fenBefore}
                orientation={active.turn}
                interactive={phase === 'asking' || phase === 'wrong' || phase === 'hinted'}
                onMove={handleBoardMove}
                arrows={boardArrows}
                correctSquares={
                  phase === 'solved' || phase === 'solution'
                    ? [
                        active.bestUci.slice(0, 2) as Square,
                        active.bestUci.slice(2, 4) as Square,
                      ]
                    : null
                }
                incorrectSquares={
                  phase === 'wrong'
                    ? [
                        active.playedUci.slice(0, 2) as Square,
                        active.playedUci.slice(2, 4) as Square,
                      ]
                    : null
                }
                alternativeSquares={
                  phase === 'hinted'
                    ? [
                        active.bestUci.slice(0, 2) as Square,
                        active.bestUci.slice(0, 2) as Square,
                      ]
                    : null
                }
              />
            </div>
          </div>

          {/* Right: Progress + Coaching Feedback + Actions + SF19 Live Bar */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#141B29] p-4 sm:p-5 space-y-4">
              {/* Session Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-300">
                    Blunder {safeIdx + 1} of {visibleDrills.length}
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {solvedCount}/{visibleDrills.length} fixed ({progressPct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                    style={{ width: `${Math.max(4, progressPct)}%` }}
                  />
                </div>
              </div>

              {/* Game Card */}
              <div className="rounded-xl border border-white/10 bg-[#0B0F17] p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {active.white} vs {active.black}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    {active.opening || 'Critical Game Position'} · Played{' '}
                    <span className="font-mono font-bold text-rose-400">
                      {active.playedSan}
                    </span>
                  </p>
                </div>
                <ClassificationIcon classification={active.classification} size={26} />
              </div>

              {/* Status Banner */}
              {phase === 'asking' || phase === 'hinted' ? (
                <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3.5 space-y-1">
                  <p className="text-sm font-extrabold text-amber-300">
                    Find the best move instead of {active.playedSan}
                  </p>
                  <p className="text-xs text-gray-300">
                    {phase === 'hinted'
                      ? `Hint: Look at moving the piece on ${active.bestUci.slice(0, 2).toUpperCase()}.`
                      : `Red arrow shows the ${active.classification} played in the game. Find the strongest continuation.`}
                  </p>
                </div>
              ) : phase === 'wrong' ? (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 flex items-start gap-2.5">
                  <XCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-extrabold text-rose-300">Not quite!</p>
                    <p className="text-xs text-gray-300">
                      That misses the cleanest tactical idea. Retry or reveal a hint.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-sm">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span>
                      {phase === 'solved' ? 'Correct!' : 'Solution:'}{' '}
                      <span className="font-mono text-white">{active.bestSan}</span>
                    </span>
                  </div>
                  {heuristicExplanation && (
                    <p className="text-xs text-gray-200 leading-relaxed">
                      <strong>{heuristicExplanation.insightTitle}:</strong>{' '}
                      {heuristicExplanation.coachDescription}
                    </p>
                  )}
                </div>
              )}

              {/* Controls Row */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {phase !== 'solved' && phase !== 'solution' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setPhase('hinted')}
                      disabled={phase === 'hinted'}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-40 py-2.5 text-xs font-bold text-gray-200 cursor-pointer"
                    >
                      <Lightbulb className="h-4 w-4 text-amber-400" />
                      <span>Hint</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhase('solution')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-bold text-gray-200 cursor-pointer"
                    >
                      <Flag className="h-4 w-4 text-rose-400" />
                      <span>Solution</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 py-2.5 text-xs font-bold text-white cursor-pointer"
                    >
                      <span>Skip</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setPhase('asking')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-bold text-gray-200 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2.5 text-xs font-extrabold text-stone-950 transition-colors cursor-pointer"
                    >
                      <span>Next Blunder</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Live Stockfish 19 NNUE Inspection (auto-enabled after solving) */}
            <LiveEngineBar
              fen={active.fenBefore}
              orientation={active.turn}
              defaultEnabled={false}
              defaultShowLines={true}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
