'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import { tk, type Translator } from '@/lib/i18n';
import React, { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { ChevronDown, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Cpu, ExternalLink, Loader2, Plus, CheckCircle2, RotateCcw, Zap } from 'lucide-react';
import ChessBoard from '@/components/study/ChessBoard';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { moverWinPercent } from '@/lib/chess/moveGrading';
import type { MoveClassification } from '@/lib/chess/gameReview';
import type { PositionEngineEval } from '@/lib/chess/stockfish';
import { ColumnChart, Meter, StackedBar } from '@/components/study/charts';
import {
  CompareRows,
  Empty,
  Figure,
  MoveSheet,
  ScoreColumns,
  ScoreText,
  SubHead,
  Takeaways,
  TerminationBar,
  fmtPct,
  scoreTone,
  sideName,
  type RepertoireTarget,
} from '@/components/study/OpponentDossierModal';
import type { OpponentDossier, Tally, TargetLine } from '@/lib/chess/dossier';
import { useBoardKeyNav } from '@/lib/chess/useBoardKeyNav';
import type { DossierReading } from '@/lib/chess/dossier/insights';
import {
  ago,
  endgameTable,
  gambitsAndTraps,
  movesFrom,
  newestFirst,
  psychologyRadar,
  timeControlLabel,
  timeReport,
  type GambitRow,
  type PsychDim,
} from '@/lib/chess/dossier/report';
import type { GameFacts } from '@/lib/chess/dossier/facts';
import { normalizeFen4, type OpponentGameSummary } from '@/lib/chess/opponentScout';
import { timeClassOf, TIME_CLASSES, type TimeClass } from '@/lib/chess/scoutFilters';

type Side = 'w' | 'b';
type MoveInput = Array<{ fromFen: string; toFen: string; san: string; uci: string }>;

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// ── Building blocks ─────────────────────────────────────────────────────────

/** A report panel: title row with optional hint and action, body below. Flat, hairline divided. */
export function Panel({
  id,
  title,
  hint,
  action,
  children,
  className = '',
}: {
  id: string;
  title: React.ReactNode;
  hint?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={`scout-${id}`} aria-labelledby={`scout-${id}-h`} className={`scroll-mt-24 p-4 sm:p-5 ${className}`}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id={`scout-${id}-h`} className="font-narrow text-xl font-bold text-fg">
            {title}
          </h2>
          {hint && <p className="mt-0.5 text-xs text-fg-3">{hint}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/** Wins · draws · losses as one bar with the percentages written in the wide segments. */
export function WdlBar({ t: x, height = 20, className = '' }: { t: Tally; height?: number; className?: string }) {
  const { t } = useI18n();
  if (x.games === 0) return <div className={`rounded bg-sunken ${className}`} style={{ height }} />;
  const seg = [
    { n: x.wins, cls: 'bg-win text-on-ink', label: tk('won'), shortKey: tk('W') },
    { n: x.draws, cls: 'bg-draw', label: tk('drawn'), shortKey: tk('D') },
    { n: x.losses, cls: 'bg-loss text-on-ink', label: tk('lost'), shortKey: tk('L') },
  ].filter((s) => s.n > 0);
  return (
    <div
      role="img"
      aria-label={t('{n} games: {w} won, {d} drawn, {l} lost', { n: x.games, w: x.wins, d: x.draws, l: x.losses })}
      className={`flex w-full gap-px overflow-hidden rounded ${className}`}
      style={{ height }}
    >
      {seg.map((s) => {
        const pct = Math.round((s.n / x.games) * 100);
        const text =
          height >= 16 && s.label !== 'drawn'
            ? pct >= 24
              ? `${t(s.shortKey)} ${pct}%`
              : pct >= 18
                ? `${pct}%`
                : ''
            : '';
        return (
          <div
            key={s.label}
            title={`${s.n} ${t(s.label)} (${pct}%)`}
            className={`flex min-w-[3px] items-center justify-center text-2xs font-semibold tabular-nums ${s.cls}`}
            style={{ width: `${(s.n / x.games) * 100}%` }}
          >
            {text}
          </div>
        );
      })}
    </div>
  );
}

export function SegToggle<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ id: T; label: React.ReactNode }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-surface p-0.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
            value === o.id ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-fg-2 hover:text-fg'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Disclosure({ open, onToggle, children }: { open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:bg-sunken"
    >
      {children}
      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  );
}

const resultMark = (g: OpponentGameSummary) => {
  const whiteWon = (g.result === 'win' && g.side === 'w') || (g.result === 'loss' && g.side === 'b');
  return g.result === 'draw' ? '½–½' : whiteWon ? '1–0' : '0–1';
};

/** The clock part of "Blitz 5+0", or the translated speed when the clock is unknown. */
function clockText(label: string, t: Translator): string {
  const i = label.indexOf(' ');
  return i < 0 ? t(label) : label.slice(i + 1);
}

/** "3d ago", or "today". */
function agoShort(iso: string | null, t: Translator): string {
  const a = ago(iso, undefined, t);
  return a === '–' || a === t('today') ? a : t('{time} ago', { time: a });
}

const TONE_TEXT = { good: 'text-win', neutral: 'text-fg-2', bad: 'text-loss' } as const;

// ── Psychology + recent ─────────────────────────────────────────────────────

function Radar({ dims }: { dims: PsychDim[] }) {
  const size = 240;
  const c = size / 2;
  const r = 78;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
    return [c + Math.cos(a) * r * (v / 100), c + Math.sin(a) * r * (v / 100)] as const;
  };
  const { t } = useI18n();
  const poly = dims.map((d, i) => pt(i, d.resilience ?? 0).join(',')).join(' ');
  return (
    <figure className="mx-auto w-full max-w-[300px]">
      <svg viewBox={`-44 -4 ${size + 88} ${size + 8}`} className="w-full" role="img" aria-label={dims.map((d) => `${t(d.label)} ${d.resilience ?? t('unknown')}`).join(', ')}>
        {[25, 50, 75, 100].map((ring) => (
          <polygon
            key={ring}
            points={dims.map((_, i) => pt(i, ring).join(',')).join(' ')}
            className="fill-none stroke-line"
            strokeWidth={ring === 100 ? 1 : 0.75}
            strokeDasharray={ring === 100 ? undefined : '2 3'}
          />
        ))}
        {dims.map((_, i) => {
          const [x, y] = pt(i, 100);
          return <line key={i} x1={c} y1={c} x2={x} y2={y} className="stroke-line" strokeWidth={0.75} strokeDasharray="2 3" />;
        })}
        <polygon points={poly} className="fill-win/15 stroke-win" strokeWidth={2} strokeLinejoin="round" />
        {dims.map((d, i) => {
          const [x, y] = pt(i, d.resilience ?? 0);
          return <circle key={d.id} cx={x} cy={y} r={3.2} className={d.resilience === null ? 'fill-fg-3' : 'fill-win'} />;
        })}
        {dims.map((d, i) => {
          const [x, y] = pt(i, 124);
          return (
            <text key={d.id} x={x} y={y + 4} textAnchor={Math.abs(x - c) < 4 ? 'middle' : x > c ? 'start' : 'end'} className="fill-fg text-[10.5px] font-semibold">
              {t(d.label)}
            </text>
          );
        })}
      </svg>
      <figcaption className="text-center text-2xs text-fg-3">{t('Resilience, 0–100 per dimension')}</figcaption>
    </figure>
  );
}

export function PsychologyPanel({ d, reading }: { d: OpponentDossier; reading: DossierReading }) {
  const { t } = useI18n();
  const dims = useMemo(() => psychologyRadar(d), [d]);
  const [open, setOpen] = useState(false);
  const p = d.psychology;
  return (
    <Panel id="psychology" title={t('Psychology')} hint={t('How results hold up after losses, over long sessions and against the clock.')}>
      <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Radar dims={dims} />
        <dl className="divide-y divide-line">
          {dims.map((x) => (
            <div key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-baseline gap-3 py-2">
              <dt className="text-sm font-semibold text-fg">{t(x.label)}</dt>
              <dd className="text-right font-semibold tabular-nums text-fg">{x.value}</dd>
              <dd className={`text-right text-xs ${TONE_TEXT[x.tone]}`}>{t(x.verdict)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-3">
        <Disclosure open={open} onToggle={() => setOpen((v) => !v)}>
          {open ? t('Hide breakdown') : t('Show breakdown')}
        </Disclosure>
      </div>
      {open && (
        <div className="mt-4 space-y-6 border-t border-line pt-4">
          <Takeaways items={reading.sections.psychology} />
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <SubHead>{t('By game length')}</SubHead>
              <ScoreColumns list={p.byLength} minGames={d.minGames} label={t('Score by game length')} />
            </div>
            <div>
              <SubHead>{t('By rating gap')}</SubHead>
              <ScoreColumns list={p.byRatingGap} minGames={d.minGames} label={t('Score by rating gap')} />
            </div>
            <div>
              <SubHead>{t('By time of day')}</SubHead>
              <ScoreColumns list={p.byTimeOfDay} minGames={d.minGames} label={t('Score by time of day')} />
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <SubHead>{t('Momentum')}</SubHead>
              <CompareRows
                rows={[
                  { label: t('Next game after a loss'), t: p.tilt.postLoss },
                  { label: t('Next game after a win'), t: p.tilt.postWin },
                  { label: t('Games 1–3 of a session'), t: p.session.early },
                  { label: t('Game 4+ of a session'), t: p.session.late },
                ]}
              />
            </div>
            <div className="space-y-4">
              <TerminationBar title={t('How their losses end')} map={p.terminations.losses} />
              <TerminationBar title={t('How their wins end')} map={p.terminations.wins} />
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}

export function RecentPanel({ games }: { games: OpponentGameSummary[] }) {
  const { t, tp } = useI18n();
  const sorted = useMemo(() => newestFirst(games), [games]);
  const [shown, setShown] = useState(5);
  return (
    <Panel
      id="recent"
      title={
        <>
          {t('Recent')} <span className="ml-1 text-xs font-normal tabular-nums text-fg-3">{tp(games.length, '{n} game', '{n} games')}</span>
        </>
      }
      action={
        <button
          type="button"
          onClick={() => setShown((n) => (n >= sorted.length ? 5 : n === 5 ? 25 : sorted.length))}
          className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg hover:bg-sunken"
        >
          {shown >= sorted.length ? t('Show fewer') : shown === 5 ? t('All games') : t('Show all {n}', { n: sorted.length })}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      <ul className="divide-y divide-line">
        {sorted.slice(0, shown).map((g) => (
          <li key={g.id} className="grid grid-cols-[4px_minmax(0,1fr)_auto] items-center gap-3 py-2">
            <span
              aria-label={g.side === 'w' ? t('Played White') : t('Played Black')}
              className={`h-8 w-1 rounded-sm border border-line-strong ${g.side === 'w' ? 'bg-side-w' : 'bg-side-b'}`}
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-fg" translate="no">
                {g.otherPlayer} {g.otherRating ? <span className="font-normal tabular-nums text-fg-3">({g.otherRating})</span> : null}
              </p>
              <p className="truncate text-xs text-fg-3">{g.opening ?? t('Unknown opening')}</p>
            </div>
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="hidden text-fg-3 sm:inline">{clockText(timeControlLabel(g), t)}</span>
              <span className={`w-9 text-right font-semibold ${g.result === 'win' ? 'text-win' : g.result === 'loss' ? 'text-loss' : 'text-fg-2'}`}>
                {resultMark(g)}
              </span>
              {g.url ? (
                <a href={g.url} target="_blank" rel="noreferrer" className="rounded p-1 text-fg-3 hover:bg-sunken hover:text-fg" aria-label={t('Open game against {name}', { name: g.otherPlayer })}>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="w-[22px]" />
              )}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ── Time management ─────────────────────────────────────────────────────────

export function TimePanel({ facts }: { facts: GameFacts[] }) {
  const { t, tp } = useI18n();
  const classes = useMemo(() => {
    const counts = new Map<TimeClass, number>();
    for (const f of facts) if (f.clock) counts.set(timeClassOf(f.game.timeControl), (counts.get(timeClassOf(f.game.timeControl)) ?? 0) + 1);
    return TIME_CLASSES.filter((tc) => (counts.get(tc.id) ?? 0) >= 5 && tc.id !== 'daily');
  }, [facts]);
  const [cls, setCls] = useState<TimeClass | null>(null);
  const active = cls && classes.some((c) => c.id === cls) ? cls : classes[0]?.id ?? null;
  const subset = useMemo(() => (active ? facts.filter((f) => timeClassOf(f.game.timeControl) === active) : facts), [facts, active]);
  const r = useMemo(() => timeReport(subset), [subset]);
  const [open, setOpen] = useState(false);
  const [bookSide, setBookSide] = useState<Side>('w');
  const clsLabel = TIME_CLASSES.find((tc) => tc.id === active)?.label;

  const bookList = r.bookExit[bookSide];
  const quickest = bookList.length ? bookList.reduce((a, b) => (b.exitMove > a.exitMove ? b : a)) : null;
  const shallow = bookList.length ? bookList.reduce((a, b) => (b.exitMove < a.exitMove ? b : a)) : null;

  return (
    <Panel
      id="time"
      title={t('Time management')}
      hint={clsLabel ? t('{games} of {kind} · clock data in {n}%', { games: tp(r.games, '{n} game', '{n} games'), kind: t(clsLabel).toLowerCase(), n: r.clockCoverage }) : t('{games} · clock data in {n}%', { games: tp(r.games, '{n} game', '{n} games'), n: r.clockCoverage })}
      action={
        classes.length > 1 ? (
          <SegToggle value={active ?? classes[0].id} options={classes.map((c) => ({ id: c.id, label: t(c.label) }))} onChange={setCls} label={t('Time control')} />
        ) : undefined
      }
    >
      {r.clockCoverage === 0 ? (
        <Empty>{t('No clock data in these games.')}</Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            <Figure label={t('leaves book (avg)')} value={r.bookExitMoves === null ? '–' : <>{r.bookExitMoves} <span className="text-sm font-normal text-fg-2">{t('moves')}</span></>} />
            <Figure label={t('games under 0:30')} value={fmtPct(r.under30)} tone={(r.under30 ?? 0) >= 20 ? 'text-loss' : undefined} />
            <Figure
              label={t('error rate in time trouble')}
              value={r.troubleErrorFactor === null ? '–' : `×${r.troubleErrorFactor}`}
              tone={(r.troubleErrorFactor ?? 0) >= 1.5 ? 'text-loss' : undefined}
              sub={r.troubleErrorFactor === null ? t('needs evaluations') : undefined}
            />
            <Figure label={t('instant moves out of book')} value={fmtPct(r.fastMoves)} />
          </div>
          <div className="mt-4 flex justify-end">
            <Disclosure open={open} onToggle={() => setOpen((v) => !v)}>
              {open ? t('Hide breakdown') : t('Show breakdown')}
            </Disclosure>
          </div>
          {open && (
            <div className="mt-4 grid gap-6 border-t border-line pt-4 lg:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <SubHead>{t('Book exit by opening')}</SubHead>
                  <SegToggle value={bookSide} options={[{ id: 'w', label: t('as White') }, { id: 'b', label: t('as Black') }]} onChange={setBookSide} label={t('Colour')} />
                </div>
                {bookList.length === 0 ? (
                  <Empty>{bookSide === 'w' ? t('No opening played twice as White.') : t('No opening played twice as Black.')}</Empty>
                ) : (
                  <ul className="max-h-56 divide-y divide-line overflow-y-auto pr-1">
                    {bookList.map((o) => (
                      <li key={o.name} className="flex items-baseline justify-between gap-3 py-1.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-fg">{o.name}</p>
                          <p className="text-2xs tabular-nums text-fg-3">
                            {o.eco ? `${o.eco} · ` : ''}
                            {tp(o.games, '{n} game', '{n} games')}
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums text-fg">{t('move {n}', { n: o.exitMove })}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {quickest && shallow && quickest !== shallow && (
                  <p className="mt-2 text-xs text-fg-2">
                    {(t('In the {deep} the book runs until move {a}. In the {shallow} they are on their own from move {b}, the least prepared ground.', { deep: quickest.name, a: quickest.exitMove, shallow: shallow.name, b: shallow.exitMove }))}
                  </p>
                )}
              </div>
              <div className="space-y-6">
                <div>
                  <SubHead>{t('Clock by phase')}</SubHead>
                  {r.phaseShare ? (
                    <>
                      <StackedBar
                        height={10}
                        segments={[
                          { value: r.phaseShare.opening, className: 'bg-ink/35', label: t('Opening') },
                          { value: r.phaseShare.middlegame, className: 'bg-win', label: t('Middlegame') },
                          { value: r.phaseShare.endgame, className: 'bg-fg-3', label: t('Endgame') },
                        ]}
                      />
                      <div className="mt-1.5 grid grid-cols-3 text-xs tabular-nums">
                        <span><b className="text-fg">{r.phaseShare.opening}%</b> <span className="text-fg-3">{t('opening')}</span></span>
                        <span className="text-center"><b className="text-fg">{r.phaseShare.middlegame}%</b> <span className="text-fg-3">{t('middlegame')}</span></span>
                        <span className="text-right"><b className="text-fg">{r.phaseShare.endgame}%</b> <span className="text-fg-3">{t('endgame')}</span></span>
                      </div>
                      <p className="mt-2 text-xs text-fg-2">
                        {r.endgameClock === null
                          ? t('{n}% of the clock goes in the middlegame.', { n: r.phaseShare.middlegame })
                          : t('{n}% of the clock goes in the middlegame, and they reach the endgame with about {s}s left.', { n: r.phaseShare.middlegame, s: r.endgameClock })}
                      </p>
                    </>
                  ) : (
                    <Empty>{t('No clock data.')}</Empty>
                  )}
                </div>
                <div>
                  <SubHead>{t('Under pressure')}</SubHead>
                  <div className="grid grid-cols-2 gap-4">
                    <Figure label={t('games under 0:30')} value={fmtPct(r.under30)} tone={(r.under30 ?? 0) >= 20 ? 'text-loss' : undefined} />
                    <Figure label={t('avg entry into trouble')} value={r.avgTroubleMove === null ? '–' : t('move {n}', { n: r.avgTroubleMove })} />
                    <Figure label={t('errors per 100 moves with time')} value={r.calmErrorRate === null ? '–' : r.calmErrorRate} />
                    <Figure label={t('errors per 100 moves in trouble')} value={r.troubleErrorRate === null ? '–' : r.troubleErrorRate} tone={(r.troubleErrorFactor ?? 0) >= 1.5 ? 'text-loss' : undefined} />
                  </div>
                  <p className="mt-2 text-xs tabular-nums text-fg-2">
                    {t('Loses on time')} <b className="text-fg">{r.flagLosses}</b> · {t('Wins on time')} <b className="text-fg">{r.flagWins}</b>
                  </p>
                  {r.troubleErrorFactor !== null && (
                    <p className="mt-1 text-xs text-fg-2">
                      {r.troubleErrorFactor >= 1.5
                        ? t('The clock breaks them: errors come {n}× as often in time trouble.', { n: r.troubleErrorFactor })
                        : t('They handle pressure well: the error rate barely changes in time trouble (×{n}).', { n: r.troubleErrorFactor })}
                    </p>
                  )}
                </div>
                <div>
                  <SubHead>{t('Impulsiveness')}</SubHead>
                  <div className="grid grid-cols-2 gap-4">
                    <Figure label={t('moves under 2s (out of book)')} value={fmtPct(r.fastMoves)} />
                    <Figure label={t('of serious errors were instant')} value={fmtPct(r.fastErrorShare)} tone={(r.fastErrorShare ?? 0) >= 40 ? 'text-loss' : undefined} />
                  </div>
                  {r.fastMoves !== null && r.fastErrorShare !== null && (
                    <p className="mt-2 text-xs text-fg-2">
                      {t('{a}% of out-of-book moves come in under 2 seconds, and they account for {b}% of the serious errors.', { a: r.fastMoves, b: r.fastErrorShare })}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

// ── Mistakes (engine) ───────────────────────────────────────────────────────

export function MistakesPanel({
  d,
  reading,
  onEngineScan,
  scanProgress,
}: {
  d: OpponentDossier;
  reading: DossierReading;
  onEngineScan: () => void;
  scanProgress: { done: number; total: number } | null;
}) {
  const { t } = useI18n();
  const m = d.mistakes;
  return (
    <Panel
      id="mistakes"
      title={t('Mistakes')}
      hint={t('Mistake = loses 15% win chance, blunder = 30%. Only the scouted player’s moves.')}
      action={
        d.gamesWithoutEvals > 0 ? (
          <button
            type="button"
            onClick={onEngineScan}
            disabled={scanProgress !== null}
            className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:opacity-70"
          >
            {scanProgress ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Zap className="h-3.5 w-3.5" aria-hidden="true" />}
            {scanProgress ? <span className="tabular-nums">{t('Scanning {done}/{total}', { done: scanProgress.done, total: scanProgress.total })}</span> : t('Engine scan')}
          </button>
        ) : undefined
      }
    >
      <Takeaways items={reading.sections.mistakes.filter((i) => i.id !== 'no-evals')} />
      {d.gamesWithoutEvals > 0 && (
        <p className="mb-3 text-xs text-fg-3">
          {t('{n} games have no evaluation. The scan checks the 10 most recent with cloud eval, then local Stockfish.', { n: d.gamesWithoutEvals })}
        </p>
      )}
      {!m ? (
        <Empty>{t('No evaluations yet. Run the engine scan to fill this in.')}</Empty>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-4">
              <Figure label={t('Games analysed')} value={m.games} />
              <Figure label={t('Avg accuracy')} value={m.avgAccuracy === null ? '–' : `${m.avgAccuracy}%`} />
              <Figure label={t('First mistake (median)')} value={m.firstMistakeMove === null ? '–' : t('move {n}', { n: Math.round(m.firstMistakeMove) })} />
            </div>
            <ColumnChart
              label={t('Errors per 10 moves by phase')}
              height={110}
              formatValue={(v) => v.toFixed(1)}
              data={(['opening', 'middlegame', 'endgame'] as const).map((ph) => ({
                key: ph,
                label: t(ph === 'opening' ? 'Opening' : ph === 'middlegame' ? 'Middlegame' : 'Endgame'),
                value: m.perPhase[ph].per10 ?? 0,
                highlight: ph === m.weakestPhase,
              }))}
            />
          </div>
          <div className="space-y-4">
            <div>
              <SubHead>{t('How often they err, by position')}</SubHead>
              <ul className="space-y-2">
                {[
                  { label: t('When winning'), v: m.clutch.winning },
                  { label: t('When level'), v: m.clutch.level },
                  { label: t('When losing'), v: m.clutch.losing },
                ].map((row) => (
                  <li key={row.label} className="grid grid-cols-[7rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-xs">
                    <span className="text-fg-2">{row.label}</span>
                    <Meter value={row.v ?? 0} label={`${row.label}: ${fmtPct(row.v)}`} className="bg-ink" />
                    <span className="text-right tabular-nums text-fg">{fmtPct(row.v)}</span>
                  </li>
                ))}
              </ul>
            </div>
            {m.worstMoves.length > 0 && (
              <div>
                <SubHead>{t('Biggest blunders')}</SubHead>
                <ul className="divide-y divide-line">
                  {m.worstMoves.slice(0, 5).map((x) => (
                    <li key={`${x.gameId}-${x.moveNumber}-${x.san}`} className="flex items-center justify-between gap-3 py-1.5 text-sm tabular-nums">
                      <span className="text-fg">
                        <span className="text-fg-3">{t('Move {n}', { n: x.moveNumber })}</span> <span className="mark-move font-semibold">{x.san}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-loss">−{x.loss}%</span>
                        {x.url && (
                          <a href={x.url} target="_blank" rel="noreferrer" className="rounded p-1 text-fg-3 hover:text-fg" aria-label={t('Open game, move {n}', { n: x.moveNumber })}>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}

// ── Gambits & traps ─────────────────────────────────────────────────────────

function GambitTable({ rows, empty }: { rows: GambitRow[]; empty: string }) {
  const { t } = useI18n();
  if (rows.length === 0) {
    return <p className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-xs text-fg-3">{empty}</p>;
  }
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-line text-left text-2xs font-semibold text-fg-3">
          <th className="py-1.5 font-semibold">{t('Gambit / trap')}</th>
          <th className="py-1.5 text-right font-semibold">{t('Times')}</th>
          <th className="w-[45%] py-1.5 pl-3 text-center font-semibold">{t('W · D · L after')}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((r) => (
          <tr key={`${r.kind}-${r.name}`}>
            <td className="py-2 pr-2">
              <p className="font-semibold text-fg">{r.kind === 'Trap' ? t(r.name) : r.name}</p>
              <p className="text-2xs text-fg-3">
                {t(r.kind)} · {t('as {colour}', { colour: t(sideName(r.side)) })} · {agoShort(r.last, t)}
              </p>
            </td>
            <td className="py-2 text-right font-semibold tabular-nums text-fg">{r.games}×</td>
            <td className="py-2 pl-3">
              <WdlBar t={r} height={18} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function GambitsPanels({ facts }: { facts: GameFacts[] }) {
  const { t } = useI18n();
  const { theirs, faced } = useMemo(() => gambitsAndTraps(facts), [facts]);
  return (
    <div className="grid divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
      <Panel id="gambits" title={t('Their gambits & traps')}>
        <GambitTable rows={theirs} empty={t('No gambit or known trap played by them in this sample.')} />
      </Panel>
      <Panel id="gambits-faced" title={t('Gambits & traps they face')}>
        <GambitTable rows={faced} empty={t('No gambits or traps faced.')} />
      </Panel>
    </div>
  );
}

// ── Endgames ────────────────────────────────────────────────────────────────

const GLYPH_W: Record<string, string> = { q: '♕', r: '♖', b: '♗', n: '♘' };
const GLYPH_B: Record<string, string> = { q: '♛', r: '♜', b: '♝', n: '♞' };

function Pieces({ mine, theirs, side }: { mine: string; theirs: string; side: Side }) {
  const a = side === 'w' ? GLYPH_W : GLYPH_B;
  const b = side === 'w' ? GLYPH_B : GLYPH_W;
  const str = (x: string, g: Record<string, string>) => (x ? [...x].map((c) => g[c]).join('') : side === 'w' ? '♙' : '♟');
  return (
    <span className="whitespace-nowrap text-base leading-none text-fg" aria-hidden="true">
      {str(mine, a)}
      <span className="mx-1 text-xs text-fg-3">·</span>
      {str(theirs, b)}
    </span>
  );
}

export function EndgamesPanel({ facts, d, minGames }: { facts: GameFacts[]; d: OpponentDossier; minGames: number }) {
  const { t } = useI18n();
  const { rows, reached, total } = useMemo(() => endgameTable(facts), [facts]);
  const [all, setAll] = useState(false);
  const eligible = rows.filter((r) => r.games >= minGames);
  const strongest = eligible.length ? eligible.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const weakest = eligible.length ? eligible.reduce((a, b) => (b.score < a.score ? b : a)) : null;
  const side: Side = d.sides.w.games >= d.sides.b.games ? 'w' : 'b';
  const shown = all ? rows : rows.slice(0, 6);
  return (
    <Panel id="endgames" title={t('Endgames')} hint={t('All their endgames: where they hold and where they crack.')}>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        <Figure
          label={t('Strongest')}
          value={strongest ? `${strongest.score}%` : '–'}
          tone={strongest ? scoreTone(strongest.score) : undefined}
          sub={strongest ? t(strongest.label) : t('Needs {n}+ games per type', { n: minGames })}
        />
        <Figure
          label={t('Weakest')}
          value={weakest && weakest !== strongest ? `${weakest.score}%` : '–'}
          tone={weakest && weakest !== strongest ? scoreTone(weakest.score) : undefined}
          sub={weakest && weakest !== strongest ? t(weakest.label) : undefined}
        />
        <Figure label={t('Reaches endgame')} value={total ? `${Math.round((reached / total) * 1000) / 10}%` : '–'} sub={`${reached} / ${total}`} />
        <Figure
          label={t('Score a pawn up / level / down')}
          value={
            <span className="text-base">
              <ScoreText score={d.endgames.up.games ? d.endgames.up.score : null} /> / <ScoreText score={d.endgames.equal.games ? d.endgames.equal.score : null} /> /{' '}
              <ScoreText score={d.endgames.down.games ? d.endgames.down.score : null} />
            </span>
          }
        />
      </div>
      {rows.length === 0 ? (
        <div className="mt-4">
          <Empty>{t('No game in this sample reached an endgame.')}</Empty>
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-2xs font-semibold text-fg-3">
                <th className="hidden py-1.5 font-semibold sm:table-cell">{t('Pieces')}</th>
                <th className="py-1.5 font-semibold">{t('Type')}</th>
                <th className="w-[34%] py-1.5 font-semibold">{t('Result split')}</th>
                <th className="py-1.5 text-right font-semibold">{t('Score')}</th>
                <th className="py-1.5 pl-3 text-right font-semibold">{t('Games')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <tr key={r.key} className={r.games < minGames ? 'text-fg-2' : ''}>
                  <td className="hidden py-2 pr-3 sm:table-cell">
                    <Pieces mine={r.mine} theirs={r.theirs} side={side} />
                  </td>
                  <td className="py-2 pr-3 font-semibold text-fg">{t(r.label)}</td>
                  <td className="py-2 pr-3">
                    <WdlBar t={r} height={18} className={r.games < minGames ? 'opacity-50' : ''} />
                  </td>
                  <td className="py-2 text-right">
                    <ScoreText score={r.score} tally={r} />
                  </td>
                  <td className="py-2 pl-3 text-right tabular-nums text-fg-3">{r.games}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 6 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 text-xs font-semibold text-ink hover:underline">
              {all ? t('Show fewer') : t('Show all {n} endgame types', { n: rows.length })}
            </button>
          )}
        </div>
      )}
    </Panel>
  );
}

// ── Repertoire ──────────────────────────────────────────────────────────────

type RepTab = 'openings' | 'structures' | 'lines' | 'errors';

export function RepertoirePanel({
  games,
  d,
  reading,
  repertoireTargets,
  onAddLine,
}: {
  games: OpponentGameSummary[];
  d: OpponentDossier;
  reading: DossierReading;
  repertoireTargets: RepertoireTarget[];
  onAddLine: (moves: MoveInput, repertoireId: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const [tab, setTab] = useState<RepTab>('openings');
  const [side, setSide] = useState<Side>(d.sides.w.games >= d.sides.b.games ? 'w' : 'b');
  const [path, setPath] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);

  const positions = useMemo(() => {
    const c = new Chess();
    const out = [{ fen: c.fen(), from: '', to: '' }];
    for (const san of path) {
      try {
        const m = c.move(san);
        out.push({ fen: c.fen(), from: m.from, to: m.to });
      } catch {
        break;
      }
    }
    return out;
  }, [path]);
  const at = positions[Math.min(cursor, positions.length - 1)];
  const fen = at?.fen ?? START_FEN;
  const { total, moves } = useMemo(() => movesFrom(games, side, normalizeFen4(fen)), [games, side, fen]);

  const play = (san: string) => {
    const next = [...path.slice(0, cursor), san];
    setPath(next);
    setCursor(next.length);
  };
  const switchSide = (s: Side) => {
    setSide(s);
    setPath([]);
    setCursor(0);
  };

  useBoardKeyNav({
    enabled: tab === 'openings' && path.length > 0,
    onPrev: () => setCursor((c) => Math.max(0, c - 1)),
    onNext: () => setCursor((c) => Math.min(path.length, c + 1)),
    onFirst: () => setCursor(0),
    onLast: () => setCursor(path.length),
  });

  const [engineOn, setEngineOn] = useState(true);
  const [engineEval, setEngineEval] = useState<PositionEngineEval | null>(null);
  const [engineLoading, setEngineLoading] = useState(false);

  useEffect(() => {
    if (tab !== 'openings' || !engineOn) {
      setEngineLoading(false);
      return;
    }
    let cancelled = false;
    setEngineLoading(true);
    import('@/lib/chess/stockfish')
      .then(({ evaluateFenWithStockfish }) => evaluateFenWithStockfish(fen, 16))
      .then((res) => {
        if (!cancelled) {
          setEngineEval(res);
          setEngineLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEngineEval(null);
          setEngineLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fen, tab, engineOn]);

  const moveClassifications = useMemo(() => {
    const map = new Map<string, MoveClassification>();
    if (!engineOn || !engineEval || engineEval.fen !== fen) return map;
    const turn: 'white' | 'black' = fen.split(' ')[1] === 'b' ? 'black' : 'white';
    const top1 = engineEval.topLines?.[0];
    const bestWin = top1 ? moverWinPercent(top1.cp ?? top1.scoreCp, top1.mate, turn) : moverWinPercent(engineEval.scoreCp, engineEval.mate, turn);
    if (engineEval.bestMoveUci) map.set(engineEval.bestMoveUci, 'best');
    for (const line of engineEval.topLines ?? []) {
      if (!line.moveUci) continue;
      if (line.moveUci === engineEval.bestMoveUci) {
        map.set(line.moveUci, 'best');
        continue;
      }
      const lineWin = moverWinPercent(line.cp ?? line.scoreCp, line.mate, turn);
      const drop = Math.max(0, bestWin - lineWin);
      const cls: MoveClassification =
        drop < 2 ? 'excellent' : drop < 5 ? 'good' : drop < 10 ? 'inaccuracy' : drop < 20 ? 'mistake' : 'blunder';
      map.set(line.moveUci, cls);
    }
    return map;
  }, [engineOn, engineEval, fen]);

  const arrows = [
    ...moves.slice(0, 3).map((m, i) => ({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), color: i === 0 ? 'blue' : 'paleGrey' })),
    ...(engineOn && engineEval?.fen === fen && engineEval.bestMoveUci
      ? [{ from: engineEval.bestMoveUci.slice(0, 2), to: engineEval.bestMoveUci.slice(2, 4), color: 'green' }]
      : []),
  ];
  const navBtn = 'rounded-md p-2 text-fg-2 transition-colors hover:bg-sunken hover:text-fg disabled:opacity-35';

  const tabs: Array<{ id: RepTab; label: string }> = [
    { id: 'openings', label: t('Openings') },
    { id: 'structures', label: t('Structures') },
    { id: 'lines', label: t('Prep lines') },
    { id: 'errors', label: t('Opening errors') },
  ];

  return (
    <Panel
      id="repertoire"
      title={
        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {t('Repertoire')}
          <span className="flex flex-wrap items-baseline gap-x-1 text-sm font-normal" role="tablist" aria-label={t('Repertoire views')}>
            {tabs.map((tb, i) => (
              <React.Fragment key={tb.id}>
                {i > 0 && <span className="text-fg-3" aria-hidden="true">·</span>}
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === tb.id}
                  onClick={() => setTab(tb.id)}
                  className={`rounded px-1 font-semibold transition-colors ${tab === tb.id ? 'text-fg underline decoration-ink decoration-2 underline-offset-4' : 'text-fg-2 hover:text-fg'}`}
                >
                  {tb.label}
                </button>
              </React.Fragment>
            ))}
          </span>
        </span>
      }
      action={
        tab === 'openings' ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEngineOn((v) => !v)}
              aria-pressed={engineOn}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                engineOn
                  ? 'border-win/50 bg-win/12 text-win'
                  : 'border-line-strong bg-surface text-fg-2 hover:text-fg'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Engine')}
            </button>
            <SegToggle
              value={side}
              options={[
                { id: 'w', label: t('They play White') },
                { id: 'b', label: t('They play Black') },
              ]}
              onChange={switchSide}
              label={t('Colour')}
            />
          </div>
        ) : undefined
      }
    >
      {tab === 'openings' && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
          <div>
            <div>
              <ChessBoard
                fen={fen}
                orientation={side === 'w' ? 'white' : 'black'}
                lastMove={at && at.from ? { from: at.from, to: at.to } : null}
                arrows={arrows}
                onMove={(m) => play(m.san)}
              />
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center rounded-lg border border-line bg-surface p-0.5">
                <button type="button" className={navBtn} onClick={() => setCursor(0)} disabled={cursor === 0} aria-label={t('Start position')}>
                  <ChevronFirst className="h-4 w-4" />
                </button>
                <button type="button" className={navBtn} onClick={() => setCursor((c) => Math.max(0, c - 1))} disabled={cursor === 0} aria-label={t('Previous move')}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" className={navBtn} onClick={() => setCursor((c) => Math.min(path.length, c + 1))} disabled={cursor >= path.length} aria-label={t('Next move')}>
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button type="button" className={navBtn} onClick={() => setCursor(path.length)} disabled={cursor >= path.length} aria-label={t('Last move')}>
                  <ChevronLast className="h-4 w-4" />
                </button>
              </div>
              <button type="button" className={`${navBtn} inline-flex items-center gap-1 text-xs font-semibold`} onClick={() => switchSide(side)} disabled={path.length === 0}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {t('Reset')}
              </button>
            </div>
            {path.length > 0 && (
              <MoveSheet
                sans={path}
                activePly={cursor > 0 ? cursor - 1 : -1}
                onSelectPly={(ply) => setCursor(ply + 1)}
                className="mt-2"
              />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-fg">
              {t('Explore the repertoire')} <span className="font-normal text-fg-3">{t('every move played, ranked by frequency')}</span>
            </p>
            {engineOn && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-sunken px-3 py-1.5 text-xs tabular-nums">
                {engineLoading && engineEval?.fen !== fen ? (
                  <span className="inline-flex items-center gap-1.5 text-fg-3">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    {t('Evaluating position…')}
                  </span>
                ) : engineEval && engineEval.fen === fen ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded bg-surface px-1.5 py-0.5 font-mono font-bold text-fg">
                      {engineEval.mate != null
                        ? `${engineEval.mate > 0 ? '+' : '-'}M${Math.abs(engineEval.mate)}`
                        : `${engineEval.scoreCp >= 0 ? '+' : ''}${(engineEval.scoreCp / 100).toFixed(2)}`}
                    </span>
                    {engineEval.bestMoveSan && (
                      <span className="text-fg-2">
                        {t('Best:')} <span className="font-mono font-semibold text-win">{engineEval.bestMoveSan}</span>
                      </span>
                    )}
                    <span className="text-2xs text-fg-3">d{engineEval.depth}</span>
                  </div>
                ) : (
                  <span className="text-fg-3">{t('Engine unavailable for this position.')}</span>
                )}
              </div>
            )}
            <p className="mt-2 border-y border-line py-2 text-xs tabular-nums text-fg-2">
              {total.games === 0 ? (
                t('No game reached this position.')
              ) : (
                <>
                  {t('{n} games in this line: wins {w}%, draws {d}%, losses {l}%', { n: total.games, w: Math.round((total.wins / total.games) * 100), d: Math.round((total.draws / total.games) * 100), l: Math.round((total.losses / total.games) * 100) })}
                </>
              )}
            </p>
            {moves.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr className="text-left text-2xs font-semibold text-fg-3">
                      <th className="py-2 font-semibold">{t('Move')}</th>
                      <th className="py-2 text-right font-semibold">{t('Games')}</th>
                      <th className="py-2 text-right font-semibold">{t('Last played')}</th>
                      <th className="w-[40%] py-2 pl-3 font-semibold">{t('Wins · draws · losses')}</th>
                      <th className="py-2 text-right font-semibold">{t('Performance')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {moves.map((m) => {
                      const ply = cursor;
                      const label = `${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? '.' : '…'} ${m.san}`;
                      return (
                        <tr key={m.san} className="cursor-pointer hover:bg-sunken" onClick={() => play(m.san)}>
                          <td className="py-1.5">
                            <div className="flex items-center gap-1.5">
                              <button type="button" className="font-semibold text-fg hover:text-ink" onClick={() => play(m.san)}>
                                {label}
                              </button>
                              {moveClassifications.has(m.uci) && (
                                <ClassificationIcon classification={moveClassifications.get(m.uci)!} size={16} />
                              )}
                            </div>
                          </td>
                          <td className="py-1.5 text-right tabular-nums text-fg-2">{m.games}</td>
                          <td className="py-1.5 text-right tabular-nums text-fg-3">{ago(m.last, undefined, t)}</td>
                          <td className="py-1.5 pl-3">
                            <WdlBar t={m} height={18} />
                          </td>
                          <td className="py-1.5 text-right">
                            <ScoreText score={m.score} tally={m} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'structures' && (
        <div>
          <Takeaways items={reading.sections.structures} />
          <p className="mb-3 text-xs text-fg-3">
            {t('Identified in {n} of {total} games. “With” means they own the structure.', { n: d.structures.classified, total: d.overall.games })}
          </p>
          {d.structures.list.length === 0 ? (
            <Empty>{t('No recognisable structure yet.')}</Empty>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-2xs font-semibold text-fg-3">
                  <th className="py-1.5 font-semibold">{t('Structure')}</th>
                  <th className="py-1.5 text-right font-semibold">{t('Games')}</th>
                  <th className="w-[40%] py-1.5 pl-3 font-semibold">{t('W · D · L (%)')}</th>
                  <th className="py-1.5 text-right font-semibold">{t('Score')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {d.structures.list.slice(0, 10).map((st) => (
                  <tr key={`${st.id}-${st.role}`} className="align-top">
                    <td className="py-2 pr-2">
                      <p className="font-semibold text-fg">
                        {t(st.name)}
                        {st.role !== 'neutral' && <span className="ml-1.5 text-xs font-normal text-fg-3">{st.role === 'with' ? t('with') : t('against')}</span>}
                      </p>
                      {st.plan && <p className="text-xs text-fg-2">{t('Plan: {plan}', { plan: t(st.plan) })}</p>}
                    </td>
                    <td className="py-2 text-right tabular-nums text-fg-2">{st.games}</td>
                    <td className="py-2 pl-3">
                      <WdlBar t={st} height={18} className={st.lowSample ? 'opacity-50' : ''} />
                    </td>
                    <td className="py-2 text-right">
                      <ScoreText score={st.score} tally={st} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'lines' && <PrepLines d={d} repertoireTargets={repertoireTargets} onAddLine={onAddLine} />}

      {tab === 'errors' && (
        <div>
          <Takeaways items={reading.sections.errors} />
          {d.openingErrors.length === 0 ? (
            <Empty>{d.mistakes ? t('No repeated opening error found.') : t('No repeated opening error found. Without engine evaluations only results are used.')}</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {d.openingErrors.map((e) => {
                const start = Math.max(0, e.line.length - 6);
                return (
                  <li key={`${e.side}-${e.line.join(' ')}-${e.san}`} className="py-2.5 first:pt-0 last:pb-0">
                    <MoveSheet sans={[...e.line.slice(start), e.san]} startPly={start} markPly={e.line.length} />
                    <p className="mt-1 text-xs tabular-nums text-fg-3">
                      {t('As {colour}, {count} of {reached} times.', { colour: t(sideName(e.side)), count: e.count, reached: e.reached })}{' '}
                      {e.kind === 'eval' ? t('Loses {n}% win chance on average.', { n: e.avgLoss ?? 0 }) : <>{t('Their score afterwards:')} <ScoreText score={e.score} /></>}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </Panel>
  );
}

function PrepLines({
  d,
  repertoireTargets,
  onAddLine,
}: {
  d: OpponentDossier;
  repertoireTargets: RepertoireTarget[];
  onAddLine: (moves: MoveInput, repertoireId: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const [adding, setAdding] = useState<string | null>(null);
  const [target, setTarget] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const lines: TargetLine[] = [...d.targetLines.w, ...d.targetLines.b];

  const add = async (line: TargetLine, key: string, repertoireId: string) => {
    setAdding(key);
    setError(null);
    try {
      await onAddLine(line.moves, repertoireId);
      setAdded((prev) => ({ ...prev, [key]: repertoireTargets.find((r) => r.id === repertoireId)?.name ?? t('repertoire') }));
    } catch {
      setError(t('Could not add the line. Try again.'));
    } finally {
      setAdding(null);
    }
  };

  if (lines.length === 0) return <Empty>{t('Not enough repeated games to suggest a line.')}</Empty>;
  return (
    <>
      <p className="mb-3 text-xs text-fg-3">
        {t('Their most frequent moves, then the reply that scored best against them (highlighted).')}
      </p>
      <ul className="divide-y divide-line">
        {lines.map((line, idx) => {
          const key = `${line.opponentSide}-${idx}`;
          const yourSide: Side = line.opponentSide === 'w' ? 'b' : 'w';
          const targets = repertoireTargets.filter((r) => (r.color === 'black' ? 'b' : 'w') === yourSide);
          const targetId = target[key] ?? targets[0]?.id ?? '';
          const canAdd = targets.length > 0 && targetId !== '';
          return (
            <li key={key} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <p className="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-xs text-fg-3">
                  <span className="font-semibold text-fg-2">{yourSide === 'w' ? t('You have White') : t('You have Black')}</span>
                  <span>{line.note}</span>
                  {line.score !== null && (
                    <span className="tabular-nums">
                      {t('Full line: {n} games, their score', { n: line.games })} <ScoreText score={line.score} />
                    </span>
                  )}
                </p>
                <MoveSheet sans={line.moves.map((x) => x.san)} markPly={line.moves.length - 1} />
              </div>
              <div className="flex shrink-0 items-center gap-2">
                  {targets.length > 1 && (
                    <select
                      value={targetId}
                      onChange={(e) => setTarget((prev) => ({ ...prev, [key]: e.target.value }))}
                      aria-label={t('Repertoire to add to')}
                      className="max-w-[180px] rounded-lg border border-line bg-surface px-2 py-1.5 text-xs text-fg"
                    >
                      {targets.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    disabled={!canAdd || adding !== null || !!added[key]}
                    onClick={() => add(line, key, targetId)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {adding === key ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : added[key] ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-win" aria-hidden="true" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {added[key] ? t('Added to {name}', { name: added[key] }) : !canAdd ? (yourSide === 'w' ? t('No White repertoire') : t('No Black repertoire')) : targets.length === 1 ? t('Add to {name}', { name: targets[0].name }) : t('Add to repertoire')}
                  </button>
                </div>
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-xs text-loss">
          {error}
        </p>
      )}
    </>
  );
}

export { resultMark };
