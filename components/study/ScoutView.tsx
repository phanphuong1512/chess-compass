'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import type { Perspective } from '@/lib/chess/dossier/insights';
import type { Repertoire } from '@/types/chess';
import {
  fetchAndIndexOpponent,
  loadSavedOpponents,
  SCOUT_MAX_GAMES,
  opponentKey,
  persistSavedOpponent,
  removeSavedOpponent,
  type IndexedOpponentSample,
  type OpponentPlatform,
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
import { useOpponentDossier } from '@/components/study/useOpponentDossier';

type MoveInput = Array<{ fromFen: string; toFen: string; san: string; uci: string }>;

interface ScoutViewProps {
  repertoires: Repertoire[];
  sample: IndexedOpponentSample | null;
  onSampleLoaded: (sample: IndexedOpponentSample | null) => void;
  onAddLine: (moves: MoveInput, repertoireId: string) => Promise<void>;
}

const MODE_KEY = 'cc_scout_mode';
const FILTERS_KEY = 'cc_scout_filters';
const SIZE_KEY = 'cc_scout_size';

/** How many games of the period to download. 'all' is every game in the period (up to a safety cap). */
type SampleSize = 100 | 500 | 2000 | 'all';
const SAMPLE_SIZES: SampleSize[] = [100, 500, 2000, 'all'];

const platformLabel = (p: OpponentPlatform) => (p === 'chesscom' ? 'Chess.com' : 'Lichess');

/** "Last 6 months", plus the time controls / game type when they are not the defaults. */
function shortFilterLabel(f: ScoutFilters, t: Translator, tag: string): string {
  const p = filterParts(f, t, tag);
  return [p.period, p.allTimeControls ? null : p.timeControls, p.allGameTypes ? null : p.gameType].filter(Boolean).join(' · ');
}

function PlatformToggle({ value, onChange }: { value: OpponentPlatform; onChange: (p: OpponentPlatform) => void }) {
  const { t } = useI18n();
  return (
    <div className="grid shrink-0 grid-cols-2 rounded-lg bg-sunken p-0.5" role="group" aria-label={t('Platform')}>
      {(['chesscom', 'lichess'] as const).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-pressed={value === p}
          className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
            value === p ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
          }`}
        >
          <PlatformLogo platform={p} size={13} />
          <span>{platformLabel(p)}</span>
        </button>
      ))}
    </div>
  );
}

export default function ScoutView({ repertoires, sample, onSampleLoaded, onAddLine }: ScoutViewProps) {
  const { t, tag, num } = useI18n();
  const [platform, setPlatform] = useState<OpponentPlatform>('chesscom');
  const [size, setSizeState] = useState<SampleSize>('all');
  const [progress, setProgress] = useState<number | null>(null);
  const [username, setUsername] = useState('');
  const [saved, setSaved] = useState<SavedOpponent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setModeState] = useState<Perspective>('hunter');
  const [filters, setFiltersState] = useState<ScoutFilters>(DEFAULT_SCOUT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { dossier, games, myName, setMyName, runEngineScan, scanProgress, scanError } = useOpponentDossier(sample);

  useEffect(() => {
    setSaved(loadSavedOpponents());
    const storedSize = localStorage.getItem(SIZE_KEY);
    const parsedSize = storedSize === 'all' ? 'all' : Number(storedSize);
    if (SAMPLE_SIZES.includes(parsedSize as SampleSize)) setSizeState(parsedSize as SampleSize);
    const stored = localStorage.getItem(MODE_KEY);
    if (stored === 'self' || stored === 'hunter') setModeState(stored);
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

  const setMode = (m: Perspective) => {
    setModeState(m);
    localStorage.setItem(MODE_KEY, m);
    // Self-analysis of a sample means the scouted account is yours.
    if (m === 'self' && sample && !myName.trim()) setMyName(sample.opponent.username);
  };

  // Scouting your own account means self-analysis.
  const scoutedName = sample?.opponent.username ?? '';
  useEffect(() => {
    if (scoutedName && myName && scoutedName.toLowerCase() === myName.trim().toLowerCase()) setModeState('self');
  }, [scoutedName, myName]);

  const run = async (p: OpponentPlatform, name: string, f: ScoutFilters = filters) => {
    const clean = name.trim();
    if (!clean || loading) return;
    const problem = filtersProblem(f);
    if (problem) {
      setError(t(problem));
      setFiltersOpen(true);
      return;
    }
    setLoading(true);
    setError(null);
    setProgress(0);
    try {
      const indexed = await fetchAndIndexOpponent(p, clean, 'all', {
        filters: f,
        maxGames: size === 'all' ? null : size,
        onProgress: setProgress,
      });
      if (indexed.games.length === 0) {
        setError(t('No games found for {name} on {site} with these filters ({filters}).', { name: clean, site: platformLabel(p), filters: describeFilters(f, t, tag) }));
        return;
      }
      setSaved(persistSavedOpponent(indexed.opponent));
      onSampleLoaded(indexed);
      setUsername('');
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

  const progressLine = loading && progress !== null && (
    <p className="text-xs tabular-nums text-fg-2" aria-live="polite">
      {progress > 0 ? t('Downloaded {n} games…', { n: num(progress) }) : t('Contacting the server…')}
    </p>
  );

  const limitNote = sample?.limitReached && (
    <p className="text-xs text-fg-2">
      {t('Only the newest {n} games of the period are included. Choose a larger limit to load more.', { n: num(sample.limitReached) })}
    </p>
  );

  const showReport = !!sample && !!dossier;
  const appliedFilters = sample?.filters ?? null;
  const filtersDirty = !!appliedFilters && !sameFilters(appliedFilters, filters);

  const searchForm = (compact: boolean) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(platform, username);
      }}
      className={compact ? 'flex flex-col gap-2 sm:flex-row sm:items-center' : 'space-y-3'}
      aria-label={t('Scout a player')}
    >
      <div className={`flex flex-1 flex-col gap-2 sm:flex-row ${compact ? '' : ''}`}>
        <PlatformToggle value={platform} onChange={setPlatform} />
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={t('{site} username…', { site: platformLabel(platform) })}
            aria-label={t('Username')}
            name="opponent"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-lg border border-line-strong bg-surface py-2 pl-9 pr-3 text-sm text-fg placeholder:text-fg-3 focus:border-ink"
          />
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          aria-label={t('Filters')}
          title={describeFilters(filters, t, tag)}
          className={`relative inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
            filtersOpen ? 'border-ink text-fg' : 'border-line text-fg-2 hover:text-fg'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {!compact && t('Filters')}
          {!sameFilters(filters, DEFAULT_SCOUT_FILTERS) && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-ink" aria-hidden="true" />}
        </button>
        <button
          type="submit"
          disabled={loading || !username.trim()}
          className={`flex items-center justify-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-60 ${compact ? '' : 'flex-1'}`}
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
          {loading ? t('Downloading games…') : t('Scout')}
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
      onApply={withApply && sample ? () => run(sample.opponent.platform, sample.opponent.username, filters) : undefined}
      applying={loading}
    />
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-3 py-4 sm:px-6 sm:py-6">
      {!showReport && (
        <div className="mx-auto max-w-2xl space-y-5 pt-2 sm:pt-10">
          <div className="space-y-2">
            <h1 className="font-narrow text-3xl font-bold text-fg">{t('Scout a player')}</h1>
            <p className="max-w-xl text-sm text-fg-2">
              {t('Enter any Chess.com or Lichess username: an opponent to prepare for, or your own to find your leaks. You choose Hunter mode or Self-analysis once the games are in.')}
            </p>
          </div>
          <div className="space-y-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
            {searchForm(false)}
            {filtersOpen && filtersPanel(false)}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-fg-3">{describeFilters(filters, t, tag)}</p>
              {sizePicker}
            </div>
            {progressLine}
            {errorBox}
          </div>

          {saved.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-fg-2">{t('Recent searches')}</p>
              <div className="flex flex-wrap gap-1.5">
                {saved.map((o) => (
                  <span key={opponentKey(o)} className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface py-1 pl-2.5 pr-1 text-xs">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setPlatform(o.platform);
                        run(o.platform, o.username);
                      }}
                      className="inline-flex items-center gap-1.5 font-semibold text-fg hover:text-ink"
                    >
                      <PlatformLogo platform={o.platform} size={13} />
                      <span>{o.username}</span>
                      <span className="font-normal text-fg-3">{platformLabel(o.platform)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaved(removeSavedOpponent(o))}
                      className="rounded p-0.5 text-fg-3 hover:bg-loss/20 hover:text-loss"
                      aria-label={t('Remove {name}', { name: o.username })}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showReport && sample && dossier && (
        <>
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-2.5 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">{searchForm(true)}</div>
            <button
              type="button"
              disabled={loading}
              onClick={() => run(sample.opponent.platform, sample.opponent.username, appliedFilters ?? filters)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              {t('Refresh {name}', { name: sample.opponent.username })}
            </button>
          </div>
          {progressLine}
          {limitNote}
          {errorBox}
          <ScoutReport
            sample={sample}
            games={games}
            dossier={dossier}
            perspective={mode}
            onPerspective={setMode}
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
          />
        </>
      )}
    </div>
  );
}
