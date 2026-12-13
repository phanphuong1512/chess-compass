'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import { claimUsage } from '@/lib/billing/premiumEvents';
import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, History, Loader2, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { Search3DIcon } from '@/components/icons/Tactile3DIcons';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import type { Repertoire } from '@/types/chess';
import {
  loadSavedOpponents,
  SCOUT_MAX_GAMES,
  opponentKey,
  persistSavedOpponent,
  removeSavedOpponent,
  type IndexedOpponentSample,
  type SavedOpponent,
} from '@/lib/chess/opponentScout';
import {
  DEFAULT_SCOUT_FILTERS,
  describeFilters,
  filterParts,
  filtersProblem,
  normalizeFilters,
  sameFilters,
  type ScoutFilters,
} from '@/lib/chess/scoutFilters';
import { errorText, type Translator } from '@/lib/i18n';
import ScoutFiltersPanel from '@/components/study/ScoutFiltersPanel';
import ScoutReport from '@/components/study/ScoutReport';
import TwinBanner from '@/components/study/TwinBanner';
import AccountListInput, { useAccountList } from '@/components/study/AccountListInput';
import AccountsPopover from '@/components/study/AccountsPopover';
import {
  accountKey,
  accountsLabel,
  fetchAndIndexSources,
  platformLabel,
  sampleAccounts,
  samplePgnPlayer,
  sampleSources,
  type PlayerAccount,
} from '@/lib/chess/playerAccounts';
import { pgnSample } from '@/lib/chess/pgnGames';
import ScoutFiltersInline, { RatedOnlyCheckbox } from '@/components/study/ScoutFiltersInline';
import type { PgnSource } from '@/components/study/AccountListInput';
import { useOpponentDossier } from '@/components/study/useOpponentDossier';
import { useAuth } from '@/lib/auth/useAuth';

type MoveInput = Array<{ fromFen: string; toFen: string; san: string; uci: string }>;

interface ScoutViewProps {
  repertoires: Repertoire[];
  sample: IndexedOpponentSample | null;
  onSampleLoaded: (sample: IndexedOpponentSample | null) => void;
  onAddLine: (moves: MoveInput, repertoireId: string) => Promise<void>;
}

const FILTERS_KEY = 'cc_scout_filters';
const SIZE_KEY = 'cc_scout_size';

/** How many games of the period to download. 'all' is every game in the period (up to a safety cap). */
type SampleSize = 100 | 500 | 2000 | 'all';
const SAMPLE_SIZES: SampleSize[] = [100, 500, 2000, 'all'];

/** "Last 6 months", plus the time controls / game type when they are not the defaults. */
function shortFilterLabel(f: ScoutFilters, t: Translator, tag: string): string {
  const p = filterParts(f, t, tag);
  return [p.period, p.allTimeControls ? null : p.timeControls, p.allGameTypes ? null : p.gameType].filter(Boolean).join(' · ');
}

export default function ScoutView({ repertoires, sample, onSampleLoaded, onAddLine }: ScoutViewProps) {
  const { t, tag, num } = useI18n();
  const { user, loginWithGoogle } = useAuth();
  const [size, setSizeState] = useState<SampleSize>('all');
  const [progress, setProgress] = useState<number | null>(null);
  const accountList = useAccountList(null);
  const [saved, setSaved] = useState<SavedOpponent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFiltersState] = useState<ScoutFilters>(DEFAULT_SCOUT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { dossier, games, myName, setMyName, runEngineScan, scanProgress, scanError } = useOpponentDossier(sample);

  useEffect(() => {
    setSaved(loadSavedOpponents());
    const storedSize = localStorage.getItem(SIZE_KEY);
    const parsedSize = storedSize === 'all' ? 'all' : Number(storedSize);
    if (SAMPLE_SIZES.includes(parsedSize as SampleSize)) setSizeState(parsedSize as SampleSize);
    try {
      setFiltersState(normalizeFilters(JSON.parse(localStorage.getItem(FILTERS_KEY) || 'null')));
    } catch {}
  }, []);

  const setFilters = (f: ScoutFilters) => {
    setFiltersState(f);
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify(f));
    } catch {}
  };

  const setSize = (n: SampleSize) => {
    setSizeState(n);
    try {
      localStorage.setItem(SIZE_KEY, String(n));
    } catch {}
  };

  const run = async (accounts: PlayerAccount[], f: ScoutFilters = filters, pgn: PgnSource | null = null) => {
    if ((accounts.length === 0 && !pgn) || loading) return;
    const problem = filtersProblem(f);
    if (problem) {
      setError(t(problem));
      setFiltersOpen(true);
      return;
    }
    setLoading(true);
    setError(null);
    setProgress(0);
    // Free plan: one scouted player (this set of accounts) counts once a month.
    const subject = [
      ...accounts.map((a) => `${a.platform}:${a.username}`),
      ...(pgn ? [`pgn:${pgn.player}`] : []),
    ]
      .map((x) => x.toLowerCase())
      .sort()
      .join(',');
    if (!(await claimUsage('scout', subject))) {
      setLoading(false);
      return;
    }
    try {
      const { sample: indexed, failures } = await fetchAndIndexSources(
        accounts,
        pgn ? [pgnSample(pgn.games, pgn.player)] : [],
        'all',
        { filters: f, maxGames: size === 'all' ? null : size, onProgress: setProgress }
      );
      const failed = failures.map((x) =>
        t('{name} on {platform} could not be loaded: {reason}', {
          name: x.account.username,
          platform: platformLabel(x.account.platform),
          reason: errorText(x.error, t, 'Could not fetch games.'),
        })
      );
      if (indexed.games.length === 0) {
        setError([t('No games found for {name} with these filters ({filters}).', { name: accountsLabel(pgn ? [...accounts, { platform: 'lichess', username: pgn.player }] : accounts), filters: describeFilters(f, t, tag) }), ...failed].join(' '));
        return;
      }
      if (failed.length > 0) setError(failed.join(' '));
      let nextSaved = saved;
      for (const o of sampleSources(indexed)) if (o.source !== 'pgn') nextSaved = persistSavedOpponent(o);
      setSaved(nextSaved);
      onSampleLoaded(indexed);
      setFiltersOpen(false);
    } catch (err) {
      setError(errorText(err, t, 'Could not fetch games.'));
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const sizePicker = (
    <div className="flex items-center gap-2">
      <span className="text-xs text-fg-2">{t('Up to')}</span>
      <div className="grid grid-cols-4 rounded-lg bg-sunken p-0.5" role="group" aria-label={t('Sample size')}>
        {SAMPLE_SIZES.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setSize(n)}
            aria-pressed={size === n}
            title={n === 'all' ? t('Every game in the period, up to {n}', { n: num(SCOUT_MAX_GAMES) }) : undefined}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
              size === n ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
            }`}
          >
            {n === 'all' ? t('All') : num(n)}
          </button>
        ))}
      </div>
      <span className="text-xs text-fg-2">{t('games')}</span>
    </div>
  );

  // Progress lives inside the button that started it, so nothing pops in under the form and
  // pushes the page down while games download.
  const busyLabel = progress && progress > 0 ? t('Downloaded {n} games…', { n: num(progress) }) : t('Downloading games…');

  const limitNote = sample?.limitReached && (
    <p className="text-xs text-fg-2">
      {t('Only the newest {n} games of the period are included. Choose a larger limit to load more.', { n: num(sample.limitReached) })}
    </p>
  );

  const showReport = !!sample && !!dossier;
  const appliedFilters = sample?.filters ?? null;
  const filtersDirty = !!appliedFilters && !sameFilters(appliedFilters, filters);

  const searchForm = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(accountList.resolve(), filters, accountList.pgn);
      }}
      className="space-y-4"
      aria-label={t('Scout a player')}
    >
      <AccountListInput list={accountList} disabled={loading} allowPgn />
      <ScoutFiltersInline value={filters} onChange={setFilters} size={size} sizes={SAMPLE_SIZES} onSizeChange={setSize} disabled={loading} showRated={false} />
      <div className="flex flex-wrap items-center justify-between gap-3 sm:pt-1">
        <RatedOnlyCheckbox value={filters} onChange={setFilters} disabled={loading} />
        <button
          type="submit"
          disabled={loading || !accountList.ready || !!filtersProblem(filters)}
          className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-ink px-6 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
          <span className="tabular-nums" aria-live="polite">{loading ? busyLabel : t('Scout')}</span>
        </button>
      </div>
    </form>
  );

  const errorBox = error && (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-loss/30 bg-loss/8 px-3 py-2 text-xs text-loss">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{error}</span>
    </div>
  );

  const filtersPanel = (withApply: boolean) => (
    <ScoutFiltersPanel
      value={filters}
      onChange={setFilters}
      onApply={withApply && sample ? () => run(sampleAccounts(sample), filters, samplePgnPlayer(sample) ? accountList.pgn : null) : undefined}
      applying={loading}
    />
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {!showReport && (
        <div className="mx-auto max-w-3xl space-y-4 pt-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-narrow text-2xl font-bold text-fg">{t('Scout a player')}</h1>
              <p className="text-sm text-fg-2">{t('Opponent or yourself: add every account of the player and their games are analysed together.')}</p>
            </div>
            {saved.length > 0 && (
              <RecentSearches
                saved={saved}
                disabled={loading}
                onPick={(o) => run([{ platform: o.platform, username: o.username }])}
                onRemove={(o) => {
                  let next = saved;
                  for (const x of saved.filter((x) => accountKey(x) === accountKey(o))) next = removeSavedOpponent(x);
                  setSaved(next);
                }}
              />
            )}
          </div>
          <div className="space-y-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
            {searchForm}
            {errorBox}
          </div>
        </div>
      )}

      {showReport && sample && dossier && (
        <>
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-2.5 lg:flex-row lg:items-center">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                accountList.reset();
                setError(null);
                onSampleLoaded(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-60"
            >
              <Search3DIcon className="h-5 w-5" />
              {t('Scout another player')}
            </button>
            <div className="min-w-0 flex-1" />
            <AccountsPopover
              poolKey="scout"
              accounts={sampleAccounts(sample)}
              pgnPlayer={samplePgnPlayer(sample) && accountList.pgn ? samplePgnPlayer(sample) : null}
              disabled={loading}
              onApply={(accounts, keepPgn) => run(accounts, appliedFilters ?? filters, keepPgn && samplePgnPlayer(sample) ? accountList.pgn : null)}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => run(sampleAccounts(sample), appliedFilters ?? filters, samplePgnPlayer(sample) ? accountList.pgn : null)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="tabular-nums" aria-live="polite">{loading ? busyLabel : t('Refresh {name}', { name: accountsLabel(sampleAccounts(sample)) })}</span>
            </button>
          </div>
          {limitNote}
          {errorBox}
          <ScoutReport
            twinSlot={<TwinBanner sample={sample} games={games} attached />}
            sample={sample}
            games={games}
            dossier={dossier}
            periodLabel={shortFilterLabel(appliedFilters ?? DEFAULT_SCOUT_FILTERS, t, tag)}
            filtersOpen={filtersOpen}
            onToggleFilters={() => setFiltersOpen((v) => !v)}
            filtersSlot={
              <div className="space-y-2">
                {filtersPanel(true)}
                <div className="px-1">{sizePicker}</div>
                {filtersDirty && <p className="px-1 text-xs text-fg-3">{t('Apply to reload {name} with these filters.', { name: sample.opponent.username })}</p>}
              </div>
            }
            repertoireTargets={repertoires.map((r) => ({ id: r.id, name: r.name, color: r.color }))}
            userName={myName}
            onUserNameChange={setMyName}
            onAddLine={onAddLine}
            onEngineScan={runEngineScan}
            scanProgress={scanProgress}
            scanError={scanError}
            isAuthenticated={Boolean(user)}
            onSignIn={loginWithGoogle}
          />
        </>
      )}
    </div>
  );
}

/** Recent searches behind a small button, so they never push the form off the screen. */
function RecentSearches({
  saved,
  disabled,
  onPick,
  onRemove,
}: {
  saved: SavedOpponent[];
  disabled?: boolean;
  onPick: (o: SavedOpponent) => void;
  onRemove: (o: SavedOpponent) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const unique = saved.filter((o, i) => saved.findIndex((x) => accountKey(x) === accountKey(o)) === i);
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-fg transition-colors hover:bg-sunken ${open ? 'bg-sunken' : ''}`}
      >
        <History className="h-3.5 w-3.5" aria-hidden="true" />
        {t('Recent')}
        <span className="rounded bg-fg/10 px-1 text-2xs tabular-nums">{unique.length}</span>
      </button>
      {open && (
        <div role="dialog" aria-label={t('Recent searches')} className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-fg/10 bg-surface p-2 shadow-2xl">
          <p className="px-2 pb-1.5 pt-1 text-2xs font-bold text-fg-2">{t('Recent searches').toUpperCase()}</p>
          <ul className="max-h-72 space-y-0.5 overflow-y-auto">
            {unique.map((o) => (
              <li key={accountKey(o)} className="flex items-center gap-1 rounded-xl hover:bg-fg/5">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setOpen(false);
                    onPick(o);
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2 text-left"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-sunken">
                    <PlatformLogo platform={o.platform} size={14} />
                  </span>
                  <span className="min-w-0 truncate text-xs font-semibold text-fg" translate="no">{o.username}</span>
                  <span className="shrink-0 text-2xs text-fg-3">{platformLabel(o.platform)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(o)}
                  className="mr-1 shrink-0 rounded p-1 text-fg-3 hover:bg-loss/20 hover:text-loss"
                  aria-label={t('Remove {name}', { name: o.username })}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
