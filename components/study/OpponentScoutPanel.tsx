'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useEffect, useMemo } from 'react';
import { errorText, tk } from '@/lib/i18n';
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
import { fetchAndIndexAccounts, sampleAccounts, type PlayerAccount } from '@/lib/chess/playerAccounts';
import AccountsPopover from '@/components/study/AccountsPopover';
import { usePopover } from '@/components/study/usePopover';
import { Check, ChevronDown, Hourglass, Rocket, Timer, User, Zap, type LucideIcon } from 'lucide-react';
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
  { id: 'quick', label: tk('Quick'), lichess: 100, chesscom: 3 },
  { id: 'deep', label: tk('Deep'), lichess: 300, chesscom: 6 },
  { id: 'max', label: tk('Max'), lichess: 1000, chesscom: 12 },
];

const CADENCES: Array<{ id: OpponentCadence; label: string }> = [
  { id: 'all', label: tk('All') },
  { id: 'bullet', label: tk('Bullet') },
  { id: 'blitz', label: tk('Blitz') },
  { id: 'rapid', label: tk('Rapid') },
  { id: 'classical', label: tk('Classical') },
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
  const { t, tp } = useI18n();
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
        errorText(err, t, 'Could not fetch opponent games.')
      );
    } finally {
      setLoading(false);
    }
  };

  /** A sample of several accounts (loaded on the Scout page) is refreshed with the same accounts and filters. */
  const refreshAccounts = async (current: IndexedOpponentSample, accounts: PlayerAccount[] = sampleAccounts(current)) => {
    setLoading(true);
    setErrorMsg(null);
    setGameFilter(null);
    try {
      const { sample: indexed } = await fetchAndIndexAccounts(
        accounts,
        current.cadence,
        current.filters ? { filters: current.filters } : {}
      );
      onSampleLoaded(indexed);
    } catch (err) {
      setErrorMsg(errorText(err, t, 'Could not fetch opponent games.'));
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
    setAddedFeedback(tp(moves.length, 'Added {n} move ({label}) to the repertoire', 'Added {n} moves ({label}) to the repertoire', { label }));
    setTimeout(() => setAddedFeedback(null), 3000);
  };

  return (
    <div className="flex flex-col gap-3 text-fg">
      {/* Header & Active Opponent Selector */}
      {sample && !showSearchForm ? (
        <div className="rounded-xl border border-ink/30 bg-ink/[0.06] p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-6 min-w-6 items-center justify-center gap-0.5 rounded-lg bg-surface border border-line px-1 shrink-0 text-fg">
                {[...new Set(sampleAccounts(sample).map((a) => a.platform))].map((p) => (
                  <PlatformLogo key={p} platform={p} size={14} />
                ))}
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
              {tp(sample.games.length, '{n} game', '{n} games')} · {t(CADENCES.find((c) => c.id === sample.cadence)?.label ?? sample.cadence)} ·{' '}
              {opponentSide === 'w' ? t('scouting White moves') : t('scouting Black moves')}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <AccountsPopover
              poolKey="opponent"
              compact
              accounts={sampleAccounts(sample)}
              disabled={loading}
              onApply={(accounts) => refreshAccounts(sample, accounts)}
            />
            <button
              type="button"
              onClick={() =>
                sample.accounts && sample.accounts.length > 1
                  ? refreshAccounts(sample)
                  : runScout(sample.opponent.platform, sample.opponent.username, sample.cadence)
              }
              disabled={loading}
              className="p-1.5 rounded-lg bg-fg/5 hover:bg-fg/10 text-fg hover:text-fg transition-colors cursor-pointer"
              title={t('Refresh games')}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setShowSearchForm(true)}
              className="rounded-lg bg-fg/5 hover:bg-fg/10 border border-fg/10 px-2 py-1 text-2xs font-semibold text-fg cursor-pointer"
            >
              {t('Change')}
            </button>
          </div>
        </div>
      ) : null}

      {/* Saved Opponents Quick Pills */}
      {savedOpponents.length > 0 && showSearchForm && (
        <div className="space-y-1.5">
          <p className="text-2xs font-bold text-fg-2 px-0.5">
            {t('Recent Opponents')}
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
                  aria-label={t('Remove saved opponent')}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search form */}
      {(showSearchForm || !sample) && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-line bg-canvas p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink/15 text-ink" aria-hidden="true">
                <UserSearch className="h-[18px] w-[18px]" />
              </span>
              <span className="text-sm font-bold leading-tight text-fg">{t('Prepare against an opponent')}</span>
            </div>
            {sample && (
              <button type="button" onClick={() => setShowSearchForm(false)} className="text-2xs text-fg-2 hover:text-fg">
                {t('Cancel')}
              </button>
            )}
          </div>

          {/* Platform and time control: two dropdowns */}
          <div className="grid grid-cols-2 gap-2">
            <ScoutSelect
              label={t('Platform')}
              value={platform}
              onChange={(v) => setPlatform(v)}
              options={(['chesscom', 'lichess'] as OpponentPlatform[]).map((p) => ({
                id: p,
                label: p === 'chesscom' ? 'Chess.com' : 'Lichess',
                icon: <PlatformLogo platform={p} size={15} />,
              }))}
            />
            <ScoutSelect
              label={t('Time Control')}
              value={cadence}
              onChange={(v) => setCadence(v)}
              options={CADENCES.map((c) => {
                const Icon = CADENCE_ICONS[c.id];
                return { id: c.id, label: t(c.label), icon: Icon ? <Icon className="h-4 w-4 text-warn" aria-hidden="true" /> : null };
              })}
            />
          </div>

          {/* Username */}
          <label className="relative block">
            <span className="sr-only">{t('Opponent username')}</span>
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" aria-hidden="true" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t('Opponent username')}
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-lg border border-line-strong bg-surface py-2.5 pl-9 pr-3 text-sm text-fg placeholder:text-fg-3 outline-none focus:border-ink"
            />
          </label>

          {/* Side */}
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('Your side')}>
            {[
              { side: 'w' as const, label: t('I play White'), color: 'white' as const },
              { side: 'b' as const, label: t('I play Black'), color: 'black' as const },
            ].map((opt) => (
              <button
                key={opt.side}
                type="button"
                role="radio"
                aria-checked={userSide === opt.side}
                onClick={() => setUserSide(opt.side)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-bold transition-colors ${
                  userSide === opt.side ? 'border-ink bg-ink/15 text-ink' : 'border-line-strong bg-surface text-fg-2 hover:text-fg'
                }`}
              >
                <ChessPawnIcon color={opt.color} size={15} />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Sample size: how far back to read */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-2xs font-semibold text-fg-3">{t('Sample size')}</span>
            <div className="flex rounded-lg border border-line bg-surface p-0.5" role="group" aria-label={t('Sample size')}>
              {DEPTHS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={depth === d.id}
                  onClick={() => setDepth(d.id)}
                  className={`rounded-md px-2 py-1 text-2xs font-semibold tabular-nums transition-colors ${
                    depth === d.id ? 'bg-raised text-fg' : 'text-fg-2 hover:text-fg'
                  }`}
                  title={platform === 'lichess' ? t('{n} games', { n: d.lichess }) : t('{n} months of games', { n: d.chesscom })}
                >
                  {platform === 'lichess' ? `${d.lichess}` : t('{n}mo', { n: d.chesscom })}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading || !username.trim()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink py-2.5 text-sm font-bold text-on-ink transition-colors hover:bg-ink-strong disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>{loading ? t('Indexing games…') : t('Search')}</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handlePresetTry('chesscom', 'Hikaru', 'blitz')}
              className="rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-2.5 py-2 text-2xs font-semibold text-fg hover:text-fg transition-colors cursor-pointer whitespace-nowrap"
              title={t("Quick demo with Hikaru's Chess.com blitz games")}
            >
              {t('Try Hikaru')}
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
              { id: 'dossier' as const, label: t('Dossier'), icon: Crosshair },
              { id: 'moves' as const, label: t('Moves'), icon: ListChecks },
              { id: 'profile' as const, label: t('Profile'), icon: BarChart2 },
              { id: 'games' as const, label: t('Games'), icon: History },
            ].map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  aria-pressed={active} className={`flex min-w-0 items-center justify-center gap-1 rounded-lg py-1.5 text-2xs font-bold transition-colors cursor-pointer ${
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
                <p className="text-xs text-fg-2">{t('No games to analyse.')}</p>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-fg">{t('How to beat {name}', { name: dossier.username })}</p>
                      <p className="font-mono text-2xs tabular-nums text-fg-3">
                        {tp(dossier.overall.games, '{n} game, scoring {score}%', '{n} games, scoring {score}%', { score: dossier.overall.score })}
                        {dossier.predictability.score !== null ? `, ${t('predictability {n}', { n: dossier.predictability.score })}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDossier(true)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-ink px-2.5 py-1.5 text-2xs font-bold text-on-ink hover:bg-ink cursor-pointer"
                    >
                      <Maximize2 className="h-3 w-3" />
                      {t('Full dossier')}
                    </button>
                  </div>
                  {dossier.plan.length === 0 ? (
                    <p className="text-xs text-fg-3">{t('Not enough games for confident advice. Try a bigger sample.')}</p>
                  ) : (
                    <PlanList items={dossier.plan.slice(0, 5)} />
                  )}
                  {scanError && <p className="text-2xs text-loss">{t(scanError)}</p>}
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
                    {userSide === 'w' ? t('It is your turn (White).') : t('It is your turn (Black).')}
                  </p>
                  <p className="text-2xs text-fg-3">
                    {t('Play a move or switch side to see the replies of {name} here.', { name: sample.opponent.username })}
                  </p>
                </div>
              ) : movesAtPosition.length === 0 ? (
                <div className="p-4 text-center space-y-1">
                  <p className="text-xs font-semibold text-fg">
                    {t('No games of {name} reach this position.', { name: sample.opponent.username })}
                  </p>
                  <p className="text-2xs text-fg-3">
                    {t('Try stepping back or checking the Profile tab for their main openings.')}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-fg/[0.06]">
                  <div className="grid grid-cols-12 gap-1 px-3 py-1.5 text-2xs font-bold text-fg-2 bg-fg/[0.02]">
                    <div className="col-span-4">{t('Move')}</div>
                    <div className="col-span-3 text-right">{t('Played')}</div>
                    <div className="col-span-5 text-right">{t('Score / Prep')}</div>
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
                              {t('Ready')}
                            </span>
                          ) : (
                            <span className="rounded bg-ink/15 border border-ink/30 px-1 py-0.2 text-2xs font-bold text-ink">
                              {t('Gap')}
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
                            {t('Games')}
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
                    {t('Wins')}
                  </span>
                  <span className="text-base font-black text-win tabular-nums">
                    {profileSummary.results.win}
                  </span>
                </div>
                <div className="rounded-xl border border-fg/10 bg-canvas/80 p-2.5 text-center">
                  <span className="block text-2xs font-bold text-fg-2">
                    {t('Draws')}
                  </span>
                  <span className="text-base font-black text-fg tabular-nums">
                    {profileSummary.results.draw}
                  </span>
                </div>
                <div className="rounded-xl border border-fg/10 bg-canvas/80 p-2.5 text-center">
                  <span className="block text-2xs font-bold text-fg-2">
                    {t('Losses')}
                  </span>
                  <span className="text-base font-black text-loss tabular-nums">
                    {profileSummary.results.loss}
                  </span>
                </div>
              </div>

              {/* Top Openings List */}
              <div className="rounded-xl border border-fg/10 bg-canvas/80 p-3 space-y-2">
                <p className="text-2xs font-bold text-fg-2">
                  {opponentSide === 'w' ? t('Most played openings (White)') : t('Most played openings (Black)')}
                </p>
                {profileSummary.openings.length === 0 ? (
                  <p className="text-xs text-fg-3">{t('No opening data recorded.')}</p>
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
                          {op.name === 'Other Opening' ? t(op.name) : op.name}
                        </span>
                        <span className="text-2xs font-mono text-fg-2 shrink-0">
                          {tp(op.count, '{n} game', '{n} games')} ·{' '}
                          <span className="text-ink">{t('{n}% wins', { n: op.winRate })}</span>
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
                    {t('Filtered:')}{' '}
                    {gameFilter.kind === 'move' ? gameFilter.san : gameFilter.name === 'Other Opening' ? t(gameFilter.name) : gameFilter.name}
                  </span>
                  <button
                    type="button"
                    aria-label={t('Close')}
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
                    {t('No matching games for this side/filter.')}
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
                              {g.result === 'win' ? t('W') : g.result === 'loss' ? t('L') : t('D')}
                            </span>
                            <span className="font-bold text-fg truncate">
                              {t('vs {name}', { name: g.otherPlayer })}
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
                                handleAddContinuation(importMoves, t('vs {name}', { name: g.otherPlayer }))
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-ink/15 hover:bg-ink/25 border border-ink/30 px-2 py-1 text-2xs font-bold text-ink cursor-pointer"
                              title={
                                contFromHere.length > 0
                                  ? t('Add the opponent’s continuation from the current position')
                                  : t('Add the game’s opening moves to the repertoire')
                              }
                            >
                              <GitBranch className="h-3 w-3" />
                              <span>{t('+ Line')}</span>
                            </button>
                          )}
                          {g.url && (
                            <a
                              href={g.url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 rounded hover:bg-fg/10 text-fg-2 hover:text-fg"
                              title={t('Open original game')}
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

const CADENCE_ICONS: Partial<Record<OpponentCadence, LucideIcon>> = { bullet: Rocket, blitz: Zap, rapid: Timer, classical: Hourglass };

/** Dropdown with an icon per option and a check on the chosen one. */
function ScoutSelect<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: Array<{ id: T; label: string; icon: React.ReactNode }>;
}) {
  const { open, setOpen, rootRef } = usePopover();
  const current = options.find((o) => o.id === value) ?? options[0];
  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current.label}`}
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center gap-2 rounded-lg border bg-surface px-2.5 py-2 text-left text-xs font-bold text-fg transition-colors ${
          open ? 'border-ink' : 'border-line-strong hover:border-ink/50'
        }`}
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">{current.icon}</span>
        <span className="min-w-0 flex-1 truncate">{current.label}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-fg-3 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="absolute left-0 right-0 top-full z-30 mt-1 rounded-lg border border-line bg-raised p-1 shadow-lg">
          {options.map((o) => (
            <li key={o.id} role="option" aria-selected={o.id === value}>
              <button
                type="button"
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                  o.id === value ? 'bg-fg/[0.06] font-semibold text-fg' : 'text-fg-2 hover:bg-fg/5 hover:text-fg'
                }`}
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">{o.icon}</span>
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.id === value && <Check className="h-3.5 w-3.5 shrink-0 text-ink" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
