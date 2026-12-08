'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Crosshair, Loader2, RefreshCw, Search, X } from 'lucide-react';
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
import { DossierBody, DossierNav, ResultBar, TallyText } from '@/components/study/OpponentDossierModal';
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

const platformLabel = (p: OpponentPlatform) => (p === 'chesscom' ? 'Chess.com' : 'Lichess');

export default function ScoutView({ repertoires, sample, onSampleLoaded, onAddLine }: ScoutViewProps) {
  const [platform, setPlatform] = useState<OpponentPlatform>('chesscom');
  const [cadence, setCadence] = useState<OpponentCadence>('blitz');
  const [depth, setDepth] = useState<SampleDepth>('quick');
  const [username, setUsername] = useState('');
  const [saved, setSaved] = useState<SavedOpponent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(!sample);

  const { dossier, myName, setMyName, runEngineScan, scanProgress, scanError } = useOpponentDossier(sample);

  useEffect(() => {
    setSaved(loadSavedOpponents());
  }, []);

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
    <div className="mx-auto w-full max-w-5xl space-y-4 p-3 sm:p-6">
      {showSearch && (
        <div className="mx-auto max-w-2xl space-y-4 pt-2 sm:pt-8">
          <div className="space-y-1.5 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <Crosshair className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white [text-wrap:balance]">Know your opponent before the game</h1>
            <p className="text-sm text-gray-400 [text-wrap:balance]">
              Openings they lose with, structures they misplay, how they handle the clock and pressure, and a game plan to beat
              them. Every section is free.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(platform, username, cadence);
            }}
            className="space-y-3 rounded-xl border border-white/10 bg-[#141B29] p-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="grid shrink-0 grid-cols-2 rounded-lg border border-white/10 bg-[#0B0F17] p-0.5">
                {(['chesscom', 'lichess'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      platform === p ? 'bg-amber-400 text-stone-950' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {platformLabel(p)}
                  </button>
                ))}
              </div>
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={`${platformLabel(platform)} username`}
                  aria-label="Opponent username"
                  className="w-full rounded-lg border border-white/10 bg-[#0B0F17] py-2 pl-9 pr-3 text-sm text-white placeholder-gray-500 outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Time control</span>
                <select
                  value={cadence}
                  onChange={(e) => setCadence(e.target.value as OpponentCadence)}
                  className="w-full rounded-lg border border-white/10 bg-[#0B0F17] px-2 py-1.5 text-xs font-semibold text-gray-200 outline-none focus:border-amber-400"
                >
                  {CADENCES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="space-y-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Sample size</span>
                <div className="grid grid-cols-3 rounded-lg border border-white/10 bg-[#0B0F17] p-0.5">
                  {DEPTHS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDepth(d.id)}
                      className={`rounded-md py-1 text-[11px] font-bold tabular-nums transition-colors ${
                        depth === d.id ? 'bg-amber-400 text-stone-950' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {d.label} · {platform === 'lichess' ? d.lichess : `${d.chesscom}mo`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading || !username.trim()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-400 py-2 text-sm font-bold text-stone-950 transition-colors hover:bg-amber-300 active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
                {loading ? 'Downloading and analysing games…' : 'Scout opponent'}
              </button>
              {sample && dossier && (
                <button
                  type="button"
                  onClick={() => setSearching(false)}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-semibold text-gray-200 hover:bg-white/10"
                >
                  Back to {sample.opponent.username}
                </button>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {saved.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Recent opponents</p>
              <div className="flex flex-wrap gap-1.5">
                {saved.map((o) => (
                  <span key={opponentKey(o)} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 py-1 pl-2 pr-1 text-xs">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setPlatform(o.platform);
                        setUsername(o.username);
                        setCadence(o.cadence);
                        run(o.platform, o.username, o.cadence);
                      }}
                      className="font-semibold text-gray-200 hover:text-amber-300"
                    >
                      <span className="mr-1 text-[10px] uppercase text-gray-500">{o.platform === 'chesscom' ? 'CC' : 'LI'}</span>
                      {o.username}
                      <span className="ml-1 text-[10px] text-gray-500">{o.cadence}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaved(removeSavedOpponent(o))}
                      className="rounded p-0.5 text-gray-500 hover:bg-rose-500/20 hover:text-rose-300"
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
          {/* Profile header */}
          <div className="rounded-xl border border-white/10 bg-[#141B29] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                    {platformLabel(sample.opponent.platform)}
                  </span>
                  <h1 className="truncate text-xl font-bold tracking-tight text-white">{dossier.username}</h1>
                  {dossier.latestRating && (
                    <span className="rounded bg-white/10 px-1.5 font-mono text-xs tabular-nums text-gray-300">{dossier.latestRating}</span>
                  )}
                </div>
                <p className="mt-1 font-mono text-[11px] tabular-nums text-gray-500">
                  {dossier.overall.games} {sample.cadence === 'all' ? '' : `${sample.cadence} `}games
                  {dossier.dateRange ? ` · ${dossier.dateRange.from} → ${dossier.dateRange.to}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => run(sample.opponent.platform, sample.opponent.username, sample.cadence)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-gray-200 hover:bg-white/10"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setSearching(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-300"
                >
                  <Search className="h-3.5 w-3.5" />
                  Scout someone else
                </button>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {[
                { label: 'Overall', t: dossier.overall },
                { label: 'As White', t: dossier.sides.w },
                { label: 'As Black', t: dossier.sides.b },
              ].map((x) => (
                <div key={x.label} className="space-y-1 rounded-lg bg-white/[0.03] px-3 py-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-200">{x.label}</span>
                    <TallyText t={x.t} />
                  </div>
                  <ResultBar t={x.t} />
                </div>
              ))}
            </div>
          </div>

          <DossierNav className="sticky top-0 z-10 -mx-1 rounded-xl border border-white/10 bg-[#0B0F17]/95 px-2 py-1.5 backdrop-blur" />

          {scanError && <p className="text-xs text-rose-300">{scanError}</p>}

          <DossierBody
            dossier={dossier}
            repertoireTargets={repertoires.map((r) => ({ id: r.id, name: r.name, color: r.color }))}
            userName={myName}
            onUserNameChange={setMyName}
            onAddLine={onAddLine}
            onEngineScan={runEngineScan}
            scanProgress={scanProgress}
          />
        </>
      )}
    </div>
  );
}
