'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Crosshair, Loader2, RefreshCw, Search, Stethoscope, X } from 'lucide-react';
import type { Perspective } from '@/lib/chess/dossier/insights';
import type { Repertoire } from '@/types/chess';
import {
  fetchAndIndexOpponent,
  loadSavedOpponents,
  opponentKey,
  persistSavedOpponent,
  removeSavedOpponent,
  type FetchOpponentOptions,
  type IndexedOpponentSample,
  type OpponentCadence,
  type OpponentPlatform,
  type SavedOpponent,
} from '@/lib/chess/opponentScout';
import { DEPTHS, type SampleDepth } from '@/components/study/OpponentScoutPanel';
import { DossierBody, DossierLegend, DossierNav, ResultBar, TallyText } from '@/components/study/OpponentDossierModal';
import { useOpponentDossier } from '@/components/study/useOpponentDossier';

type MoveInput = Array<{ fromFen: string; toFen: string; san: string; uci: string }>;

interface ScoutViewProps {
  repertoires: Repertoire[];
  sample: IndexedOpponentSample | null;
  onSampleLoaded: (sample: IndexedOpponentSample | null) => void;
  onAddLine: (moves: MoveInput, repertoireId: string) => Promise<void>;
}

const CADENCES: Array<{ id: OpponentCadence; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'bullet', label: 'Bullet' },
  { id: 'blitz', label: 'Blitz' },
  { id: 'rapid', label: 'Rapid' },
  { id: 'classical', label: 'Classical' },
];

const MODES: Array<{ id: Perspective; label: string; hint: string }> = [
  { id: 'hunter', label: 'Hunter mode', hint: 'Prepare for an opponent' },
  { id: 'self', label: 'Self-analysis', hint: 'Find your own leaks' },
];

const MODE_KEY = 'cc_scout_mode';

/** Segmented switch between the two readings of the same dossier. */
function ModeSwitch({ mode, onChange, className = '' }: { mode: Perspective; onChange: (m: Perspective) => void; className?: string }) {
  return (
    <div className={`grid grid-cols-2 rounded-lg bg-sunken p-0.5 ${className}`} role="group" aria-label="Scout mode">
      {MODES.map((m) => {
        const Icon = m.id === 'hunter' ? Crosshair : Stethoscope;
        const on = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(m.id)}
            className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-left transition-colors ${
              on ? 'bg-raised text-fg ring-1 ring-ink/60' : 'text-fg-2 hover:text-fg'
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${on ? 'text-ink' : ''}`} aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{m.label}</span>
              <span className="block truncate text-2xs text-fg-3">{m.hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const platformLabel = (p: OpponentPlatform) => (p === 'chesscom' ? 'Chess.com' : 'Lichess');

const dateFmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
function fmtDate(iso: string): string {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? iso : dateFmt.format(t);
}

export default function ScoutView({ repertoires, sample, onSampleLoaded, onAddLine }: ScoutViewProps) {
  const [platform, setPlatform] = useState<OpponentPlatform>('chesscom');
  const [cadence, setCadence] = useState<OpponentCadence>('blitz');
  const [depth, setDepth] = useState<SampleDepth>('quick');
  const [username, setUsername] = useState('');
  const [saved, setSaved] = useState<SavedOpponent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(!sample);
  const [mode, setModeState] = useState<Perspective>('hunter');

  const { dossier, myName, setMyName, runEngineScan, scanProgress, scanError } = useOpponentDossier(sample);

  useEffect(() => {
    setSaved(loadSavedOpponents());
    const stored = localStorage.getItem(MODE_KEY);
    if (stored === 'self' || stored === 'hunter') setModeState(stored);
  }, []);

  const setMode = (m: Perspective) => {
    setModeState(m);
    localStorage.setItem(MODE_KEY, m);
  };

  // Scouting your own account means self-analysis.
  const scoutedName = sample?.opponent.username ?? '';
  useEffect(() => {
    if (scoutedName && myName && scoutedName.toLowerCase() === myName.trim().toLowerCase()) setModeState('self');
  }, [scoutedName, myName]);

  const run = async (p: OpponentPlatform, name: string, c: OpponentCadence) => {
    const clean = name.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError(null);
    try {
      const preset = DEPTHS.find((d) => d.id === depth) ?? DEPTHS[0];
      const options: FetchOpponentOptions = p === 'lichess' ? { maxGames: preset.lichess } : { months: preset.chesscom };
      const indexed = await fetchAndIndexOpponent(p, clean, c, options);
      if (indexed.games.length === 0) {
        setError(`No ${c === 'all' ? '' : `${c} `}games found for ${clean} on ${platformLabel(p)}.`);
        return;
      }
      setSaved(persistSavedOpponent(indexed.opponent));
      if (mode === 'self' && !myName.trim()) setMyName(clean);
      onSampleLoaded(indexed);
      setSearching(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch games.');
    } finally {
      setLoading(false);
    }
  };

  const showSearch = searching || !sample || !dossier;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-3 py-4 sm:px-6 sm:py-6">
      {showSearch && (
        <div className="mx-auto max-w-2xl space-y-5 pt-2 sm:pt-10">
          <div className="space-y-2">
            <h1 className="font-narrow text-3xl font-bold text-fg">
              {mode === 'self' ? 'Find where you lose points' : 'Know your opponent before the game'}
            </h1>
            <p className="max-w-xl text-sm text-fg-2">
              {mode === 'self'
                ? 'Enter your own username. You get your weakest openings, the mistakes you repeat, how you handle the clock and losses, and a ranked improvement plan.'
                : 'Enter their username. You get the openings they lose with, the structures they misplay, how they handle the clock, and a ranked game plan.'}
            </p>
          </div>
          <ModeSwitch mode={mode} onChange={setMode} />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(platform, username, cadence);
            }}
            className="space-y-4 rounded-xl border border-line bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="grid shrink-0 grid-cols-2 rounded-lg bg-sunken p-0.5" role="group" aria-label="Platform">
                {(['chesscom', 'lichess'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    aria-pressed={platform === p}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      platform === p ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
                    }`}
                  >
                    {platformLabel(p)}
                  </button>
                ))}
              </div>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" aria-hidden="true" />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={`${platformLabel(platform)} username…`}
                  aria-label={mode === 'self' ? 'Your username' : 'Opponent username'}
                  name="opponent"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-lg border border-line-strong bg-surface py-2 pl-9 pr-3 text-sm text-fg placeholder:text-fg-3 focus:border-ink"
                />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="block text-xs font-medium text-fg-2">Time control</span>
                <select
                  value={cadence}
                  onChange={(e) => setCadence(e.target.value as OpponentCadence)}
                  className="w-full rounded-lg border border-line-strong bg-surface px-2.5 py-2 text-sm text-fg focus:border-ink"
                >
                  {CADENCES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="space-y-1">
                <span className="block text-xs font-medium text-fg-2">Sample size</span>
                <div className="grid grid-cols-3 rounded-lg bg-sunken p-0.5" role="group" aria-label="Sample size">
                  {DEPTHS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDepth(d.id)}
                      aria-pressed={depth === d.id}
                      className={`rounded-md py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                        depth === d.id ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
                      }`}
                    >
                      {d.label.split(' ')[0]} <span className="font-normal text-fg-3">{platform === 'lichess' ? `${d.lichess} games` : `${d.chesscom} mo`}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading || !username.trim()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ink py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Crosshair className="h-4 w-4" aria-hidden="true" />}
                {loading ? 'Downloading and analysing games…' : mode === 'self' ? 'Analyse my games' : 'Scout opponent'}
              </button>
              {sample && dossier && (
                <button
                  type="button"
                  onClick={() => setSearching(false)}
                  className="rounded-lg border border-line px-3 text-xs font-semibold text-fg hover:bg-sunken"
                >
                  Back to {sample.opponent.username}
                </button>
              )}
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-loss/30 bg-loss/8 px-3 py-2 text-xs text-loss">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {saved.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-fg-2">Recent searches</p>
              <div className="flex flex-wrap gap-1.5">
                {saved.map((o) => (
                  <span key={opponentKey(o)} className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface py-1 pl-2.5 pr-1 text-xs">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setPlatform(o.platform);
                        setUsername(o.username);
                        setCadence(o.cadence);
                        run(o.platform, o.username, o.cadence);
                      }}
                      className="font-semibold text-fg hover:text-ink"
                    >
                      {o.username}
                      <span className="ml-1.5 font-normal text-fg-3">
                        {platformLabel(o.platform)}, {o.cadence}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaved(removeSavedOpponent(o))}
                      className="rounded p-0.5 text-fg-3 hover:bg-loss/20 hover:text-loss"
                      aria-label={`Remove ${o.username}`}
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

      {!showSearch && sample && dossier && (
        <>
          <section aria-label="Player summary" className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs text-fg-3">
                  {platformLabel(sample.opponent.platform)}
                  {dossier.latestRating ? <span className="tabular-nums">, rated {dossier.latestRating}</span> : null}
                </p>
                <h1 className="truncate font-narrow text-3xl font-bold text-fg" translate="no">
                  {dossier.username}
                </h1>
                <p className="mt-0.5 text-xs tabular-nums text-fg-3">
                  {dossier.overall.games} {sample.cadence === 'all' ? '' : `${sample.cadence} `}games
                  {dossier.dateRange ? `, ${fmtDate(dossier.dateRange.from)} to ${fmtDate(dossier.dateRange.to)}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => run(sample.opponent.platform, sample.opponent.username, sample.cadence)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  {loading ? 'Refreshing…' : 'Refresh'}
                </button>
                <button
                  type="button"
                  onClick={() => setSearching(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  Scout someone else
                </button>
              </div>
            </div>
            <ModeSwitch mode={mode} onChange={setMode} className="mt-4 sm:max-w-md" />
            <div className="mt-5 grid gap-5 sm:grid-cols-3">
              {[
                { label: 'Overall', t: dossier.overall },
                { label: 'With White', t: dossier.sides.w },
                { label: 'With Black', t: dossier.sides.b },
              ].map((x) => (
                <div key={x.label}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <span className="text-sm text-fg-2">{x.label}</span>
                    <span
                      className={`font-narrow text-2xl font-bold tabular-nums ${
                        x.t.games === 0 ? 'text-fg-3' : x.t.score >= 60 ? 'text-win' : x.t.score <= 40 ? 'text-loss' : 'text-fg'
                      }`}
                    >
                      {x.t.games ? `${x.t.score}%` : '–'}
                    </span>
                  </div>
                  <ResultBar t={x.t} height={10} />
                  <div className="mt-1">
                    <TallyText t={x.t} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="sticky top-0 z-10 -mx-3 border-b border-line bg-canvas px-3 py-1.5 sm:-mx-6 sm:px-6">
            <DossierNav perspective={mode} />
          </div>
          <DossierLegend minGames={dossier.minGames} whose={mode === 'self' ? 'your' : 'their'} />

          {scanError && <p className="text-xs text-loss">{scanError}</p>}

          <DossierBody
            dossier={dossier}
            repertoireTargets={repertoires.map((r) => ({ id: r.id, name: r.name, color: r.color }))}
            userName={myName}
            onUserNameChange={setMyName}
            onAddLine={onAddLine}
            onEngineScan={runEngineScan}
            scanProgress={scanProgress}
            perspective={mode}
          />
        </>
      )}
    </div>
  );
}
