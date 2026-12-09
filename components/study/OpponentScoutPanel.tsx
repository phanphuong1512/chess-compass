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
import { PlatformLogo } from '@/components/icons/PlatformIcons';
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
import type { FetchOpponentOptions } from '@/lib/chess/opponentScout';
import { useOpponentDossier } from '@/components/study/useOpponentDossier';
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

export type SampleDepth = 'quick' | 'deep' | 'max';

export const DEPTHS: Array<{ id: SampleDepth; label: string; lichess: number; chesscom: number }> = [
  { id: 'quick', label: 'Quick', lichess: 100, chesscom: 3 },
  { id: 'deep', label: 'Deep', lichess: 300, chesscom: 6 },
  { id: 'max', label: 'Max', lichess: 1000, chesscom: 12 },
];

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
  const [showDossier, setShowDossier] = useState(false);
  const { dossier, myName, setMyName, runEngineScan, scanProgress, scanError } = useOpponentDossier(sample);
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
    <div className="flex flex-col gap-3 text-fg">
      {/* Header & Active Opponent Selector */}
      {sample && !showSearchForm ? (
        <div className="rounded-xl border border-ink/30 bg-ink/[0.06] p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-surface border border-line shrink-0 text-fg">
                <PlatformLogo platform={sample.opponent.platform} size={14} />
              </span>
              <span className="font-extrabold text-sm text-fg truncate">
                {sample.opponent.username}
              </span>
              {sample.opponent.rating && (
                <span className="rounded bg-fg/10 px-1.5 py-0.2 text-2xs font-mono text-fg">
                  {sample.opponent.rating}
                </span>
              )}
            </div>
            <p className="text-2xs text-fg-2 mt-0.5">
              {sample.games.length} games · {sample.cadence} · Scouting{' '}
              <strong className="text-fg">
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
              className="p-1.5 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg hover:text-fg transition-colors cursor-pointer"
              title="Refresh games"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setShowSearchForm(true)}
              className="rounded-lg bg-fg/5 hover:bg-fg/10 border border-fg/10 px-2 py-1 text-2xs font-semibold text-fg cursor-pointer"
            >
              Change
            </button>
          </div>
        </div>
      ) : null}

      {/* Saved Opponents Quick Pills */}
      {savedOpponents.length > 0 && showSearchForm && (
        <div className="space-y-1.5">
          <p className="text-2xs font-bold text-fg-2 px-0.5">
            Recent Opponents
          </p>
          <div className="flex flex-wrap gap-1.5">
            {savedOpponents.map((item) => (
              <div
                key={opponentKey(item)}
                className="inline-flex items-center gap-1 rounded-lg border border-fg/10 bg-fg/5 pl-2 pr-1 py-1 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPlatform(item.platform);
                    setUsername(item.username);
                    setCadence(item.cadence);
                    runScout(item.platform, item.username, item.cadence);
                  }}
                  className="font-semibold text-fg hover:text-ink cursor-pointer flex items-center gap-1"
                >
                  <PlatformLogo platform={item.platform} size={12} />
                  <span>{item.username}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveSaved(item)}
                  className="p-0.5 rounded hover:bg-loss/20 text-fg-3 hover:text-loss cursor-pointer"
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
          className="rounded-xl border border-fg/10 bg-canvas/90 p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserSearch className="h-4 w-4 text-ink shrink-0" />
              <span className="text-xs font-extrabold text-ink">
                Prepare Against Opponent
              </span>
            </div>
            {sample && (
              <button
                type="button"
                onClick={() => setShowSearchForm(false)}
                className="text-2xs text-fg-2 hover:text-fg cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          {/* Platform & Cadence */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-2xs font-bold text-fg-2 mb-1">
                Platform
              </label>
              <div className="grid grid-cols-2 rounded-lg bg-surface border border-fg/10 p-0.5">
                {(['chesscom', 'lichess'] as OpponentPlatform[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`inline-flex items-center justify-center gap-1 rounded-md py-1 text-2xs font-bold transition-colors cursor-pointer ${
                      platform === p
                        ? 'bg-ink text-on-ink'
                        : 'text-fg-2 hover:text-fg'
                    }`}
                  >
                    <PlatformLogo platform={p} size={12} />
                    <span>{p === 'chesscom' ? 'Chess.com' : 'Lichess'}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-2xs font-bold text-fg-2 mb-1">
                Time Control
              </label>
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as OpponentCadence)}
                className="w-full rounded-lg border border-fg/10 bg-surface px-2 py-1.5 text-xs font-semibold text-fg outline-none focus:border-ink cursor-pointer"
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
            <label className="block text-2xs font-bold text-fg-2 mb-1">
              Sample size
            </label>
            <div className="grid grid-cols-3 rounded-lg bg-surface border border-fg/10 p-0.5">
              {DEPTHS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDepth(d.id)}
                  className={`rounded-md py-1 text-2xs font-bold transition-colors cursor-pointer tabular-nums ${
                    depth === d.id ? 'bg-ink text-on-ink' : 'text-fg-2 hover:text-fg'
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
            <Search className="h-3.5 w-3.5 text-fg-3 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={
                platform === 'chesscom'
                  ? 'Chess.com username (e.g. Hikaru)'
                  : 'Lichess username (e.g. DrNykterstein)'
              }
              className="w-full rounded-lg border border-fg/10 bg-surface pl-8 pr-3 py-2 text-xs text-fg placeholder-fg-3 outline-none focus:border-ink"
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
                    ? 'border-ink/60 bg-ink/15 text-ink'
                    : 'border-fg/10 bg-fg/5 text-fg-2 hover:text-fg'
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
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-ink hover:bg-ink disabled:opacity-50 py-2 text-xs font-extrabold text-on-ink transition-colors cursor-pointer"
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
              className="rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-2.5 py-2 text-2xs font-semibold text-fg hover:text-fg transition-colors cursor-pointer whitespace-nowrap"
              title="Quick demo with Hikaru's Chess.com blitz games"
            >
              Try Hikaru
            </button>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-loss/30 bg-loss/10 px-2.5 py-2 text-xs text-loss">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </form>
      )}

      {addedFeedback && (
        <div className="flex items-center gap-2 rounded-lg border border-win/30 bg-win/15 px-3 py-2 text-xs font-semibold text-win">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{addedFeedback}</span>
        </div>
      )}

      {/* Results Sub-Tabs: Moves | Profile | Games */}
      {sample && (
        <>
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-fg/10 bg-canvas p-1">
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
                  className={`flex min-w-0 items-center justify-center gap-1 rounded-lg py-1.5 text-2xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-ink/20 text-ink border border-ink/30'
                      : 'text-fg-2 hover:text-fg'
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
            <div className="rounded-xl border border-fg/10 bg-canvas/80 p-3 space-y-3">
              {!dossier ? (
                <p className="text-xs text-fg-2">No games to analyse.</p>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-fg">How to beat {dossier.username}</p>
                      <p className="font-mono text-2xs tabular-nums text-fg-3">
                        {dossier.overall.games} games, scoring {dossier.overall.score}%
                        {dossier.predictability.score !== null ? `, predictability ${dossier.predictability.score}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDossier(true)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-ink px-2.5 py-1.5 text-2xs font-bold text-on-ink hover:bg-ink cursor-pointer"
                    >
                      <Maximize2 className="h-3 w-3" />
                      Full dossier
                    </button>
                  </div>
                  {dossier.plan.length === 0 ? (
                    <p className="text-xs text-fg-3">Not enough games for confident advice. Try a bigger sample.</p>
                  ) : (
                    <PlanList items={dossier.plan.slice(0, 5)} />
                  )}
                  {scanError && <p className="text-2xs text-loss">{scanError}</p>}
                </>
              )}
            </div>
          )}

          {/* 1. MOVES TAB */}
          {subTab === 'moves' && (
            <div className="rounded-xl border border-fg/10 bg-canvas/80 overflow-hidden">
              {!isOpponentTurnNow ? (
                <div className="p-4 text-center space-y-1">
                  <p className="text-xs font-semibold text-fg">
                    It is currently your turn ({userSide === 'w' ? 'White' : 'Black'}).
                  </p>
                  <p className="text-2xs text-fg-3">
                    Play a move or switch side to see {sample.opponent.username}&apos;s responses here.
                  </p>
                </div>
              ) : movesAtPosition.length === 0 ? (
                <div className="p-4 text-center space-y-1">
                  <p className="text-xs font-semibold text-fg">
                    No games found for {sample.opponent.username} in this position.
                  </p>
                  <p className="text-2xs text-fg-3">
                    Try stepping back or checking the Profile tab for their main openings.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-fg/[0.06]">
                  <div className="grid grid-cols-12 gap-1 px-3 py-1.5 text-2xs font-bold text-fg-2 bg-fg/[0.02]">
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
                        className="grid grid-cols-12 gap-1 items-center px-3 py-2 text-xs hover:bg-fg/[0.05] transition-colors cursor-pointer"
                      >
                        <div className="col-span-4 flex items-center gap-1.5">
                          <span className="font-mono font-extrabold text-fg">
                            {m.san}
                          </span>
                          {hasReply ? (
                            <span className="rounded bg-win/20 border border-win/30 px-1 py-0.2 text-2xs font-bold text-win">
                              Ready
                            </span>
                          ) : (
                            <span className="rounded bg-ink/15 border border-ink/30 px-1 py-0.2 text-2xs font-bold text-ink">
                              Gap
                            </span>
                          )}
                        </div>

                        <div className="col-span-3 text-right font-mono text-2xs text-fg">
                          {Math.round(m.sharePct)}%{' '}
                          <span className="text-fg-3">({m.count})</span>
                        </div>

                        <div className="col-span-5 flex items-center justify-end gap-1.5">
                          <div className="w-16 h-1.5 rounded-full overflow-hidden flex bg-fg/10">
                            <div
                              className="bg-win h-full"
                              style={{ width: `${m.winPct}%` }}
                            />
                            <div
                              className="bg-fg-3 h-full"
                              style={{ width: `${m.drawPct}%` }}
                            />
                            <div
                              className="bg-loss h-full"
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
                            className="text-2xs font-semibold text-ink hover:underline cursor-pointer"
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
                <div className="rounded-xl border border-fg/10 bg-canvas/80 p-2.5 text-center">
                  <span className="block text-2xs font-bold text-fg-2">
                    Wins
                  </span>
                  <span className="text-base font-black text-win tabular-nums">
                    {profileSummary.results.win}
                  </span>
                </div>
                <div className="rounded-xl border border-fg/10 bg-canvas/80 p-2.5 text-center">
                  <span className="block text-2xs font-bold text-fg-2">
                    Draws
                  </span>
                  <span className="text-base font-black text-fg tabular-nums">
                    {profileSummary.results.draw}
                  </span>
                </div>
                <div className="rounded-xl border border-fg/10 bg-canvas/80 p-2.5 text-center">
                  <span className="block text-2xs font-bold text-fg-2">
                    Losses
                  </span>
                  <span className="text-base font-black text-loss tabular-nums">
                    {profileSummary.results.loss}
                  </span>
                </div>
              </div>

              {/* Top Openings List */}
              <div className="rounded-xl border border-fg/10 bg-canvas/80 p-3 space-y-2">
                <p className="text-2xs font-bold text-fg-2">
                  Most Played Openings ({opponentSide === 'w' ? 'White' : 'Black'})
                </p>
                {profileSummary.openings.length === 0 ? (
                  <p className="text-xs text-fg-3">No opening data recorded.</p>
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
                        className="w-full flex items-center justify-between gap-2 rounded-lg bg-fg/[0.03] hover:bg-fg/[0.08] px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-semibold text-fg truncate">
                          {op.name}
                        </span>
                        <span className="text-2xs font-mono text-fg-2 shrink-0">
                          {op.count}g ·{' '}
                          <span className="text-ink">{op.winRate}% W</span>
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
                <div className="flex items-center justify-between rounded-lg border border-ink/30 bg-ink/10 px-2.5 py-1.5 text-xs">
                  <span className="text-ink font-semibold truncate">
                    Filtered:{' '}
                    {gameFilter.kind === 'move' ? gameFilter.san : gameFilter.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGameFilter(null)}
                    className="text-ink hover:text-fg cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="rounded-xl border border-fg/10 bg-canvas/80 divide-y divide-fg/[0.06] max-h-[340px] overflow-y-auto">
                {filteredGames.length === 0 ? (
                  <p className="p-4 text-xs text-fg-3 text-center">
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
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-fg/[0.03]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex h-4 w-4 items-center justify-center rounded text-2xs font-black shrink-0 ${
                                g.result === 'win'
                                  ? 'bg-win/20 text-win'
                                  : g.result === 'loss'
                                  ? 'bg-loss/20 text-loss'
                                  : 'bg-fg-3/20 text-fg'
                              }`}
                            >
                              {g.result === 'win' ? 'W' : g.result === 'loss' ? 'L' : 'D'}
                            </span>
                            <span className="font-bold text-fg truncate">
                              vs {g.otherPlayer}
                            </span>
                            {g.rating && (
                              <span className="text-2xs font-mono text-fg-3">
                                ({g.rating})
                              </span>
                            )}
                          </div>
                          <p className="text-2xs text-fg-2 truncate mt-0.5">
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
                              className="inline-flex items-center gap-1 rounded-lg bg-ink/15 hover:bg-ink/25 border border-ink/30 px-2 py-1 text-2xs font-bold text-ink cursor-pointer"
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
                              className="p-1 rounded hover:bg-fg/10 text-fg-2 hover:text-fg"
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
          repertoireTargets={[{ id: repertoireId, name: 'current repertoire', color: repertoireColor }]}
          userName={myName}
          onUserNameChange={setMyName}
          onClose={() => setShowDossier(false)}
          onAddLine={(moves) => handleAddContinuation(moves, `vs ${sample?.opponent.username ?? 'opponent'}`)}
          onEngineScan={runEngineScan}
          scanProgress={scanProgress}
        />
      )}
    </div>
  );
}
