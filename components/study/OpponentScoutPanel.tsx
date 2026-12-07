'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Chess } from 'chess.js';
import {
  UserSearch,
  Search,
  RefreshCw,
  Trash2,
  Plus,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  GitBranch,
  BarChart2,
  History,
  ListChecks,
  Loader2,
  Sparkles,
  X,
  Crosshair,
  Maximize2,
} from 'lucide-react';
import type { ChessColor } from '@/types/chess';
import { RepertoireDAG, fenToNodeId } from '@/lib/chess/dag';
import {
  fetchAndIndexOpponent,
  getOpponentMovesAtFen,
  getOpponentContinuationFromFen,
  summarizeOpponentProfile,
  loadSavedOpponents,
  persistSavedOpponent,
  removeSavedOpponent,
  opponentKey,
  normalizeFen4,
  type OpponentPlatform,
  type OpponentCadence,
  type SavedOpponent,
  type IndexedOpponentSample,
  type OpponentMoveStat,
} from '@/lib/chess/opponentScout';
import { ChessPawnIcon } from '@/components/icons/ChessPieceIcons';
import { buildDossier } from '@/lib/chess/dossier';
import { evalsFromPositions, planEngineScan } from '@/lib/chess/dossier/engineScan';
import type { OpponentGameSummary, PlyEval, FetchOpponentOptions } from '@/lib/chess/opponentScout';
import OpponentDossierModal, { PlanList } from '@/components/study/OpponentDossierModal';

interface OpponentScoutPanelProps {
  currentFen: string;
  repertoireId: string;
  repertoireColor: ChessColor;
  dag: RepertoireDAG;
  sample: IndexedOpponentSample | null;
  onSampleLoaded: (sample: IndexedOpponentSample | null) => void;
  onPlayMove: (san: string) => void;
  onBatchAddMoves: (
    moves: Array<{ fromFen: string; toFen: string; san: string; uci: string }>
  ) => Promise<void>;
  onHoverMove?: (uci: string | null) => void;
}

type SampleDepth = 'quick' | 'deep' | 'max';

const DEPTHS: Array<{ id: SampleDepth; label: string; lichess: number; chesscom: number }> = [
  { id: 'quick', label: 'Quick', lichess: 100, chesscom: 3 },
  { id: 'deep', label: 'Deep', lichess: 300, chesscom: 6 },
  { id: 'max', label: 'Max', lichess: 1000, chesscom: 12 },
];

const SCAN_GAMES = 10;
const SCAN_PLIES = 50;
const MY_NAMES_KEY = 'cc_dossier_my_names_v1';

function loadMyName(platform: OpponentPlatform): string {
  if (typeof window === 'undefined') return '';
  try {
    const saved = JSON.parse(localStorage.getItem(MY_NAMES_KEY) || '{}') as Record<string, unknown>;
    if (typeof saved[platform] === 'string') return saved[platform] as string;
    const accounts = JSON.parse(localStorage.getItem('cc_connected_accounts') || '[]') as unknown;
    if (Array.isArray(accounts)) {
      const hit = accounts.find(
        (a): a is { platform: string; username: string } =>
          !!a && typeof a === 'object' && (a as { platform?: unknown }).platform === platform &&
          typeof (a as { username?: unknown }).username === 'string'
      );
      if (hit) return hit.username;
    }
  } catch {}
  return '';
}

function saveMyName(platform: OpponentPlatform, name: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(MY_NAMES_KEY) || '{}') as Record<string, string>;
    saved[platform] = name;
    localStorage.setItem(MY_NAMES_KEY, JSON.stringify(saved));
  } catch {}
}

const CADENCES: Array<{ id: OpponentCadence; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'bullet', label: 'Bullet' },
  { id: 'blitz', label: 'Blitz' },
  { id: 'rapid', label: 'Rapid' },
  { id: 'classical', label: 'Classical' },
];

export default function OpponentScoutPanel({
  currentFen,
  repertoireId,
  repertoireColor,
  dag,
  sample,
  onSampleLoaded,
  onPlayMove,
  onBatchAddMoves,
  onHoverMove,
}: OpponentScoutPanelProps) {
  const [savedOpponents, setSavedOpponents] = useState<SavedOpponent[]>([]);
  const [platform, setPlatform] = useState<OpponentPlatform>('chesscom');
  const [cadence, setCadence] = useState<OpponentCadence>('blitz');
  const [username, setUsername] = useState('');
  const [userSide, setUserSide] = useState<'w' | 'b'>(repertoireColor === 'black' ? 'b' : 'w');
  const [showSearchForm, setShowSearchForm] = useState(!sample);

  const [subTab, setSubTab] = useState<'moves' | 'profile' | 'games' | 'dossier'>('moves');
  const [depth, setDepth] = useState<SampleDepth>('quick');
  const [evalOverrides, setEvalOverrides] = useState<Map<string, Array<PlyEval | null>>>(new Map());
  const [showDossier, setShowDossier] = useState(false);
  const [myName, setMyName] = useState('');
  const [scanProgress, setScanProgress] = useState<{ done: number; total: number } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [gameFilter, setGameFilter] = useState<
    | { kind: 'move'; san: string; gameIds: Set<string> }
    | { kind: 'opening'; name: string }
    | null
  >(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  useEffect(() => {
    setSavedOpponents(loadSavedOpponents());
  }, []);

  useEffect(() => {
    setUserSide(repertoireColor === 'black' ? 'b' : 'w');
  }, [repertoireColor]);

  const opponentSide: 'w' | 'b' = userSide === 'w' ? 'b' : 'w';

  const runScout = async (
    targetPlatform: OpponentPlatform,
    targetUsername: string,
    targetCadence: OpponentCadence
  ) => {
    const clean = targetUsername.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    setGameFilter(null);
    try {
      const preset = DEPTHS.find((d) => d.id === depth) ?? DEPTHS[0];
      const fetchOptions: FetchOpponentOptions =
        targetPlatform === 'lichess' ? { maxGames: preset.lichess } : { months: preset.chesscom };
      const indexed = await fetchAndIndexOpponent(targetPlatform, clean, targetCadence, fetchOptions);
      setEvalOverrides(new Map());
      const updated = persistSavedOpponent(indexed.opponent);
      setSavedOpponents(updated);
      onSampleLoaded(indexed);
      setShowSearchForm(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not fetch opponent games.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runScout(platform, username, cadence);
  };

  const handlePresetTry = (p: OpponentPlatform, u: string, c: OpponentCadence) => {
    setPlatform(p);
    setUsername(u);
    setCadence(c);
    runScout(p, u, c);
  };

  const handleRemoveSaved = (entry: SavedOpponent) => {
    const next = removeSavedOpponent(entry);
    setSavedOpponents(next);
    if (sample && opponentKey(sample.opponent) === opponentKey(entry)) {
      onSampleLoaded(null);
      setShowSearchForm(true);
    }
  };

  const samplePlatform = sample?.opponent.platform;
  useEffect(() => {
    if (samplePlatform) setMyName(loadMyName(samplePlatform));
  }, [samplePlatform]);

  const dossierGames = useMemo((): OpponentGameSummary[] => {
    if (!sample) return [];
    if (evalOverrides.size === 0) return sample.games;
    return sample.games.map((g) => (evalOverrides.has(g.id) ? { ...g, evals: evalOverrides.get(g.id) } : g));
  }, [sample, evalOverrides]);

  const dossier = useMemo(() => {
    if (!sample || dossierGames.length === 0) return null;
    return buildDossier(
      dossierGames,
      { username: sample.opponent.username, platform: sample.opponent.platform, latestRating: sample.opponent.rating },
      { userName: myName }
    );
  }, [sample, dossierGames, myName]);

  const handleMyNameChange = (name: string) => {
    setMyName(name);
    if (samplePlatform) saveMyName(samplePlatform, name);
  };

  const runEngineScan = async () => {
    if (!sample || scanProgress) return;
    setScanError(null);
    const plan = planEngineScan(dossierGames, SCAN_GAMES, SCAN_PLIES);
    if (plan.fens.length === 0) return;
    setScanProgress({ done: 0, total: plan.fens.length });
    try {
      const { evaluateBatchWithStockfish } = await import('@/lib/chess/stockfish');
      const results = await evaluateBatchWithStockfish(plan.fens, (done, total) => setScanProgress({ done, total }));
      setEvalOverrides((prev) => {
        const next = new Map(prev);
        for (const id of plan.gameIds) {
          const game = sample.games.find((g) => g.id === id);
          if (!game) continue;
          next.set(id, evalsFromPositions(game, (fen) => results.get(fen), SCAN_PLIES));
        }
        return next;
      });
    } catch {
      setScanError('Engine scan failed. Try again in a moment.');
    } finally {
      setScanProgress(null);
    }
  };

  const currentNodeId = fenToNodeId(currentFen);

  const movesAtPosition = useMemo((): OpponentMoveStat[] => {
    return getOpponentMovesAtFen(sample, currentFen, opponentSide);
  }, [sample, currentFen, opponentSide]);

  const profileSummary = useMemo(() => {
    if (!sample) return null;
    return summarizeOpponentProfile(sample, opponentSide);
  }, [sample, opponentSide]);

  const filteredGames = useMemo(() => {
    if (!sample) return [];
    const sideGames = sample.games.filter((g) => g.side === opponentSide);
    if (!gameFilter) return sideGames;
    if (gameFilter.kind === 'move') {
      return sideGames.filter((g) => gameFilter.gameIds.has(g.id));
    }
    return sideGames.filter((g) => (g.opening || 'Other Opening') === gameFilter.name);
  }, [sample, opponentSide, gameFilter]);

  // Check if position turn matches opponent side
  const isOpponentTurnNow = useMemo(() => {
    try {
      return new Chess(currentFen).turn() === opponentSide;
    } catch {
      return false;
    }
  }, [currentFen, opponentSide]);

  const handleAddContinuation = async (
    moves: Array<{ fromFen: string; toFen: string; san: string; uci: string }>,
    label: string
  ) => {
    if (moves.length === 0) return;
    await onBatchAddMoves(moves);
    setAddedFeedback(`Added ${moves.length} moves (${label}) to repertoire`);
    setTimeout(() => setAddedFeedback(null), 3000);
  };

  return (
    <div className="flex flex-col gap-3 text-white">
      {/* Header & Active Opponent Selector */}
      {sample && !showSearchForm ? (
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400/20 text-amber-300 font-black text-[11px] uppercase shrink-0">
                {sample.opponent.platform === 'chesscom' ? 'CC' : 'LI'}
              </span>
              <span className="font-extrabold text-sm text-white truncate">
                {sample.opponent.username}
              </span>
              {sample.opponent.rating && (
                <span className="rounded bg-white/10 px-1.5 py-0.2 text-[10px] font-mono text-gray-300">
                  {sample.opponent.rating}
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {sample.games.length} games · {sample.cadence} · Scouting{' '}
              <strong className="text-gray-200">
                {opponentSide === 'w' ? 'White' : 'Black'}
              </strong>{' '}
              moves
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                runScout(
                  sample.opponent.platform,
                  sample.opponent.username,
                  sample.cadence
                )
              }
              disabled={loading}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-colors cursor-pointer"
              title="Refresh games"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setShowSearchForm(true)}
              className="rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-2 py-1 text-[11px] font-semibold text-gray-200 cursor-pointer"
            >
              Change
            </button>
          </div>
        </div>
      ) : null}

      {/* Saved Opponents Quick Pills */}
      {savedOpponents.length > 0 && showSearchForm && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-0.5">
            Recent Opponents
          </p>
          <div className="flex flex-wrap gap-1.5">
            {savedOpponents.map((item) => (
              <div
                key={opponentKey(item)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 pl-2 pr-1 py-1 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPlatform(item.platform);
                    setUsername(item.username);
                    setCadence(item.cadence);
                    runScout(item.platform, item.username, item.cadence);
                  }}
                  className="font-semibold text-gray-200 hover:text-amber-300 cursor-pointer flex items-center gap-1"
                >
                  <span className="text-[10px] uppercase text-gray-400">
                    {item.platform === 'chesscom' ? 'CC' : 'LI'}
                  </span>
                  <span>{item.username}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveSaved(item)}
                  className="p-0.5 rounded hover:bg-rose-500/20 text-gray-500 hover:text-rose-300 cursor-pointer"
                  aria-label="Remove saved opponent"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Form (ChessFlare OpponentPanel pattern) */}
      {(showSearchForm || !sample) && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-white/10 bg-[#0B0F17]/90 p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserSearch className="h-4 w-4 text-amber-400 shrink-0" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Prepare Against Opponent
              </span>
            </div>
            {sample && (
              <button
                type="button"
                onClick={() => setShowSearchForm(false)}
                className="text-[11px] text-gray-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          {/* Platform & Cadence */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                Platform
              </label>
              <div className="grid grid-cols-2 rounded-lg bg-[#141B29] border border-white/10 p-0.5">
                {(['chesscom', 'lichess'] as OpponentPlatform[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`rounded-md py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      platform === p
                        ? 'bg-amber-400 text-stone-950'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {p === 'chesscom' ? 'Chess.com' : 'Lichess'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                Time Control
              </label>
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as OpponentCadence)}
                className="w-full rounded-lg border border-white/10 bg-[#141B29] px-2 py-1.5 text-xs font-semibold text-gray-200 outline-none focus:border-amber-400 cursor-pointer"
              >
                {CADENCES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sample size */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
              Sample size
            </label>
            <div className="grid grid-cols-3 rounded-lg bg-[#141B29] border border-white/10 p-0.5">
              {DEPTHS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDepth(d.id)}
                  className={`rounded-md py-1 text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                    depth === d.id ? 'bg-amber-400 text-stone-950' : 'text-gray-400 hover:text-white'
                  }`}
                  title={platform === 'lichess' ? `${d.lichess} games` : `${d.chesscom} months of games`}
                >
                  {d.label} · {platform === 'lichess' ? `${d.lichess}` : `${d.chesscom}mo`}
                </button>
              ))}
            </div>
          </div>

          {/* Username Input */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={
                platform === 'chesscom'
                  ? 'Chess.com username (e.g. Hikaru)'
                  : 'Lichess username (e.g. DrNykterstein)'
              }
              className="w-full rounded-lg border border-white/10 bg-[#141B29] pl-8 pr-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-amber-400"
            />
          </div>

          {/* Side Selector */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { side: 'w' as const, label: 'I play White', color: 'white' as const },
              { side: 'b' as const, label: 'I play Black', color: 'black' as const },
            ].map((opt) => (
              <button
                key={opt.side}
                type="button"
                onClick={() => setUserSide(opt.side)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  userSide === opt.side
                    ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                <ChessPawnIcon color={opt.color} size={14} />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading || !username.trim()}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 py-2 text-xs font-extrabold text-stone-950 transition-colors cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>{loading ? 'Indexing games...' : 'Scout Opponent'}</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handlePresetTry('chesscom', 'Hikaru', 'blitz')}
              className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-2.5 py-2 text-[11px] font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              title="Quick demo with Hikaru's Chess.com blitz games"
            >
              Try Hikaru
            </button>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-2 text-xs text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </form>
      )}

      {addedFeedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{addedFeedback}</span>
        </div>
      )}

      {/* Results Sub-Tabs: Moves | Profile | Games */}
      {sample && (
        <>
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-[#0B0F17] p-1">
            {[
              { id: 'dossier' as const, label: 'Dossier', icon: Crosshair },
              { id: 'moves' as const, label: 'Moves', icon: ListChecks },
              { id: 'profile' as const, label: 'Profile', icon: BarChart2 },
              { id: 'games' as const, label: `Games`, icon: History },
            ].map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`flex min-w-0 items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* 0. DOSSIER TAB */}
          {subTab === 'dossier' && (
            <div className="rounded-xl border border-white/10 bg-[#0B0F17]/80 p-3 space-y-3">
              {!dossier ? (
                <p className="text-xs text-gray-400">No games to analyse.</p>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-white">How to beat {dossier.username}</p>
                      <p className="font-mono text-[10px] tabular-nums text-gray-500">
                        {dossier.overall.games} games · score {dossier.overall.score}%
                        {dossier.predictability.score !== null ? ` · predictability ${dossier.predictability.score}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDossier(true)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-[11px] font-bold text-stone-950 hover:bg-amber-300 cursor-pointer"
                    >
                      <Maximize2 className="h-3 w-3" />
                      Full dossier
                    </button>
                  </div>
                  {dossier.plan.length === 0 ? (
                    <p className="text-xs text-gray-500">Not enough games for confident advice. Try a bigger sample.</p>
                  ) : (
                    <PlanList items={dossier.plan.slice(0, 5)} />
                  )}
                  {scanError && <p className="text-[11px] text-rose-300">{scanError}</p>}
                </>
              )}
            </div>
          )}

          {/* 1. MOVES TAB */}
          {subTab === 'moves' && (
            <div className="rounded-xl border border-white/10 bg-[#0B0F17]/80 overflow-hidden">
              {!isOpponentTurnNow ? (
                <div className="p-4 text-center space-y-1">
                  <p className="text-xs font-semibold text-gray-300">
                    It is currently your turn ({userSide === 'w' ? 'White' : 'Black'}).
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Play a move or switch side to see {sample.opponent.username}&apos;s responses here.
                  </p>
                </div>
              ) : movesAtPosition.length === 0 ? (
                <div className="p-4 text-center space-y-1">
                  <p className="text-xs font-semibold text-gray-300">
                    No games found for {sample.opponent.username} in this position.
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Try stepping back or checking the Profile tab for their main openings.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  <div className="grid grid-cols-12 gap-1 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-white/[0.02]">
                    <div className="col-span-4">Move</div>
                    <div className="col-span-3 text-right">Played</div>
                    <div className="col-span-5 text-right">Score / Prep</div>
                  </div>
                  {movesAtPosition.map((m) => {
                    const edgeInRep = dag
                      .getEdgesFrom(currentNodeId, repertoireId)
                      .find((e) => e.san === m.san);
                    const hasReply = edgeInRep
                      ? dag.getEdgesFrom(edgeInRep.toNodeId, repertoireId).length > 0
                      : false;

                    return (
                      <div
                        key={m.san}
                        onMouseEnter={() => onHoverMove?.(m.uci)}
                        onMouseLeave={() => onHoverMove?.(null)}
                        onClick={() => {
                          onHoverMove?.(null);
                          onPlayMove(m.san);
                        }}
                        className="grid grid-cols-12 gap-1 items-center px-3 py-2 text-xs hover:bg-white/[0.05] transition-colors cursor-pointer"
                      >
                        <div className="col-span-4 flex items-center gap-1.5">
                          <span className="font-mono font-extrabold text-white">
                            {m.san}
                          </span>
                          {hasReply ? (
                            <span className="rounded bg-emerald-500/20 border border-emerald-500/30 px-1 py-0.2 text-[9px] font-bold text-emerald-300">
                              Ready
                            </span>
                          ) : (
                            <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1 py-0.2 text-[9px] font-bold text-amber-300">
                              Gap
                            </span>
                          )}
                        </div>

                        <div className="col-span-3 text-right font-mono text-[11px] text-gray-200">
                          {Math.round(m.sharePct)}%{' '}
                          <span className="text-gray-500">({m.count})</span>
                        </div>

                        <div className="col-span-5 flex items-center justify-end gap-1.5">
                          <div className="w-16 h-1.5 rounded-full overflow-hidden flex bg-white/10">
                            <div
                              className="bg-emerald-400 h-full"
                              style={{ width: `${m.winPct}%` }}
                            />
                            <div
                              className="bg-gray-400 h-full"
                              style={{ width: `${m.drawPct}%` }}
                            />
                            <div
                              className="bg-rose-500 h-full"
                              style={{ width: `${m.lossPct}%` }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGameFilter({
                                kind: 'move',
                                san: m.san,
                                gameIds: new Set(m.matches.map((x) => x.gameId)),
                              });
                              setSubTab('games');
                            }}
                            className="text-[10px] font-semibold text-amber-300 hover:underline cursor-pointer"
                          >
                            Games
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. PROFILE TAB */}
          {subTab === 'profile' && profileSummary && (
            <div className="space-y-3">
              {/* W/D/L Summary */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-white/10 bg-[#0B0F17]/80 p-2.5 text-center">
                  <span className="block text-[10px] uppercase font-bold text-gray-400">
                    Wins
                  </span>
                  <span className="text-base font-black text-emerald-400 tabular-nums">
                    {profileSummary.results.win}
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B0F17]/80 p-2.5 text-center">
                  <span className="block text-[10px] uppercase font-bold text-gray-400">
                    Draws
                  </span>
                  <span className="text-base font-black text-gray-300 tabular-nums">
                    {profileSummary.results.draw}
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B0F17]/80 p-2.5 text-center">
                  <span className="block text-[10px] uppercase font-bold text-gray-400">
                    Losses
                  </span>
                  <span className="text-base font-black text-rose-400 tabular-nums">
                    {profileSummary.results.loss}
                  </span>
                </div>
              </div>

              {/* Top Openings List */}
              <div className="rounded-xl border border-white/10 bg-[#0B0F17]/80 p-3 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Most Played Openings ({opponentSide === 'w' ? 'White' : 'Black'})
                </p>
                {profileSummary.openings.length === 0 ? (
                  <p className="text-xs text-gray-500">No opening data recorded.</p>
                ) : (
                  <div className="space-y-1.5">
                    {profileSummary.openings.map((op) => (
                      <button
                        key={op.name}
                        type="button"
                        onClick={() => {
                          setGameFilter({ kind: 'opening', name: op.name });
                          setSubTab('games');
                        }}
                        className="w-full flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-semibold text-gray-200 truncate">
                          {op.name}
                        </span>
                        <span className="text-[11px] font-mono text-gray-400 shrink-0">
                          {op.count}g ·{' '}
                          <span className="text-amber-300">{op.winRate}% W</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. GAMES TAB */}
          {subTab === 'games' && (
            <div className="space-y-2">
              {gameFilter && (
                <div className="flex items-center justify-between rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-xs">
                  <span className="text-amber-200 font-semibold truncate">
                    Filtered:{' '}
                    {gameFilter.kind === 'move' ? gameFilter.san : gameFilter.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGameFilter(null)}
                    className="text-amber-300 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="rounded-xl border border-white/10 bg-[#0B0F17]/80 divide-y divide-white/[0.06] max-h-[340px] overflow-y-auto">
                {filteredGames.length === 0 ? (
                  <p className="p-4 text-xs text-gray-500 text-center">
                    No matching games for this side/filter.
                  </p>
                ) : (
                  filteredGames.slice(0, 25).map((g) => {
                    const contFromHere = getOpponentContinuationFromFen(g, currentFen, 10);
                    const importMoves =
                      contFromHere.length > 0
                        ? contFromHere
                        : g.moves.slice(0, 10).map((m) => ({
                            fromFen: m.beforeFen,
                            toFen: m.afterFen,
                            san: m.san,
                            uci: m.uci,
                          }));

                    return (
                      <div
                        key={g.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-white/[0.03]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex h-4 w-4 items-center justify-center rounded text-[9px] font-black shrink-0 ${
                                g.result === 'win'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : g.result === 'loss'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-gray-500/20 text-gray-300'
                              }`}
                            >
                              {g.result === 'win' ? 'W' : g.result === 'loss' ? 'L' : 'D'}
                            </span>
                            <span className="font-bold text-gray-100 truncate">
                              vs {g.otherPlayer}
                            </span>
                            {g.rating && (
                              <span className="text-[10px] font-mono text-gray-500">
                                ({g.rating})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-400 truncate mt-0.5">
                            {g.playedAt}
                            {g.opening ? ` · ${g.opening}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {importMoves.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleAddContinuation(importMoves, `vs ${g.otherPlayer}`)
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 px-2 py-1 text-[10px] font-bold text-amber-300 cursor-pointer"
                              title={
                                contFromHere.length > 0
                                  ? 'Add opponent continuation from current board position'
                                  : 'Add game opening moves to repertoire'
                              }
                            >
                              <GitBranch className="h-3 w-3" />
                              <span>+ Line</span>
                            </button>
                          )}
                          {g.url && (
                            <a
                              href={g.url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white"
                              title="Open original game"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </>
      )}

      {showDossier && dossier && (
        <OpponentDossierModal
          dossier={dossier}
          repertoireColor={repertoireColor}
          userName={myName}
          onUserNameChange={handleMyNameChange}
          onClose={() => setShowDossier(false)}
          onAddLine={(moves, label) => handleAddContinuation(moves, label)}
          onEngineScan={runEngineScan}
          scanProgress={scanProgress}
        />
      )}
    </div>
  );
}
