'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Cpu, Loader2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/components/i18n/I18nProvider';
import type { ImportedGame } from '@/types/chess';
import { countDueMistakes, openPractice } from '@/lib/chess/mistakeDeck';
import { findPlayerMistakes } from '@/lib/chess/mistakes';
import { getMistakeScanSnapshot, startMistakeBackgroundScan, subscribeMistakeScan } from '@/lib/chess/mistakeScanStore';
import { THEMES, themeOf, type ThemeId } from '@/lib/chess/mistakeThemes';
import { loadMyGames, SCAN_BATCH } from '@/lib/chess/myGames';
import type { OpponentGameSummary } from '@/lib/chess/opponentScout';
import { buildSkillProfile, type Axis, type SkillProfile } from '@/lib/chess/skillProfile';

/** Long enough to reach most endgames. */
const SCAN_PLIES = 120;
const pause = () => new Promise<void>((r) => setTimeout(r));

interface Loaded {
  profile: SkillProfile;
  analysed: OpponentGameSummary[];
  waiting: OpponentGameSummary[];
  waitingTotal: number;
}

/** What the user's analysed games say about them, and the way from each weakness to practice. */
export default function SkillProfilePanel({ games, loading }: { games: Array<{ game: ImportedGame; color: 'white' | 'black' }>; loading: boolean }) {
  const { t, tp } = useI18n();
  const router = useRouter();
  const [data, setData] = useState<Loaded | null>(null);
  const due = useLiveQuery(() => countDueMistakes(), []) ?? 0;
  const { scan, scanError, evalOverrides } = useSyncExternalStore(subscribeMistakeScan, getMistakeScanSnapshot, getMistakeScanSnapshot);
  const scannedCount = evalOverrides.size;
  const opening = useRef(false);

  useEffect(() => {
    if (loading) return;
    const stop = new AbortController();
    void (async () => {
      const mine = await loadMyGames(games, stop.signal);
      if (!mine) return;
      const profile = await buildSkillProfile(mine.analysed, pause);
      if (!stop.signal.aborted) setData({ ...mine, profile });
    })();
    return () => stop.abort();
  }, [games, loading, scannedCount]);

  const practise = (theme: ThemeId, label: string) => {
    if (!data || opening.current) return;
    opening.current = true;
    const list = data.analysed
      .flatMap((g) => findPlayerMistakes(g))
      .filter((m) => themeOf(m) === theme)
      .sort((a, b) => b.loss - a.loss);
    openPractice(label, list);
    router.push('/mistakes');
  };

  const analyse = data && data.waiting.length > 0 && (
    <button
      type="button"
      disabled={!!scan}
      onClick={() => void startMistakeBackgroundScan(data.waiting, SCAN_BATCH, SCAN_PLIES, t('The engine analysis failed. Try again in a moment.'))}
      className="btn-tactile inline-flex items-center gap-1.5 px-3 text-xs disabled:opacity-60"
    >
      {scan ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Cpu className="h-3.5 w-3.5" aria-hidden="true" />}
      {scan
        ? t('Analysing… {done}/{total} positions', { done: scan.done, total: scan.total })
        : t('Analyse {n} more of {total} unanalysed games', { n: data.waiting.length, total: data.waitingTotal })}
    </button>
  );

  const p = data?.profile;
  return (
    <section aria-labelledby="skill-profile" className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="skill-profile" className="text-base font-semibold text-fg">{t('Your strengths and weaknesses')}</h2>
          {p && p.games > 0 && (
            <p className="text-xs tabular-nums text-fg-2">{tp(p.games, 'From your latest analysed game', 'From your latest {n} analysed games')}</p>
          )}
        </div>
        {p && p.games > 0 && analyse}
      </div>
      {scanError && <p className="mt-2 text-xs text-loss">{scanError}</p>}

      {!p ? (
        <p className="mt-4 inline-flex items-center gap-2 text-sm text-fg-2" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t('Reading your games…')}
        </p>
      ) : p.games === 0 ? (
        <div className="mt-4 space-y-3">
          <p className="max-w-prose text-sm text-fg-2">
            {data.waitingTotal > 0
              ? t('None of these games is analysed yet. Stockfish can check your latest ones on this device; it takes a few minutes.')
              : t('Connect an account, import a PGN or scan a scoresheet, and your profile appears here.')}
          </p>
          {analyse}
        </div>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-y border-line py-3 sm:grid-cols-4">
            <Figure label={t('Games analysed')} value={String(p.games)} />
            <Figure label={t('Average accuracy')} value={p.accuracy === null ? '–' : `${p.accuracy}%`} />
            <Figure
              label={t('Won positions converted')}
              value={p.conversion.rate === null ? '–' : `${p.conversion.rate}%`}
              note={p.conversion.chances > 0 ? t('{a} of {b} games', { a: p.conversion.won, b: p.conversion.chances }) : undefined}
            />
            <div>
              <dt className="text-xs text-fg-2">{t('Mistakes due today')}</dt>
              <dd className="text-2xl font-bold tabular-nums text-fg">{due}</dd>
              {due > 0 && (
                <dd>
                  <button type="button" onClick={() => router.push('/mistakes')} className="text-xs font-semibold text-ink hover:underline">
                    {t('Practice now')}
                  </button>
                </dd>
              )}
            </div>
          </dl>

          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,300px)_1fr]">
            <AxisRadar axes={p.axes} />
            <div className="self-center">
              <div>
                <h3 className="text-sm font-semibold text-fg">{t('By phase')}</h3>
                <ul className="mt-2 space-y-2">
                  {p.phases.map((ph) => (
                    <li key={ph.id} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
                      <span className="text-fg">{t(ph.label)}</span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                        <span className="block h-full rounded-full bg-win" style={{ width: `${ph.accuracy ?? 0}%` }} />
                      </span>
                      <span className="text-right tabular-nums">
                        <span className="font-semibold text-fg">{ph.accuracy === null ? t('Not enough moves') : `${ph.accuracy}%`}</span>
                        <span className="block text-2xs text-fg-3">{tp(ph.mistakes, '{n} mistake in {m} moves', '{n} mistakes in {m} moves', { m: ph.moves })}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-x-8 gap-y-5 border-t border-line pt-4 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-fg">{t('What you do well')}</h3>
              {p.strengths.length === 0 ? (
                <p className="mt-2 text-xs text-fg-2">{t('Nothing stands out yet. More analysed games will show it.')}</p>
              ) : (
                <ul className="mt-1 divide-y divide-line">
                  {p.strengths.map((s) => (
                    <li key={s.id} className="flex items-baseline justify-between gap-3 py-2">
                      <span className="text-sm text-fg">{t(s.label)}</span>
                      <span className="shrink-0 text-right text-xs tabular-nums text-fg-2">
                        <strong className="text-win">{s.value}%</strong>{' '}
                        {s.unit === 'moves' ? t('in {n} moves', { n: s.n }) : s.unit === 'games' ? t('in {n} games', { n: s.n }) : t('in {n} chances', { n: s.n })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-fg">{t('What costs you most')}</h3>
              {p.weaknesses.length === 0 ? (
                <p className="mt-2 text-xs text-fg-2">{t('No mistake comes back often in these games.')}</p>
              ) : (
                <ul className="mt-1 divide-y divide-line">
                  {p.weaknesses.map((w) => (
                    <li key={w.theme}>
                      <button
                        type="button"
                        title={t(THEMES[w.theme].principle)}
                        onClick={() => practise(w.theme, w.label)}
                        className="group flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm text-fg group-hover:underline">{t(w.label)}</span>
                          <span className="block text-xs tabular-nums text-fg-2">
                            {t('{n} times in {g} games, {loss}% of winning chances lost each time', { n: w.positions, g: w.games, loss: w.avgLoss })}
                          </span>
                        </span>
                        <span className="inline-flex shrink-0 items-center text-xs font-semibold text-ink">
                          {t('Practice')}
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-xs text-fg-2">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums text-fg">{value}</dd>
      {note && <dd className="text-xs tabular-nums text-fg-2">{note}</dd>}
    </div>
  );
}

/** Six axes, 0–100. An axis without enough data keeps its name and has no point. */
function AxisRadar({ axes }: { axes: Axis[] }) {
  const { t } = useI18n();
  const C = 120;
  const pt = (i: number, v: number, r = 78) => {
    const a = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
    return [C + Math.cos(a) * r * (v / 100), C + Math.sin(a) * r * (v / 100)] as const;
  };
  const known = axes.flatMap((a, i) => (a.value === null ? [] : [pt(i, a.value)]));
  return (
    <div>
      <svg viewBox="-44 4 328 232" className="mx-auto w-full max-w-[300px]" aria-hidden="true">
        {[25, 50, 75, 100].map((ring) => (
          <polygon key={ring} points={axes.map((_, i) => pt(i, ring).join(',')).join(' ')} className="fill-none stroke-line" strokeWidth={ring === 100 ? 1 : 0.75} strokeDasharray={ring === 100 ? undefined : '2 3'} />
        ))}
        {axes.map((a, i) => {
          const [x, y] = pt(i, 100);
          return <line key={a.id} x1={C} y1={C} x2={x} y2={y} className="stroke-line" strokeWidth={0.75} strokeDasharray="2 3" />;
        })}
        {known.length > 1 && <polygon points={known.map((k) => k.join(',')).join(' ')} className="fill-win/15 stroke-win" strokeWidth={2} strokeLinejoin="round" />}
        {known.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3.2} className="fill-win" />
        ))}
        {axes.map((a, i) => {
          const [x, y] = pt(i, 100, 96);
          const name = t(a.label);
          // A long name takes two lines beside its corner.
          const cut = name.length > 11 ? name.lastIndexOf(' ', Math.ceil(name.length / 2) + 1) : -1;
          const lines = cut > 0 ? [name.slice(0, cut), name.slice(cut + 1)] : [name];
          return (
            <text key={a.id} x={x} y={y + 2 - (lines.length - 1) * 6} textAnchor={Math.abs(x - C) < 4 ? 'middle' : x > C ? 'start' : 'end'} className="fill-fg text-[11px] font-semibold">
              {lines.map((l, n) => (
                <tspan key={n} x={x} dy={n === 0 ? 0 : 13}>
                  {l}
                </tspan>
              ))}
              <tspan className={a.value === null ? 'fill-fg-3' : 'fill-fg-2'}> {a.value ?? '–'}</tspan>
            </text>
          );
        })}
      </svg>
      <details className="mt-1 text-xs text-fg-2">
        <summary className="cursor-pointer py-1 font-semibold">{t('How each axis is measured')}</summary>
        <dl className="mt-1 space-y-1.5">
          {axes.map((a) => (
            <div key={a.id}>
              <dt className="inline font-semibold text-fg">
                {t(a.label)} {a.value === null ? t('(not enough games)') : a.value}:
              </dt>{' '}
              <dd className="inline">{t(a.meaning)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
