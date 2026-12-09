'use client';

import { tk } from '@/lib/i18n';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, ExternalLink, Loader2, Plus, X, Zap } from 'lucide-react';
import { ColumnChart, LegendDot, Meter, StackedBar } from './charts';
import type { ChessColor } from '@/types/chess';
import { formatLine } from '@/lib/chess/dossier';
import { readDossier, type Insight, type Perspective, type ProfileDimension } from '@/lib/chess/dossier/insights';
import type {
  BucketStat,
  OpponentDossier,
  PlanItem,
  Tally,
  TargetLine,
} from '@/lib/chess/dossier';

type Side = 'w' | 'b';
type MoveInput = Array<{ fromFen: string; toFen: string; san: string; uci: string }>;

export interface RepertoireTarget {
  id: string;
  name: string;
  color: ChessColor;
}

export interface DossierBodyProps {
  dossier: OpponentDossier;
  /** Repertoires a prep line can be added to; filtered by colour per line. */
  repertoireTargets: RepertoireTarget[];
  userName: string;
  onUserNameChange: (name: string) => void;
  onAddLine: (moves: MoveInput, repertoireId: string) => Promise<void>;
  onEngineScan: () => Promise<void>;
  scanProgress: { done: number; total: number } | null;
  /** Hunter: preparing to play them. Self: the scouted player is you. */
  perspective?: Perspective;
}

interface Props extends DossierBodyProps {
  onClose: () => void;
}

export const sideName = (s: Side) => (s === 'w' ? tk('White') : tk('Black'));

/** Scores are the scouted player's: green where it goes well for them, red where it goes badly. */
export function scoreTone(score: number | null | undefined): string {
  if (score === null || score === undefined) return 'text-fg-2';
  if (score >= 60) return 'text-win';
  if (score <= 40) return 'text-loss';
  return 'text-fg';
}

function scoreFill(score: number): string {
  if (score >= 60) return 'bg-win';
  if (score <= 40) return 'bg-loss';
  return 'bg-draw';
}

/** The scouted player's results as one bar: wins green, draws grey, losses red. */
export function ResultBar({ t: x, height = 8 }: { t: Tally; height?: number }) {
  const { t } = useI18n();
  return (
    <StackedBar
      height={height}
      label={t('{n} games: {w} won, {d} drawn, {l} lost; score {score}%', { n: x.games, w: x.wins, d: x.draws, l: x.losses, score: x.score })}
      segments={[
        { value: x.wins, className: 'bg-win', label: t('Won') },
        { value: x.draws, className: 'bg-draw', label: t('Draw') },
        { value: x.losses, className: 'bg-loss', label: t('Lost') },
      ]}
    />
  );
}

/** Scoresheet marks: 1 / ½ / 0 counts. */
export function TallyText({ t: x }: { t: Tally }) {
  const { tp } = useI18n();
  return (
    <span className="text-xs tabular-nums text-fg-3">
      <span className="text-fg-2">{tp(x.games, '{n} game', '{n} games')}</span>, {x.wins}/{x.draws}/{x.losses}
    </span>
  );
}

export function ScoreText({ score, className = '' }: { score: number | null | undefined; className?: string }) {
  return (
    <span className={`font-semibold tabular-nums ${scoreTone(score)} ${className}`}>
      {score === null || score === undefined ? '–' : `${score}%`}
    </span>
  );
}

export function Section({
  id,
  title,
  hint,
  children,
  className = '',
  action,
}: {
  id: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <section
      id={`dossier-${id}`}
      aria-labelledby={`dossier-${id}-h`}
      className={`scroll-mt-20 rounded-xl border border-line bg-surface p-4 sm:p-5 ${className}`}
    >
      <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id={`dossier-${id}-h`} className="font-narrow text-lg font-bold text-fg">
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

export function SubHead({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2 text-sm font-semibold text-fg-2">{children}</h3>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-xs text-fg-3">{children}</p>;
}

/** A labelled figure: number large, label small underneath. */
export function Figure({ label, value, tone, sub }: { label: string; value: React.ReactNode; tone?: string; sub?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className={`font-narrow text-2xl font-bold leading-tight tabular-nums ${tone ?? 'text-fg'}`}>{value}</div>
      <div className="text-xs text-fg-3">{label}</div>
      {sub && <div className="mt-0.5 text-2xs text-fg-3">{sub}</div>}
    </div>
  );
}

/**
 * Frequency × result row: the track length is how often they play it,
 * the colours inside are how it went for them.
 */
export function FreqRow({
  label,
  sub,
  t,
  maxGames,
  flag,
}: {
  label: React.ReactNode;
  sub?: React.ReactNode;
  t: Tally;
  maxGames: number;
  flag?: 'weak' | 'strong' | null;
}) {
  const { t: tr } = useI18n();
  const width = maxGames > 0 ? Math.max(6, (t.games / maxGames) * 100) : 0;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-1.5">
      <div className="min-w-0">
        <p className="truncate text-sm text-fg">
          {label}
          {flag === 'weak' && (
            <span className="ml-2 rounded bg-loss/12 px-1.5 py-px text-2xs font-semibold text-loss">{tr('weak spot')}</span>
          )}
          {flag === 'strong' && (
            <span className="ml-2 rounded bg-win/12 px-1.5 py-px text-2xs font-semibold text-win">{tr('strongest')}</span>
          )}
        </p>
        {sub && <p className="truncate text-2xs text-fg-3">{sub}</p>}
      </div>
      <div className="flex items-baseline gap-2 text-xs">
        <span className="tabular-nums text-fg-3">{t.games}</span>
        <ScoreText score={t.score} className="w-9 text-right" />
      </div>
      <div className="col-span-2" style={{ width: `${width}%` }}>
        <ResultBar t={t} height={7} />
      </div>
    </li>
  );
}

/** Moves set in scoresheet rhythm, one cell per full move, the key move highlighted. */
export function MoveSheet({
  sans,
  startPly = 0,
  markPly,
  className = '',
}: {
  sans: string[];
  startPly?: number;
  /** Absolute ply index (0 = White's first move) to highlight. */
  markPly?: number;
  className?: string;
}) {
  const cells: Array<{ n: number; w: { san: string; ply: number } | null; b: { san: string; ply: number } | null }> = [];
  sans.forEach((san, i) => {
    const ply = startPly + i;
    const n = Math.floor(ply / 2) + 1;
    let cell = cells[cells.length - 1];
    if (!cell || cell.n !== n) {
      cell = { n, w: null, b: null };
      cells.push(cell);
    }
    if (ply % 2 === 0) cell.w = { san, ply };
    else cell.b = { san, ply };
  });
  const mv = (m: { san: string; ply: number } | null) =>
    m ? <span className={m.ply === markPly ? 'mark-move font-semibold' : ''}>{m.san}</span> : <span className="text-fg-3">…</span>;
  return (
    <ol className={`flex flex-wrap gap-y-1 text-sm tabular-nums ${className}`} aria-label={formatLine(sans, startPly)}>
      {cells.map((c) => (
        <li key={c.n} className="flex items-baseline border-r border-line px-2 first:pl-0 last:border-r-0">
          <span className="mr-1.5 w-4 text-right text-2xs text-fg-3">{c.n}</span>
          <span className="min-w-[2.6rem] text-fg">{mv(c.w)}</span>
          {c.b && <span className="min-w-[2.6rem] text-fg">{mv(c.b)}</span>}
        </li>
      ))}
    </ol>
  );
}

/** Score per bucket as columns: height is the score, green high, red low. */
export function ScoreColumns({ list, minGames, label }: { list: BucketStat[]; minGames: number; label: string }) {
  const { t, tp } = useI18n();
  const shown = list.filter((b) => b.games > 0);
  if (shown.length === 0) return <Empty>{t('No data.')}</Empty>;
  return (
    <figure aria-label={label}>
      <div className="flex h-28 items-end gap-2">
        {shown.map((b) => {
          const thin = b.games < minGames;
          return (
            <div key={b.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <ScoreText score={b.score} className="text-xs" />
              <div
                className={`w-full max-w-14 rounded-t-[3px] ${scoreFill(b.score)} ${thin ? 'opacity-35' : ''}`}
                style={{ height: `${Math.max(4, b.score * 0.8)}px` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-2 border-t border-line pt-1.5">
        {shown.map((b) => (
          <div key={b.label} className="min-w-0 flex-1 text-center">
            <p className="truncate text-2xs text-fg-2" title={t(b.label)}>
              {t(b.label).replace(/\s*\(.*\)/, '')}
            </p>
            <p className="text-2xs tabular-nums text-fg-3">{tp(b.games, '{n} game', '{n} games')}</p>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        {label}: {shown.map((b) => t('{label} {score}% over {n} games', { label: t(b.label), score: b.score, n: b.games })).join(', ')}
      </figcaption>
    </figure>
  );
}

const PHASE_TITLE = { opening: tk('Opening'), middlegame: tk('Middlegame'), endgame: tk('Endgame') } as const;

export const fmtPct = (v: number | null | undefined) => (v === null || v === undefined ? '–' : `${v}%`);

const TONE_STYLE: Record<PlanItem['tone'], { label: string; dot: string; text: string }> = {
  exploit: { label: tk('Exploit'), dot: 'bg-ink', text: 'text-ink' },
  avoid: { label: tk('Avoid'), dot: 'bg-fg-3', text: 'text-fg-2' },
  warn: { label: tk('Careful'), dot: 'bg-warn', text: 'text-warn' },
  info: { label: tk('Note'), dot: 'bg-ink', text: 'text-ink' },
};

const SELF_TONE_LABEL: Record<PlanItem['tone'], string> = { exploit: tk('Fix'), avoid: tk('Keep'), warn: tk('Watch'), info: tk('Note') };

export function PlanList({ items, perspective = 'hunter' }: { items: PlanItem[]; perspective?: Perspective }) {
  const { t } = useI18n();
  return (
    <ol className="divide-y divide-line">
      {items.map((item, i) => {
        const tone = TONE_STYLE[item.tone];
        return (
          <li key={item.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 py-2.5 first:pt-0 last:pb-0">
            <span className="pt-0.5 text-right text-xs tabular-nums text-fg-3">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-fg">
                <span className={`mr-2 inline-flex items-center gap-1 text-xs font-semibold ${tone.text}`}>
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                  {t(perspective === 'self' ? SELF_TONE_LABEL[item.tone] : tone.label)}
                </span>
                {item.title}
              </p>
              {item.detail && <p className="mt-0.5 text-sm text-fg-2">{item.detail}</p>}
              <p className="mt-0.5 text-xs tabular-nums text-fg-3">{item.evidence}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const NAV: Array<{ id: string; label: string }> = [
  { id: 'plan', label: tk('Game plan') },
  { id: 'openings', label: tk('Openings') },
  { id: 'lines', label: tk('Prep lines') },
  { id: 'errors', label: tk('Opening errors') },
  { id: 'structures', label: tk('Structures') },
  { id: 'mistakes', label: tk('Mistakes') },
  { id: 'time', label: tk('Clock') },
  { id: 'psychology', label: tk('Psychology') },
  { id: 'endgames', label: tk('Endgames') },
  { id: 'traps', label: tk('Traps') },
  { id: 'rivals', label: tk('Rivals') },
];

export const TERMINATION_LABEL: Record<string, string> = {
  checkmate: tk('Checkmate'),
  resign: tk('Resigned'),
  timeout: tk('On time'),
  abandoned: tk('Abandoned'),
  agreement: tk('Agreed'),
  repetition: tk('Repetition'),
  stalemate: tk('Stalemate'),
  insufficient: tk('Insufficient material'),
  'fifty-move': tk('50-move rule'),
  'timeout-vs-insufficient': tk('Time vs insufficient'),
  other: tk('Other'),
};

const TERMINATION_FILL: Record<string, string> = {
  resign: 'bg-ink',
  checkmate: 'bg-loss',
  timeout: 'bg-warn',
  abandoned: 'bg-fg-3',
  agreement: 'bg-draw',
  repetition: 'bg-draw',
  stalemate: 'bg-fg-2',
};

export function TerminationBar({ title, map }: { title: string; map: Partial<Record<string, number>> }) {
  const { t } = useI18n();
  const rows = Object.entries(map)
    .filter(([, n]) => (n ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)) as Array<[string, number]>;
  const total = rows.reduce((s, [, n]) => s + n, 0);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <SubHead>{title}</SubHead>
        <span className="text-xs tabular-nums text-fg-3">{total}</span>
      </div>
      {total === 0 ? (
        <p className="text-xs text-fg-3">{t('None in this sample.')}</p>
      ) : (
        <>
          <StackedBar
            height={10}
            segments={rows.map(([k, n]) => ({ value: n, className: TERMINATION_FILL[k] ?? 'bg-fg-3', label: TERMINATION_LABEL[k] ? t(TERMINATION_LABEL[k]) : k }))}
          />
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {rows.map(([k, n]) => (
              <LegendDot key={k} className={TERMINATION_FILL[k] ?? 'bg-fg-3'}>
                {TERMINATION_LABEL[k] ? t(TERMINATION_LABEL[k]) : k} <span className="tabular-nums text-fg-3">{Math.round((n / total) * 100)}%</span>
              </LegendDot>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function CompareRows({ rows }: { rows: Array<{ label: string; t: Tally }> }) {
  const { tp } = useI18n();
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="text-fg">{r.label}</span>
            <span className="flex items-baseline gap-2 text-xs">
              <span className="tabular-nums text-fg-3">{tp(r.t.games, '{n} game', '{n} games')}</span>
              <ScoreText score={r.t.games ? r.t.score : null} className="w-9 text-right" />
            </span>
          </div>
          <ResultBar t={r.t} height={7} />
        </li>
      ))}
    </ul>
  );
}

const SELF_NAV_LABEL: Record<string, string> = { plan: tk('Improvement plan'), lines: tk('Replies that hurt') };

export function DossierNav({ className = '', perspective = 'hunter' }: { className?: string; perspective?: Perspective }) {
  const { t } = useI18n();
  return (
    <nav className={`flex gap-0.5 overflow-x-auto overscroll-x-contain ${className}`} aria-label={t('Dossier sections')}>
      {NAV.map((n) => (
        <a
          key={n.id}
          href={`#dossier-${n.id}`}
          className="shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
        >
          {t((perspective === 'self' && SELF_NAV_LABEL[n.id]) || n.label)}
        </a>
      ))}
    </nav>
  );
}

export function DossierLegend({ minGames, self = false }: { minGames: number; self?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-3">
      <span>{self ? t('Bars show your results:') : t('Bars show their results:')}</span>
      <LegendDot className="bg-win">{t('won')}</LegendDot>
      <LegendDot className="bg-draw">{t('drawn')}</LegendDot>
      <LegendDot className="bg-loss">{t('lost')}</LegendDot>
      <span>{t('Percent is the score: a win counts 1, a draw ½. Rows need {n}+ games.', { n: minGames })}</span>
    </div>
  );
}

const VERDICT_STYLE: Record<ProfileDimension['verdict'], { bar: string; text: string; self: string; hunter: string }> = {
  strength: { bar: 'bg-win', text: 'text-win', self: tk('Strength'), hunter: tk('Strong') },
  average: { bar: 'bg-draw', text: 'text-fg-2', self: tk('Average'), hunter: tk('Average') },
  leak: { bar: 'bg-loss', text: 'text-loss', self: tk('Leak'), hunter: tk('Weak spot') },
  unknown: { bar: 'bg-line-strong', text: 'text-fg-3', self: tk('No data'), hunter: tk('No data') },
};

/** Five verdicts the whole dossier boils down to, readable in two seconds. */
export function ProfileStrip({ profile, perspective }: { profile: ProfileDimension[]; perspective: Perspective }) {
  const { t } = useI18n();
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
      {profile.map((dim) => {
        const v = VERDICT_STYLE[dim.verdict];
        return (
          <li key={dim.id} className="relative bg-surface p-3 pl-4 last:col-span-2 lg:last:col-span-1">
            <span aria-hidden="true" className={`absolute inset-y-3 left-0 w-1 rounded-r ${v.bar}`} />
            <p className="text-xs text-fg-3">{dim.label}</p>
            <p className={`font-narrow text-lg font-bold leading-tight ${v.text}`}>{t(perspective === 'self' ? v.self : v.hunter)}</p>
            <p className="mt-0.5 text-xs text-fg-2">{dim.reason}</p>
            {dim.metric && <p className="mt-0.5 text-2xs tabular-nums text-fg-3">{dim.metric}</p>}
          </li>
        );
      })}
    </ul>
  );
}

const INSIGHT_MARK: Record<Insight['tone'], string> = { good: 'bg-win', bad: 'bg-loss', neutral: 'bg-fg-3' };

/** The conclusions for one section, set above its charts. */
export function Takeaways({ items }: { items: Insight[] }) {
  const { t } = useI18n();
  if (items.length === 0) return null;
  return (
    <div className="mb-4 rounded-lg bg-sunken px-3 py-2.5">
      <p className="mb-1.5 text-xs font-semibold text-fg-2">{t('What this says')}</p>
      <ul className="space-y-1.5">
        {items.map((it) => (
          <li key={it.id} className="grid grid-cols-[0.5rem_minmax(0,1fr)] gap-x-2.5">
            <span aria-hidden="true" className={`mt-[0.45rem] h-2 w-2 rounded-full ${INSIGHT_MARK[it.tone]}`} />
            <p className="text-sm text-fg">
              {it.text}
              {it.evidence && <span className="ml-1.5 text-xs tabular-nums text-fg-3">{it.evidence}</span>}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DossierBody({
  dossier: d,
  repertoireTargets,
  userName,
  onUserNameChange,
  onAddLine,
  onEngineScan,
  scanProgress,
  perspective = 'hunter',
}: DossierBodyProps) {
  const { t, tp } = useI18n();
  const reading = useMemo(() => readDossier(d, perspective, t), [d, perspective, t]);
  const self = perspective === 'self';
  const plan = reading.plan;
  const [showAllPlan, setShowAllPlan] = useState(false);
  const [addingLine, setAddingLine] = useState<string | null>(null);
  const [lineTarget, setLineTarget] = useState<Record<string, string>>({});
  const [addedLines, setAddedLines] = useState<Record<string, string>>({});
  const [addError, setAddError] = useState<string | null>(null);

  const allLines = useMemo(() => [...d.targetLines.w, ...d.targetLines.b], [d.targetLines]);

  const addLine = async (line: TargetLine, key: string, repertoireId: string) => {
    setAddingLine(key);
    setAddError(null);
    try {
      await onAddLine(line.moves, repertoireId);
      const name = repertoireTargets.find((r) => r.id === repertoireId)?.name ?? t('repertoire');
      setAddedLines((prev) => ({ ...prev, [key]: name }));
    } catch {
      setAddError(t('Could not add the line. Try again.'));
    } finally {
      setAddingLine(null);
    }
  };

  const m = d.mistakes;
  const p = d.psychology;

  return (
    <div className="space-y-4">
      {/* AT A GLANCE */}
      <section aria-labelledby="dossier-glance-h" className="space-y-3">
        <h2 id="dossier-glance-h" className="font-narrow text-xl font-bold text-fg text-balance">
          {reading.headline}
        </h2>
        <ProfileStrip profile={reading.profile} perspective={perspective} />
      </section>

      {/* PLAN */}
      <Section
        id="plan"
        title={self ? t('Improvement plan') : t('How to beat them')}
        hint={t('Ranked from everything below.')}
        action={
          d.predictability.score !== null ? (
            <div className="w-40 text-right">
              <p className="text-xs text-fg-3">
                {t('Predictability')} <span className="font-semibold tabular-nums text-fg">{d.predictability.score}</span>/100
              </p>
              <Meter value={d.predictability.score} label={t('Predictability')} className="bg-ink" />
            </div>
          ) : undefined
        }
      >
        {plan.length === 0 ? (
          <Empty>
            {self
              ? t('No clear leak in this sample. Load a bigger sample or run the engine scan for more detail.')
              : t('Not enough games for confident advice yet. Load a bigger sample.')}
          </Empty>
        ) : (
          <>
            <PlanList items={showAllPlan ? plan : plan.slice(0, 6)} perspective={perspective} />
            {plan.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllPlan((v) => !v)}
                className="mt-3 text-xs font-semibold text-ink hover:underline"
              >
                {showAllPlan ? t('Show fewer') : t('Show all {n}', { n: plan.length })}
              </button>
            )}
          </>
        )}
        {d.predictability.score !== null && (
          <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-line pt-4 sm:grid-cols-4">
            {d.predictability.signals.map((s) => (
              <div key={s.id}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate text-fg-2" title={t(s.label)}>
                    {t(s.label)}
                  </span>
                  <span className="tabular-nums text-fg">{s.value === null ? '–' : `${s.value}%`}</span>
                </div>
                <Meter value={s.value ?? 0} label={t(s.label)} className="bg-fg-3" />
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* OPENINGS */}
      <Section id="openings" title={t('Openings')} hint={self ? t('Bar length is how often you play it; the number is the score.') : t('Bar length is how often they play it; the number is the score.')}>
        <Takeaways items={reading.sections.openings} />
        <div className="grid gap-6 lg:grid-cols-2">
          {(['w', 'b'] as const).map((side) => {
            const list = d.openings.all[side].slice(0, 7);
            const max = Math.max(1, ...list.map((o) => o.games));
            const weak = new Set(d.openings.exploit[side].map((o) => o.name));
            const strong = new Set(d.openings.avoid[side].map((o) => o.name));
            return (
              <div key={side}>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <SubHead>{self ? t('When you have {colour}', { colour: t(sideName(side)) }) : t('When they have {colour}', { colour: t(sideName(side)) })}</SubHead>
                  <TallyText t={d.sides[side]} />
                </div>
                {list.length === 0 ? (
                  <Empty>{side === 'w' ? t('No games as White.') : t('No games as Black.')}</Empty>
                ) : (
                  <ul>
                    {list.map((o) => (
                      <FreqRow
                        key={o.name}
                        label={o.name}
                        sub={
                          o.variations.length > 1
                            ? o.variations.map((v) => `${v.name.split(':')[1]?.trim() || v.name} ${v.games}`).join(', ')
                            : o.lowSample
                            ? t('Small sample')
                            : undefined
                        }
                        t={o}
                        maxGames={max}
                        flag={weak.has(o.name) ? 'weak' : strong.has(o.name) ? 'strong' : null}
                      />
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 grid gap-6 border-t border-line pt-5 lg:grid-cols-2">
          <div>
            <SubHead>{self ? t('Your first move as White') : t('Their first move as White')}</SubHead>
            {d.openings.asWhiteFirstMoves.length === 0 ? (
              <Empty>{t('No games as White.')}</Empty>
            ) : (
              <ul>
                {d.openings.asWhiteFirstMoves.map((mv) => (
                  <FreqRow
                    key={mv.san}
                    label={
                      <span className="tabular-nums">
                        1.{mv.san} <span className="text-fg-3">{mv.share}%</span>
                      </span>
                    }
                    t={mv}
                    maxGames={Math.max(...d.openings.asWhiteFirstMoves.map((x) => x.games))}
                  />
                ))}
              </ul>
            )}
          </div>
          <div>
            <SubHead>{self ? t('Your reply as Black') : t('Their reply as Black')}</SubHead>
            {d.openings.asBlackReplies.length === 0 ? (
              <Empty>{t('No games as Black.')}</Empty>
            ) : (
              <ul className="space-y-3">
                {d.openings.asBlackReplies.map((r) => (
                  <li key={r.first}>
                    <p className="mb-1 text-sm text-fg">
                      {t('Against 1.{move}', { move: r.first })} <span className="text-xs tabular-nums text-fg-3">{tp(r.faced, '{n} game', '{n} games')}</span>
                    </p>
                    <div className="flex h-7 w-full overflow-hidden rounded-md" role="img" aria-label={t('Replies to 1.{move}: {list}', { move: r.first, list: r.replies.map((x) => `${x.san} ${x.share}%`).join(', ') })}>
                      {r.replies.map((x, i) => (
                        <div
                          key={x.san}
                          title={t('1…{move}: {share}% of games, score {score}%', { move: x.san, share: x.share, score: x.score })}
                          className={`flex min-w-0 items-center justify-center border-r border-surface text-xs font-semibold last:border-r-0 ${
                            i === 0 ? 'bg-ink text-on-ink' : i === 1 ? 'bg-ink/45 text-fg' : 'bg-ink/15 text-fg'
                          }`}
                          style={{ width: `${x.share}%` }}
                        >
                          <span className="truncate px-1">{x.share >= 12 ? `…${x.san}` : ''}</span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-fg-3">
                      {r.replies.map((x, i) => (
                        <span key={x.san}>
                          {i > 0 && ', '}
                          …{x.san} {x.share}% (<ScoreText score={x.score} />)
                        </span>
                      ))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-5 border-t border-line pt-5 sm:grid-cols-4">
          <Figure label={t('Book depth as White')} value={d.openings.avgBookDepth.w === null ? '–' : `${(d.openings.avgBookDepth.w / 2).toFixed(1)}`} sub={t('moves')} />
          <Figure label={t('Book depth as Black')} value={d.openings.avgBookDepth.b === null ? '–' : `${(d.openings.avgBookDepth.b / 2).toFixed(1)}`} sub={t('moves')} />
          <Figure
            label={self ? t('Score when you leave book first') : t('Score when they leave book first')}
            value={fmtPct(d.openings.leftBookByThem.games ? d.openings.leftBookByThem.score : null)}
            tone={scoreTone(d.openings.leftBookByThem.games ? d.openings.leftBookByThem.score : null)}
          />
          <Figure
            label={t('Score when the other player leaves first')}
            value={fmtPct(d.openings.leftBookByOther.games ? d.openings.leftBookByOther.score : null)}
            tone={scoreTone(d.openings.leftBookByOther.games ? d.openings.leftBookByOther.score : null)}
          />
        </div>
      </Section>

      {/* TARGET LINES */}
      <Section
        id="lines"
        title={self ? t('Replies that hurt you') : t('Prep lines')}
        hint={self ? t('Your most frequent moves, then the reply that scored best against you (highlighted).') : t('Their most frequent moves, then the reply that scored best against them (highlighted).')}
      >
        {allLines.length === 0 ? (
          <Empty>{t('Not enough repeated games to suggest a line.')}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {allLines.map((line, idx) => {
              const key = `${line.opponentSide}-${idx}`;
              const yourSide: Side = line.opponentSide === 'w' ? 'b' : 'w';
              const targets = repertoireTargets.filter((r) => (r.color === 'black' ? 'b' : 'w') === yourSide);
              const targetId = lineTarget[key] ?? targets[0]?.id ?? '';
              const canAdd = targets.length > 0 && targetId !== '';
              return (
                <li key={key} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <p className="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-xs text-fg-3">
                      <span className="font-semibold text-fg-2">
                        {self ? (yourSide === 'w' ? t('Opponent has White') : t('Opponent has Black')) : yourSide === 'w' ? t('You have White') : t('You have Black')}
                      </span>
                      <span>{line.note}</span>
                      {line.score !== null && (
                        <span className="tabular-nums">
                          {self ? t('Full line: {n} games, your score', { n: line.games }) : t('Full line: {n} games, their score', { n: line.games })} <ScoreText score={line.score} />
                        </span>
                      )}
                    </p>
                    <MoveSheet sans={line.moves.map((x) => x.san)} markPly={line.moves.length - 1} />
                  </div>
                  {!self && (
                  <div className="flex shrink-0 items-center gap-2">
                    {targets.length > 1 && (
                      <select
                        value={targetId}
                        onChange={(e) => setLineTarget((prev) => ({ ...prev, [key]: e.target.value }))}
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
                      disabled={!canAdd || addingLine !== null || !!addedLines[key]}
                      onClick={() => addLine(line, key, targetId)}
                      title={canAdd ? undefined : yourSide === 'w' ? t('Create a White repertoire to add this line') : t('Create a Black repertoire to add this line')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-line disabled:hover:text-fg"
                    >
                      {addingLine === key ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : addedLines[key] ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-win" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {addedLines[key]
                        ? t('Added to {name}', { name: addedLines[key] })
                        : !canAdd
                        ? yourSide === 'w' ? t('No White repertoire') : t('No Black repertoire')
                        : targets.length === 1
                        ? t('Add to {name}', { name: targets[0].name })
                        : t('Add to repertoire')}
                    </button>
                  </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {addError && (
          <p role="alert" className="mt-2 text-xs text-loss">
            {addError}
          </p>
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* OPENING ERRORS */}
        <Section id="errors" title={t('Repeated opening errors')} hint={t('Same position, same bad move, more than once in the first 12 moves.')}>
          <Takeaways items={reading.sections.errors} />
          {d.openingErrors.length === 0 ? (
            <Empty>{m ? t('No repeated opening error found.') : t('No repeated opening error found. Without engine evaluations only results are used.')}</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {d.openingErrors.map((e) => {
                const start = Math.max(0, e.line.length - 6);
                const shownSans = [...e.line.slice(start), e.san];
                return (
                  <li key={`${e.side}-${e.line.join(' ')}-${e.san}`} className="py-2.5 first:pt-0 last:pb-0">
                    <MoveSheet sans={shownSans} startPly={start} markPly={e.line.length} />
                    <div className="mt-1">
                      <p className="text-xs tabular-nums text-fg-3">
                        {t('As {colour}, {count} of {reached} times.', { colour: t(sideName(e.side)), count: e.count, reached: e.reached })}{' '}
                        {e.kind === 'eval' ? t('Loses {n}% win chance on average.', { n: e.avgLoss ?? 0 }) : <>{self ? t('Your score afterwards:') : t('Their score afterwards:')} <ScoreText score={e.score} /></>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        {/* STRUCTURES */}
        <Section
          id="structures"
          title={t('Pawn structures')}
          hint={self ? t('Identified in {n} of {total} games. “With” means you own the structure.', { n: d.structures.classified, total: d.overall.games }) : t('Identified in {n} of {total} games. “With” means they own the structure.', { n: d.structures.classified, total: d.overall.games })}
        >
          <Takeaways items={reading.sections.structures} />
          {d.structures.list.length === 0 ? (
            <Empty>{t('No recognisable structure yet.')}</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {d.structures.list.slice(0, 6).map((st) => {
                const max = Math.max(...d.structures.list.map((x) => x.games));
                return (
                  <li key={`${st.id}-${st.role}`} className="py-2 first:pt-0 last:pb-0">
                    <ul>
                      <FreqRow
                        label={
                          <>
                            {t(st.name)}
                            {st.role !== 'neutral' && <span className="ml-1.5 text-xs text-fg-3">{st.role === 'with' ? t('with') : t('against')}</span>}
                          </>
                        }
                        t={st}
                        maxGames={max}
                        flag={st.lowSample ? null : st.score <= 40 ? 'weak' : st.score >= 60 ? 'strong' : null}
                      />
                    </ul>
                    {st.plan && <p className="mt-0.5 text-xs text-fg-2">{t('Your plan: {plan}', { plan: t(st.plan) })}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* MISTAKES */}
        <Section
          id="mistakes"
          title={t('Mistakes')}
          hint={t('Mistake = loses 15% win chance, blunder = 30%.')}
          action={
            d.gamesWithoutEvals > 0 ? (
              <button
                type="button"
                onClick={onEngineScan}
                disabled={scanProgress !== null}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:opacity-70"
              >
                {scanProgress ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span className="tabular-nums">
                      {t('Scanning {done}/{total}', { done: scanProgress.done, total: scanProgress.total })}
                    </span>
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" aria-hidden="true" /> {t('Engine scan')}
                  </>
                )}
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
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <Figure label={t('Games analysed')} value={m.games} />
                <Figure label={t('Avg accuracy')} value={m.avgAccuracy === null ? '–' : `${m.avgAccuracy}%`} />
                <Figure label={t('First mistake (median)')} value={m.firstMistakeMove === null ? '–' : t('move {n}', { n: Math.round(m.firstMistakeMove) })} />
              </div>
              <div>
                <SubHead>{t('Errors per 10 moves, by phase')}</SubHead>
                <ColumnChart
                  label={t('Errors per 10 moves by phase')}
                  height={110}
                  formatValue={(v) => v.toFixed(1)}
                  data={(['opening', 'middlegame', 'endgame'] as const).map((ph) => ({
                    key: ph,
                    label: t('{phase} ({m} mistakes, {b} blunders)', { phase: t(PHASE_TITLE[ph]), m: m.perPhase[ph].mistakes, b: m.perPhase[ph].blunders }),
                    value: m.perPhase[ph].per10 ?? 0,
                    highlight: ph === m.weakestPhase,
                  }))}
                />
              </div>
              <div>
                <SubHead>{self ? t('How often you err, by position') : t('How often they err, by position')}</SubHead>
                <ul className="space-y-2">
                  {[
                    { label: t('When winning'), v: m.clutch.winning },
                    { label: t('When level'), v: m.clutch.level },
                    { label: t('When losing'), v: m.clutch.losing },
                  ].map((r) => (
                    <li key={r.label} className="grid grid-cols-[7rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-xs">
                      <span className="text-fg-2">{r.label}</span>
                      <Meter value={r.v ?? 0} label={`${r.label}: ${fmtPct(r.v)}`} className="bg-ink" />
                      <span className="text-right tabular-nums text-fg">{fmtPct(r.v)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Figure
                  label={t('Converts winning positions')}
                  value={m.conversion.chances ? `${m.conversion.converted}/${m.conversion.chances}` : '–'}
                  tone={m.conversion.rate !== null && m.conversion.rate < 60 ? 'text-loss' : undefined}
                />
                <Figure label={t('Saves lost positions')} value={m.comeback.chances ? `${m.comeback.saved}/${m.comeback.chances}` : '–'} />
              </div>
              {m.worstMoves.length > 0 && (
                <div>
                  <SubHead>{t('Biggest blunders')}</SubHead>
                  <ul className="divide-y divide-line">
                    {m.worstMoves.map((wm) => (
                      <li key={`${wm.gameId}-${wm.moveNumber}-${wm.san}`} className="flex items-center justify-between gap-3 py-1.5 text-sm tabular-nums">
                        <span className="text-fg">
                          <span className="text-fg-3">{t('Move {n}', { n: wm.moveNumber })}</span> <span className="mark-move font-semibold">{wm.san}</span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="text-loss">−{wm.loss}%</span>
                          {wm.url && (
                            <a href={wm.url} target="_blank" rel="noreferrer" className="rounded p-1 text-fg-3 hover:text-fg" aria-label={t('Open game, move {n}', { n: wm.moveNumber })}>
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
          )}
        </Section>

        {/* TIME */}
        <Section id="time" title={t('Clock')} hint={t('Time trouble = under 10% of the base time left.')}>
          <Takeaways items={reading.sections.time.filter((i) => i.id !== 'no-clock')} />
          {!d.time ? (
            <Empty>{t('No clock data in these games.')}</Empty>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <Figure label={self ? t('You get into time trouble') : t('They get into time trouble')} value={`${d.time.timeTroubleRate}%`} tone={d.time.timeTroubleRate >= 30 ? 'text-loss' : undefined} />
                <Figure label={t('Trouble starts around')} value={d.time.avgTimeTroubleMove === null ? '–' : t('move {n}', { n: d.time.avgTimeTroubleMove })} />
                <Figure label={t('Clock used by move 10')} value={fmtPct(d.time.avgOpeningTimeShare)} />
              </div>
              <div>
                <SubHead>{t('Seconds per move')}</SubHead>
                <ColumnChart
                  label={t('Average seconds per move by phase')}
                  height={110}
                  formatValue={(v) => `${v}s`}
                  data={(['opening', 'middlegame', 'endgame'] as const).map((ph) => ({
                    key: ph,
                    label: t(PHASE_TITLE[ph]),
                    value: d.time!.avgMoveSeconds[ph] ?? 0,
                  }))}
                />
              </div>
              <div>
                <SubHead>{self ? t('Your results with and without time trouble') : t('Their results with and without time trouble')}</SubHead>
                <CompareRows
                  rows={[
                    { label: t('In time trouble'), t: d.time.timeTroubleScore },
                    { label: t('No time trouble'), t: d.time.noTimeTroubleScore },
                  ]}
                />
              </div>
              <p className="text-xs text-fg-3">
                {d.time.errorsInTimeTroubleShare === null
                  ? t('Based on {n} games with clock data.', { n: d.time.games })
                  : self
                    ? t('{share}% of your mistakes happen in time trouble ({n} games with clocks).', { share: d.time.errorsInTimeTroubleShare, n: d.time.games })
                    : t('{share}% of their mistakes happen in time trouble ({n} games with clocks).', { share: d.time.errorsInTimeTroubleShare, n: d.time.games })}
              </p>
            </div>
          )}
        </Section>
      </div>

      {/* PSYCHOLOGY */}
      <Section id="psychology" title={t('Psychology and practical play')} hint={t('Column height is the score in that situation; faded columns have few games.')}>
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
            <SubHead>{t('By time of day (your time zone)')}</SubHead>
            <ScoreColumns list={p.byTimeOfDay} minGames={d.minGames} label={t('Score by time of day')} />
          </div>
        </div>
        <div className="mt-6 grid gap-6 border-t border-line pt-5 md:grid-cols-2">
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
            <TerminationBar title={self ? t('How your losses end') : t('How their losses end')} map={p.terminations.losses} />
            <TerminationBar title={self ? t('How your wins end') : t('How their wins end')} map={p.terminations.wins} />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-5 border-t border-line pt-5 sm:grid-cols-4">
          <Figure label={t('Tilt score')} value={p.tilt.tiltScore === null ? '–' : `${p.tilt.tiltScore}`} sub={t('out of 100')} tone={(p.tilt.tiltScore ?? 0) > 50 ? 'text-loss' : undefined} />
          <Figure label={t('Longest losing run')} value={p.maxLossStreak} />
          <Figure label={t('Longest winning run')} value={p.maxWinStreak} />
          <Figure label={t('Draw rate')} value={`${p.drawRate}%`} sub={p.shortDraws ? t('{n} short draws', { n: p.shortDraws }) : undefined} />
          <Figure label={t('Lose on time')} value={fmtPct(p.flagRate)} sub={t('of losses')} tone={(p.flagRate ?? 0) > 15 ? 'text-loss' : undefined} />
          <Figure label={t('Resign')} value={fmtPct(p.resignationRate)} sub={p.avgResignMove ? t('around move {n}', { n: p.avgResignMove }) : t('of losses')} />
          <Figure label={t('Get mated')} value={fmtPct(p.mateLossRate)} sub={t('of losses')} />
          <Figure label={t('Win on time')} value={fmtPct(p.winsOnTimeRate)} sub={t('of wins')} />
        </div>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ENDGAMES */}
        <Section id="endgames" title={t('Endgames')} hint={t('Balance measured when the endgame starts.')}>
          <Takeaways items={reading.sections.endgames.filter((i) => i.id !== 'few-endgames')} />
          <CompareRows
            rows={[
              { label: t('Reached an endgame'), t: d.endgames.reached },
              { label: t('Decided before the endgame'), t: d.endgames.notReached },
              { label: t('Endgame a pawn or more up'), t: d.endgames.up },
              { label: t('Endgame level'), t: d.endgames.equal },
              { label: t('Endgame a pawn or more down'), t: d.endgames.down },
            ]}
          />
          {d.endgames.byType.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <SubHead>{t('By endgame type')}</SubHead>
              <ul>
                {d.endgames.byType.map((et) => (
                  <FreqRow key={et.type} label={t(et.label)} t={et} maxGames={Math.max(...d.endgames.byType.map((x) => x.games))} />
                ))}
              </ul>
            </div>
          )}
        </Section>

        {/* TRAPS */}
        <Section id="traps" title={t('Traps and early collapses')}>
          <Takeaways items={reading.sections.traps} />
          <div className="space-y-4">
            {d.traps.fallen.length === 0 ? (
              <Empty>{self ? t('You did not fall for a known trap in this sample.') : t('They did not fall for a known trap in this sample.')}</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {d.traps.fallen.map((tr) => (
                  <li key={tr.id} className="flex items-center justify-between py-2 text-sm text-fg first:pt-0">
                    <span>{t('Fell for {trap}', { trap: t(tr.name) })}</span>
                    <span className="font-semibold tabular-nums text-loss">{tr.count}×</span>
                  </li>
                ))}
              </ul>
            )}
            {d.traps.set.length > 0 && (
              <p className="text-xs text-warn">
                {self ? t('You set traps too: {list}.', { list: d.traps.set.map((tr) => `${t(tr.name)} ${tr.count}×`).join(', ') }) : t('They set traps too: {list}.', { list: d.traps.set.map((tr) => `${t(tr.name)} ${tr.count}×`).join(', ') })}
              </p>
            )}
            {d.traps.earlyLosses.length > 0 && (
              <div>
                <SubHead>{t('Lost within 20 moves')}</SubHead>
                <ul className="divide-y divide-line">
                  {d.traps.earlyLosses.map((g) => (
                    <li key={g.gameId} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                      <span className="min-w-0 truncate text-fg">
                        {g.opening} <span className="text-fg-3">{t('as {colour}, {n} moves, {how}', { colour: t(sideName(g.side)), n: g.moves, how: (TERMINATION_LABEL[g.termination] ? t(TERMINATION_LABEL[g.termination]) : g.termination).toLowerCase() })}</span>
                      </span>
                      {g.url && (
                        <a href={g.url} target="_blank" rel="noreferrer" className="shrink-0 rounded p-1 text-fg-3 hover:text-fg" aria-label={t('Open game: {name}', { name: g.opening })}>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Section>
      </div>

      {/* RIVALS */}
      <Section id="rivals" title={t('Rivals and head-to-head')} hint={self ? t('Players you met at least 3 times.') : t('Players they met at least 3 times.')}>
        <div className="space-y-5">
          <label className="flex flex-col gap-1.5 text-xs text-fg-2 sm:flex-row sm:items-center">
            <span className="shrink-0">{t('Your {platform} username', { platform: d.platform === 'chesscom' ? 'Chess.com' : 'Lichess' })}</span>
            <input
              value={userName}
              onChange={(e) => onUserNameChange(e.target.value)}
              placeholder={t('For head-to-head…')}
              name="my-username"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-fg placeholder:text-fg-3 focus:border-ink sm:max-w-[240px]"
            />
          </label>
          {d.rivals.headToHead &&
            (d.rivals.headToHead.games === 0 ? (
              <p className="text-xs text-fg-3">{t('No games against you in this sample.')}</p>
            ) : (
              <CompareRows rows={[{ label: t('Against you'), t: d.rivals.headToHead }]} />
            ))}
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <SubHead>{self ? t('Players who beat you') : t('Players who beat them')}</SubHead>
              {d.rivals.nemesis.length === 0 ? (
                <p className="text-xs text-fg-3">{t('None.')}</p>
              ) : (
                <CompareRows rows={d.rivals.nemesis.map((r) => ({ label: r.name, t: r }))} />
              )}
            </div>
            <div>
              <SubHead>{self ? t('Players you beat') : t('Players they beat')}</SubHead>
              {d.rivals.prey.length === 0 ? (
                <p className="text-xs text-fg-3">{t('None.')}</p>
              ) : (
                <CompareRows rows={d.rivals.prey.map((r) => ({ label: r.name, t: r }))} />
              )}
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}

export default function OpponentDossierModal({ onClose, ...bodyProps }: Props) {
  const { t, tp } = useI18n();
  const d = bodyProps.dossier;
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-stretch justify-center bg-scrim sm:p-4" role="dialog" aria-modal="true" aria-label={t('Dossier on {name}', { name: d.username })}>
      <div className="flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-canvas shadow-2xl sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl sm:border sm:border-fg/10">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-fg/5 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-base font-bold tracking-tight text-fg">{t('Dossier: {name}', { name: d.username })}</h2>
              {d.latestRating && (
                <span className="text-sm tabular-nums text-fg-2">{d.latestRating}</span>
              )}
            </div>
            <p className="mt-0.5 text-xs tabular-nums text-fg-3">
              {t('{games} ({w} as White, {b} as Black), score {score}%', { games: tp(d.overall.games, '{n} game', '{n} games'), w: d.sides.w.games, b: d.sides.b.games, score: d.overall.score })}
              {d.dateRange ? t(', {from} to {to}', { from: d.dateRange.from, to: d.dateRange.to }) : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-fg-2 hover:bg-fg/10 hover:text-fg" aria-label={t('Close dossier')}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <DossierNav className="border-b border-fg/5 px-3 py-2" />
        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-canvas p-3 sm:p-4">
          <DossierLegend minGames={d.minGames} />
          <DossierBody {...bodyProps} />
        </div>
      </div>
    </div>,
    document.body
  );
}
