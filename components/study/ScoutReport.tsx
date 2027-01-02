'use client';

import { plural, tk, type Translator } from '@/lib/i18n';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useMemo, useState } from 'react';
import { AlertTriangle, Brain, ChevronDown, ChevronRight, FileText, Lock, Search, Shield, Swords, Timer } from 'lucide-react';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import { platformLabel, sampleAccounts, samplePgnPlayer } from '@/lib/chess/playerAccounts';
import { BlurredAuthGate } from '@/components/study/AuthGate';
import { InfoTip } from '@/components/study/InfoTip';
import type { OpponentDossier, Tally } from '@/lib/chess/dossier';
import { battlePlan } from '@/lib/chess/dossier/battlePlan';
import { openingCalls, openingGapTone, readDossier } from '@/lib/chess/dossier/insights';
import { assessSampleReliability } from '@/lib/chess/dossier/sampleReliability';
import {
  ago,
  translateTimeControl,
  factsFor,
  familyTable,
  movesFrom,
  nemesisAndPrey,
  playerCard,
  rivalTable,
  type FamilyRow,
  type FormMark,
  type RivalRow,
} from '@/lib/chess/dossier/report';
import { formatChessScore } from '@/lib/chess/scoreFormat';
import { normalizeFen4, type IndexedOpponentSample, type OpponentGameSummary } from '@/lib/chess/opponentScout';
import { Empty, ScoreText, scoreTone, type RepertoireTarget } from '@/components/study/OpponentDossierModal';
import {
  EndgamesPanel,
  GambitsPanels,
  MistakesPanel,
  Panel,
  PsychologyPanel,
  RecentPanel,
  RepertoirePanel,
  SegToggle,
  TimePanel,
  WdlBar,
} from '@/components/study/ScoutReportSections';

type Side = 'w' | 'b';
type MoveInput = Array<{ fromFen: string; toFen: string; san: string; uci: string }>;

const START4 = normalizeFen4('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

export interface ScoutReportProps {
  /** Shown as the bottom strip of the player card (the "play their Twin" banner). */
  twinSlot?: React.ReactNode;
  sample: IndexedOpponentSample;
  games: OpponentGameSummary[];
  dossier: OpponentDossier;
  /** e.g. "Last 6 months"; the card's filter button shows it. */
  periodLabel: string;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  filtersSlot?: React.ReactNode;
  repertoireTargets: RepertoireTarget[];
  userName: string;
  onUserNameChange: (name: string) => void;
  onAddLine: (moves: MoveInput, repertoireId: string) => Promise<void>;
  onEngineScan: () => Promise<void>;
  scanProgress: { done: number; total: number } | null;
  scanError: string | null;
  isAuthenticated?: boolean;
  onSignIn?: () => void;
}

const NAV = [
  { id: 'mode', label: tk('Openings'), lockedWhenGuest: false },
  { id: 'plan', label: tk('Plan'), lockedWhenGuest: true },
  { id: 'rivals', label: tk('Rivals'), lockedWhenGuest: true },
  { id: 'psychology', label: tk('Psychology'), lockedWhenGuest: true },
  { id: 'time', label: tk('Time'), lockedWhenGuest: true },
  { id: 'mistakes', label: tk('Mistakes'), lockedWhenGuest: true },
  { id: 'gambits', label: tk('Gambits'), lockedWhenGuest: true },
  { id: 'endgames', label: tk('Endgames'), lockedWhenGuest: true },
  { id: 'repertoire', label: tk('Repertoire'), lockedWhenGuest: true },
];

const DIM_ICON = { atk: Swords, def: Shield, time: Timer, mind: Brain } as const;

function dimTone(v: number | null): string {
  if (v === null) return 'text-fg-3';
  if (v >= 70) return 'text-win';
  if (v < 45) return 'text-loss';
  return 'text-fg';
}

/** W·D·L record as "794W · 57D · 718L". */
function Record({ t: x, label }: { t: Tally; label: string }) {
  const { t } = useI18n();
  return (
    <div>
      <p className="font-narrow text-lg font-bold tabular-nums text-fg">
        {t('{w}W · {d}D · {l}L', { w: x.wins, d: x.draws, l: x.losses })}
      </p>
      <p className="text-xs text-fg-3">{label}</p>
    </div>
  );
}

/** "12 games · mostly Blitz" for a rival row. */
function rivalGames(row: RivalRow, t: Translator): string {
  const games = plural(t, row.games, '{n} game', '{n} games');
  return row.mostly ? t('{games} · mostly {kind}', { games, kind: translateTimeControl(row.mostly, t) }) : games;
}

const tpl = (t: Translator, n: number, one: string, other: string) => plural(t, n, one, other);

/** "3d ago", or "today". */
function agoText(iso: string | null, t: Translator): string {
  const a = ago(iso, undefined, t);
  return a === '–' || a === t('today') ? a : t('{time} ago', { time: a });
}

// ── Header: player card + predictability ───────────────────────────────────

function PlayerCardPanel({
  sample,
  games,
  d,
  periodLabel,
  filtersOpen,
  onToggleFilters,
}: {
  sample: IndexedOpponentSample;
  games: OpponentGameSummary[];
  d: OpponentDossier;
  periodLabel: string;
  filtersOpen: boolean;
  onToggleFilters: () => void;
}) {
  const { t, tp } = useI18n();
  const card = useMemo(() => playerCard(games, d, undefined, t), [games, d, t]);
  const best = card.ratings.reduce<number | null>((m, r) => (r.rating !== null && (m === null || r.rating > m) ? r.rating : m), null);
  return (
    <section aria-label={t('Player')} className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate font-narrow text-3xl font-bold text-fg" translate="no">
            {d.username}
          </h1>
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={onToggleFilters}
            className="mt-0.5 inline-flex items-center gap-1.5 rounded text-xs tabular-nums text-fg-2 hover:text-fg"
          >
            {[...new Set(sampleAccounts(sample).map((a) => a.platform))].map((p) => (
              <PlatformLogo key={p} platform={p} size={13} />
            ))}
            {samplePgnPlayer(sample) && <FileText className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>
              {[
                sampleAccounts(sample).length > 1
                  ? tp(sampleAccounts(sample).length, '{n} account', '{n} accounts')
                  : sampleAccounts(sample).length === 1
                    ? platformLabel(sampleAccounts(sample)[0].platform)
                    : null,
                samplePgnPlayer(sample) ? 'PGN' : null,
              ]
                .filter(Boolean)
                .join(' + ')}{' '}
              {/* The period filters online accounts only; a file-only report has none. */}
              {sampleAccounts(sample).length > 0 ? `· ${periodLabel} ` : ''}· {tp(d.overall.games, '{n} game', '{n} games')}
            </span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        </div>
        <InfoTip
          label={t('Player Card guide')}
          title={t('Player Card')}
          widthClassName="w-80"
          popoverWidth={320}
          content={
            <dl className="mt-1.5 space-y-1.5 border-t border-line pt-1.5 text-2xs">
              <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-2">
                <dt className="font-bold text-fg">OVR</dt>
                <dd>{t('Global score combining rating, consistency, time management and mental fortitude.')}</dd>
              </div>
              <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-2">
                <dt className="font-bold text-fg">{t('ATK')}</dt>
                <dd>{t('Aggression and conversion ability. High = converts advantages and finishes fast.')}</dd>
              </div>
              <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-2">
                <dt className="font-bold text-fg">{t('DEF')}</dt>
                <dd>{t('Solidity under pressure. High = hard to beat and holds tough positions.')}</dd>
              </div>
              <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-2">
                <dt className="font-bold text-fg">{t('TIME')}</dt>
                <dd>{t('Clock management. High = avoids time trouble and rarely flags.')}</dd>
              </div>
              <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-2">
                <dt className="font-bold text-fg">{t('MIND')}</dt>
                <dd>{t('Tilt resistance. High = recovers well after losing.')}</dd>
              </div>
            </dl>
          }
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="pr-2">
          <p className={`font-narrow text-6xl font-bold leading-none tabular-nums ${dimTone(card.overall)}`}>
            {card.overall ?? '–'}
            {card.overall !== null && (
              <span className="ml-0.5 text-lg font-medium text-fg-2">/100</span>
            )}
          </p>
          <p className="mt-1 text-xs font-semibold text-fg-2">{t('Overall (0–100)')}</p>
        </div>
        <ul className="grid flex-1 grid-cols-4 gap-2">
          {card.dims.map((dim) => {
            const Icon = DIM_ICON[dim.id];
            return (
              <li key={dim.id} className="text-center" title={dim.basis}>
                <Icon className="mx-auto h-4 w-4 text-fg-2" aria-hidden="true" />
                <p className={`mt-1 font-narrow text-2xl font-bold leading-none tabular-nums ${dimTone(dim.value)}`}>
                  {dim.value ?? '–'}
                  {dim.value !== null && (
                    <span className="ml-0.5 text-xs font-normal text-fg-3">/100</span>
                  )}
                </p>
                <p className="mt-1 text-2xs font-semibold tracking-wide text-fg-2">{t(dim.label)}</p>
                <p className="sr-only">{dim.basis}</p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-4">
        <p className="text-sm text-fg-2">
          {t('Archetype')} <span className="ml-1 font-semibold text-fg">{t(card.archetype.name)}</span>
        </p>
        <p className="mt-0.5 text-sm text-fg-2">{t(card.archetype.note)}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-4">
        {card.ratings.map((r) => (
          <div key={r.cls}>
            <p className={`font-narrow text-lg font-bold tabular-nums ${r.rating !== null && r.rating === best ? 'text-win' : 'text-fg'}`}>{r.rating ?? '–'}</p>
            <p className="text-xs text-fg-3">
              {t(r.label)} <span className="tabular-nums">({r.games})</span>
            </p>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-6">
        <Record t={card.last10} label={t('Last 10 games')} />
        <Record t={card.record} label={t('In this sample')} />
      </div>
    </section>
  );
}

function PredictabilityPanel({ d }: { d: OpponentDossier }) {
  const { t } = useI18n();
  const score = d.predictability.score;
  const level =
    score === null
      ? null
      : score >= 70
        ? t('High')
        : score >= 55
          ? t('Medium-High')
          : score >= 40
            ? t('Medium')
            : t('Low');
  return (
    <section aria-labelledby="scout-predict-h" className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="scout-predict-h" className="font-narrow text-xl font-bold text-fg">
          {t('Predictability')}
        </h2>
        <div className="flex items-center gap-1.5">
          {level && <span className="text-xs font-semibold text-fg-2">{level}</span>}
          <InfoTip
            label={t('Predictability guide')}
            title={t('Predictability')}
            widthClassName="w-80"
            popoverWidth={320}
            content={
              <div className="mt-1 space-y-2 text-2xs">
                <p>{t('How predictable this player is on a 0–100 scale. Higher means easier to prepare against.')}</p>
                <div className="space-y-1 border-t border-line pt-1.5">
                  <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                    <span className="h-1.5 rounded-full bg-warn/30" />
                    <span className="h-1.5 rounded-full bg-warn/55" />
                    <span className="h-1.5 rounded-full bg-warn/80" />
                    <span className="h-1.5 rounded-full bg-warn" />
                  </div>
                  <div className="grid grid-cols-4 gap-1 tabular-nums leading-tight">
                    <div>
                      <p className="font-semibold text-fg">0–39</p>
                      <p className="text-fg-3">{t('Low')}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-fg">40–54</p>
                      <p className="text-fg-3">{t('Medium')}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-fg">55–69</p>
                      <p className="text-fg-3">{t('Medium-High')}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-fg">70–100</p>
                      <p className="text-fg-3">{t('High')}</p>
                    </div>
                  </div>
                </div>
                <ul className="space-y-1 border-t border-line pt-1.5">
                  <li>
                    <strong className="text-fg">{t('Time trouble')}:</strong>{' '}
                    {t('Frequently runs low on clock under pressure.')}
                  </li>
                  <li>
                    <strong className="text-fg">{t('Tilts easily')}:</strong>{' '}
                    {t('Performance drops right after losses.')}
                  </li>
                  <li>
                    <strong className="text-fg">{t('Limited repertoire')}:</strong>{' '}
                    {t('Relies on a narrow set of predictable openings.')}
                  </li>
                  <li>
                    <strong className="text-fg">{t('Repetitive patterns')}:</strong>{' '}
                    {t('Repeats the same opening moves in early positions.')}
                  </li>
                </ul>
              </div>
            }
          />
        </div>
      </div>
      <p className="mt-1 text-sm text-fg-2">
        {t('How exploitable they are, from four signals across {n} games. A low score means a hard target.', { n: d.overall.games })}
      </p>
      <p className="mt-3 font-narrow text-5xl font-bold tabular-nums text-fg">
        {score ?? '–'}
        <span className="text-lg font-semibold text-fg-3">/100</span>
      </p>
      <div className="relative mt-3" role="meter" aria-label={t('Predictability')} aria-valuenow={score ?? 0} aria-valuemin={0} aria-valuemax={100}>
        <div className="flex h-3 items-end justify-between" aria-hidden="true">
          {Array.from({ length: 51 }, (_, i) => (
            <span
              key={i}
              className={`w-px ${i % 25 === 0 ? 'h-3' : 'h-2'} ${score !== null && i * 2 <= score ? 'bg-warn' : 'bg-line-strong'}`}
            />
          ))}
        </div>
        {score !== null && (
          <span
            aria-hidden="true"
            className="absolute -top-2.5 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[6px] border-x-transparent border-t-fg"
            style={{ left: `${score}%` }}
          />
        )}
        <div className="mt-1 flex justify-between text-2xs tabular-nums text-fg-3" aria-hidden="true">
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </div>
      </div>
      <dl className="mt-3">
        {d.predictability.signals.map((s) => (
          <div key={s.id} className="flex items-baseline gap-2 py-1.5 text-sm">
            <dt className="shrink-0 text-fg">{t(s.label)}</dt>
            <span aria-hidden="true" className="mb-1 flex-1 border-b border-dotted border-line-strong" />
            <dd className="shrink-0 font-semibold tabular-nums text-fg">{s.value ?? '–'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ── Openings: leaks, strengths, families ───────────────────────────────

function lineText(sans: string[]): string {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}.${s}` : s)).join(' ');
}

function SampleWarning({
  games,
  last,
  compact = false,
}: {
  games: number;
  last: string | null;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const rel = assessSampleReliability(games, last);
  if (!rel.kind) return null;

  const lastText = agoText(last, t);
  let badgeText: string;
  let title: string;
  let body: string;

  if (rel.kind === 'small-and-stale') {
    badgeText = t('Small & old sample');
    title = t('Low reliability · small & outdated sample');
    body = t(
      'Only {n} games and last played {time}. They may no longer play this line, and one result swings the score sharply — reference only.',
      { n: games, time: lastText },
    );
  } else if (rel.kind === 'small') {
    badgeText = t('Low sample');
    title = t('Low reliability · small sample');
    body = t(
      'Only {n} games — a single win or loss shifts this score sharply. Treat as a rough reference.',
      { n: games },
    );
  } else {
    badgeText = t('Old data');
    title = t('Low reliability · outdated games');
    body = t(
      'Last played {time} — they may have changed their repertoire since then. Treat as a rough reference.',
      { time: lastText },
    );
  }

  return (
    <InfoTip
      label={t('Sample reliability warning')}
      title={title}
      content={body}
      triggerClassName={
        compact
          ? 'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-warn transition-colors hover:bg-warn/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-warn'
          : 'inline-flex shrink-0 items-center gap-1 rounded-full border border-warn/30 bg-warn/10 px-1.5 py-0.5 text-2xs font-medium text-warn transition-colors hover:bg-warn/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-warn'
      }
      trigger={
        compact ? (
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <>
            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{badgeText}</span>
          </>
        )
      }
    />
  );
}

function OpeningCallRow({
  row,
  tone,
  sideAvg,
  colour,
}: {
  row: FamilyRow;
  tone: 'leak' | 'strength';
  sideAvg: number;
  colour: string;
}) {
  const { t, tp } = useI18n();
  const f = formatChessScore(row.wins, row.draws, row.losses);
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-fg">{row.name}</p>
        {row.line.length > 0 && <p className="truncate text-sm tabular-nums text-fg-2">{lineText(row.line)}</p>}
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs tabular-nums text-fg-3">
          <span>
            {row.eco ? `${row.eco} · ` : ''}
            {tp(row.games, '{n} game', '{n} games')} · {agoText(row.last, t)}
          </span>
          <SampleWarning games={row.games} last={row.last} />
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="inline-flex items-center justify-end gap-1">
          <p className={`text-sm font-semibold tabular-nums ${tone === 'leak' ? 'text-loss' : 'text-win'}`}>
            {t('{pts}/{n} pts', { pts: f.pointsText, n: row.games })}{' '}
            <span className="text-xs font-medium text-fg-2">({row.score}%)</span>
          </p>
          <InfoTip
            label={t('Explain score')}
            title={t('Chess score (Win = 1, Draw = ½)')}
            content={t('{w}W · {d}D · {l}L → {pts}/{n} pts ({score}%). Compared against their {avg}% average as {colour}.', {
              w: row.wins,
              d: row.draws,
              l: row.losses,
              pts: f.pointsText,
              n: row.games,
              score: row.score,
              avg: sideAvg,
              colour,
            })}
          />
        </div>
        <p className="text-2xs tabular-nums text-fg-2">
          {row.delta > 0 ? '+' : row.delta < 0 ? '−' : '±'}
          {Math.abs(row.delta)}% {t('vs {n}% avg', { n: sideAvg })}
        </p>
      </div>
    </li>
  );
}

function FamilyTable({ rows, sideTally, minGames }: { rows: FamilyRow[]; sideTally: Tally; minGames: number }) {
  const { t, tp } = useI18n();
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [shown, setShown] = useState(12);
  const sideScore = formatChessScore(sideTally.wins, sideTally.draws, sideTally.losses);
  const allOpen = rows.length > 0 && rows.every((r) => open.has(r.name));
  const toggle = (name: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  if (rows.length === 0) return <Empty>{t('No games with this colour.')}</Empty>;
  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-2">
        <h3 className="text-base font-bold text-fg">
          {t('By family')}{' '}
          <span className="text-xs font-normal tabular-nums text-fg-2">
            {tp(sideTally.games, '{n} game', '{n} games')} ·{' '}
            {t('{pts}/{n} pts ({score}% score)', {
              pts: sideScore.pointsText,
              n: sideTally.games,
              score: sideTally.score,
            })}
          </span>
        </h3>
        <button
          type="button"
          onClick={() => setOpen(allOpen ? new Set() : new Set(rows.map((r) => r.name)))}
          className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg hover:bg-sunken"
        >
          {allOpen ? t('Collapse all') : t('Expand all')}
        </button>
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-fg-2">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-win" aria-hidden="true" />
          {t('Win %')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-draw" aria-hidden="true" />
          {t('Draw %')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-loss" aria-hidden="true" />
          {t('Loss %')}
        </span>
        <span className="text-fg-3" aria-hidden="true">·</span>
        <span>{t('Score = (Win + ½ Draw) / Games')}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-2xs font-semibold text-fg-3">
              <th className="py-1.5 font-semibold">{t('Line')}</th>
              <th className="py-1.5 font-semibold">ECO</th>
              <th className="py-1.5 text-right font-semibold">{t('Games')}</th>
              <th className="py-1.5 pl-3 font-semibold">{t('Last')}</th>
              <th className="w-[32%] py-1.5 pl-2 font-semibold">
                <span className="inline-flex items-center gap-1">
                  {t('W · D · L (%)')}
                  <InfoTip
                    label={t('Explain W · D · L')}
                    title={t('W · D · L (%)')}
                    content={t('Share of wins, draws, and losses in this line from their perspective (green = win, grey = draw, red = loss).')}
                  />
                </span>
              </th>
              <th className="py-1.5 text-right font-semibold">
                <span className="inline-flex items-center justify-end gap-1">
                  {t('Score (pts / %)')}
                  <InfoTip
                    label={t('Explain score')}
                    title={t('Chess score (Win = 1, Draw = ½)')}
                    content={t('Points earned out of total games: Win = 1 pt, Draw = 0.5 pt, Loss = 0 pt. Percent = Points ÷ Games × 100.')}
                  />
                </span>
              </th>
              <th className="py-1.5 text-right font-semibold">
                <span className="inline-flex items-center justify-end gap-1">
                  {t('vs {n}% avg', { n: sideTally.score })}
                  <InfoTip
                    label={t('Explain average comparison')}
                    title={t('vs {n}% avg', { n: sideTally.score })}
                    content={t('Difference between this opening score and their {n}% overall baseline with this colour.', { n: sideTally.score })}
                  />
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map((r) => {
              const isOpen = open.has(r.name);
              const thin = r.games < minGames;
              return (
                <React.Fragment key={r.name}>
                  <tr className="border-b border-line">
                    <td className="py-2 pr-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggle(r.name)}
                          className="flex items-center gap-1 text-left font-semibold text-fg hover:text-ink"
                        >
                          <ChevronRight className={`h-3.5 w-3.5 shrink-0 text-fg-3 transition-transform ${isOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                          <span>{r.name}</span>
                        </button>
                        <SampleWarning games={r.games} last={r.last} compact />
                      </div>
                    </td>
                    <td className="py-2 pr-2 text-xs tabular-nums text-fg-3">{r.eco ?? '–'}</td>
                    <td className="py-2 text-right tabular-nums text-fg">{r.games}</td>
                    <td className="py-2 pl-3 text-xs tabular-nums text-ink">{ago(r.last, undefined, t)}</td>
                    <td className="py-2 pl-2">
                      <WdlBar t={r} height={18} className={thin ? 'opacity-50' : ''} />
                    </td>
                    <td className="py-2 text-right">
                      <ScoreText score={r.score} tally={r} />
                    </td>
                    <td className={`py-2 text-right text-xs font-semibold tabular-nums ${thin ? 'text-fg-3' : r.delta >= 5 ? 'text-win' : r.delta <= -5 ? 'text-loss' : 'text-fg-2'}`}>
                      {r.delta > 0 ? '+' : r.delta < 0 ? '−' : '±'}
                      {Math.abs(r.delta)}%
                    </td>
                  </tr>
                  {isOpen &&
                    r.variations.map((v) => (
                      <tr key={v.name} className="border-b border-line bg-sunken/50 text-xs">
                        <td className="py-1.5 pl-6 pr-2 text-fg-2">{v.name.split(':').slice(1).join(':').trim() || v.name}</td>
                        <td className="py-1.5 pr-2 tabular-nums text-fg-3">{v.eco ?? '–'}</td>
                        <td className="py-1.5 text-right tabular-nums text-fg-2">{v.games}</td>
                        <td className="py-1.5 pl-3 tabular-nums text-fg-3">{ago(v.last, undefined, t)}</td>
                        <td className="py-1.5 pl-2">
                          <WdlBar t={v} height={12} />
                        </td>
                        <td className="py-1.5 text-right">
                          <ScoreText score={v.score} tally={v} />
                        </td>
                        <td />
                      </tr>
                    ))}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > shown && (
        <button type="button" onClick={() => setShown(rows.length)} className="mt-2 text-xs font-semibold text-ink hover:underline">
          {t('Show all {n} families', { n: rows.length })}
        </button>
      )}
    </div>
  );
}

function OpeningsSection({
  d,
  headline,
  families,
}: {
  d: OpponentDossier;
  headline: string;
  families: Record<Side, FamilyRow[]>;
}) {
  const { t } = useI18n();
  const calls = useMemo(() => openingCalls(d), [d]);
  // Open on the colour the headline talks about, so the list backs it up.
  const [side, setSide] = useState<Side>(
    calls.worst[0]?.side ?? calls.best[0]?.side ?? (d.sides.w.games >= d.sides.b.games ? 'w' : 'b')
  );
  const rows = families[side];
  const pick = (tone: 'leak' | 'strength', s: Side) => families[s].filter((r) => openingGapTone(r, d.minGames) === tone);
  const leaks = pick('leak', side).sort((a, b) => a.delta - b.delta).slice(0, 3);
  const strengths = pick('strength', side).sort((a, b) => b.delta - a.delta).slice(0, 3);
  const otherSide: Side = side === 'w' ? 'b' : 'w';
  const otherLeaks = pick('leak', otherSide).length;
  const otherStrengths = pick('strength', otherSide).length;
  const repeated = d.openingErrors.length;
  const colour = side === 'w' ? t('White') : t('Black');
  const other = side === 'w' ? t('Black') : t('White');
  return (
    <Panel
      id="mode"
      title={t('Openings')}
      hint={t('Their openings, where to aim')}
      action={
        <SegToggle
          value={side}
          options={[
            { id: 'w', label: t('They play White') },
            { id: 'b', label: t('They play Black') },
          ]}
          onChange={setSide}
          label={t('Colour')}
        />
      }
    >
      <p className="-mt-1 mb-4 text-sm text-fg">{headline}</p>
      <div className="grid gap-6 border-b border-line pb-5 lg:grid-cols-2">
        <div>
          <h3 className="text-base font-bold text-fg">
            {t('Their weak openings')}{' '}
            <span className="text-xs font-normal text-fg-3">{t('their openings as {colour}', { colour })}</span>
          </h3>
          {leaks.length === 0 ? (
            <div className="mt-3 text-sm text-fg-2">
              <p>{otherLeaks > 0 ? t('None as {colour}.', { colour }) : t('No major leaks.')}</p>
              {otherLeaks > 0 ? (
                <button type="button" onClick={() => setSide(otherSide)} className="mt-1 font-semibold text-ink hover:underline">
                  {t('Their weak openings are as {colour}: show them', { colour: other })}
                </button>
              ) : (
                repeated >= 2 && <p className="mt-1">{t('But they repeat {n} opening mistakes: see Opening errors below.', { n: repeated })}</p>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {leaks.map((r) => (
                <OpeningCallRow key={r.name} row={r} tone="leak" sideAvg={d.sides[side].score} colour={colour} />
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="text-base font-bold text-fg">
            {t('Their best ground')}{' '}
            <span className="text-xs font-normal text-fg-3">{t('steer away from these as {colour}', { colour: other })}</span>
          </h3>
          {strengths.length === 0 ? (
            <div className="mt-3 text-sm text-fg-2">
              <p>{otherStrengths > 0 ? t('None as {colour}.', { colour }) : t('Nothing stands out.')}</p>
              {otherStrengths > 0 && (
                <button type="button" onClick={() => setSide(otherSide)} className="mt-1 font-semibold text-ink hover:underline">
                  {t('Their best openings are as {colour}: show them', { colour: other })}
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {strengths.map((r) => (
                <OpeningCallRow key={r.name} row={r} tone="strength" sideAvg={d.sides[side].score} colour={colour} />
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="mt-5">
        <FamilyTable rows={rows} sideTally={d.sides[side]} minGames={d.minGames} />
      </div>
    </Panel>
  );
}

// ── Plan ────────────────────────────────────────────────────────────────────

const GROUP_LABEL = { opening: tk('Opening'), middlegame: tk('Middlegame'), endgame: tk('Endgame'), mind: tk('Mind and clock') } as const;
const TONE_LABEL = { exploit: tk('Use'), avoid: tk('Avoid'), warn: tk('Watch out'), info: tk('Know') } as const;
const TONE_CLASS = { exploit: 'text-win', avoid: 'text-loss', warn: 'text-warn', info: 'text-fg-2' } as const;

function PlanPanel({ d }: { d: OpponentDossier }) {
  const { t } = useI18n();
  const [mySide, setMySide] = useState<'w' | 'b'>('w');
  const plan = useMemo(() => battlePlan(d, mySide, t), [d, mySide, t]);
  return (
    <Panel
      id="plan"
      title={t('How to beat them')}
      action={
        <div role="group" aria-label={t('Your colour')} className="seg-track">
          {(['w', 'b'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={mySide === s} onClick={() => setMySide(s)} className={`px-3 py-1.5 text-xs ${mySide === s ? 'seg-tab-active' : 'seg-tab'}`}>
              {s === 'w' ? t('You play White') : t('You play Black')}
            </button>
          ))}
        </div>
      }
    >
      {!plan.headline ? (
        <Empty>{t('Not enough games for confident advice yet.')}</Empty>
      ) : (
        <>
          <p className="text-lg font-semibold leading-snug text-fg text-balance">{plan.headline.title}</p>
          <p className="mt-1 max-w-prose text-sm text-fg-2">
            {plan.headline.detail} <span className="tabular-nums">{plan.headline.evidence}</span>
          </p>
          <div className="mt-5 grid gap-x-8 gap-y-5 lg:grid-cols-2">
            {plan.groups.map((g) => (
              <div key={g.id}>
                <h4 className="border-b border-line pb-1.5 text-sm font-semibold text-fg">{t(GROUP_LABEL[g.id])}</h4>
                {g.items.length === 0 ? (
                  <p className="py-2.5 text-xs text-fg-2">{t('Nothing stands out in their games.')}</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {g.items.map((p) => (
                      <li key={p.id} className="py-2.5">
                        <p className="text-sm font-semibold text-fg">
                          <span className={TONE_CLASS[p.tone]}>{t(TONE_LABEL[p.tone])}:</span> {p.title}
                        </p>
                        {p.detail && <p className="mt-0.5 text-xs text-fg-2">{p.detail}</p>}
                        <p className="mt-0.5 text-2xs tabular-nums text-fg-3">{p.evidence}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}

// ── Rivals ──────────────────────────────────────────────────────────────────

function Form({ marks, max = 5 }: { marks: FormMark[]; max?: number }) {
  const list = marks.slice(0, max);
  const { t } = useI18n();
  const pts = list.reduce((s, m) => s + (m === '1' ? 1 : m === '½' ? 0.5 : 0), 0);
  return (
    <p className="flex items-baseline gap-2 font-narrow text-lg font-bold tabular-nums" aria-label={t('Form, newest first: {list}', { list: list.join(' ') })}>
      {list.map((m, i) => (
        <span key={i} className={m === '1' ? 'text-win' : m === '0' ? 'text-loss' : 'text-fg-2'} style={{ opacity: 1 - i * 0.12 }}>
          {m}
        </span>
      ))}
      <span className="ml-1 text-fg">
        {String(pts).replace('.5', '½')}/{list.length}
      </span>
    </p>
  );
}

function Matchup({ name, rating, row }: { name: string; rating: number | null; row: RivalRow }) {
  const mine = row.wins + row.draws / 2;
  const theirs = row.losses + row.draws / 2;
  const fmt = (n: number) => String(n).replace('.5', '½');
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
      <div className="min-w-0 text-right">
        <p className="truncate text-sm font-semibold text-fg" translate="no">{name}</p>
        {rating && <p className="text-2xs tabular-nums text-fg-3">{rating}</p>}
      </div>
      <p className="font-narrow text-4xl font-bold tabular-nums">
        <span className={mine > theirs ? 'text-win' : 'text-fg'}>{fmt(mine)}</span>
        <span className="mx-2 text-sm font-semibold text-fg-3">{t('vs')}</span>
        <span className={theirs > mine ? 'text-loss' : 'text-fg'}>{fmt(theirs)}</span>
      </p>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-fg" translate="no">{row.name}</p>
        {row.rating && <p className="text-2xs tabular-nums text-fg-3">{row.rating}</p>}
      </div>
    </div>
  );
}

function RivalCard({ kind, row, d }: { kind: 'nemesis' | 'prey'; row: RivalRow | null; d: OpponentDossier }) {
  const { t } = useI18n();
  return (
    <div className="min-w-0 p-4 sm:p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className={`text-base font-bold ${kind === 'nemesis' ? 'text-loss' : 'text-win'}`}>{kind === 'nemesis' ? t('Nemesis') : t('Favourite prey')}</h3>
        {row && (
          <span className="text-xs tabular-nums text-fg-3">
            {rivalGames(row, t)}
          </span>
        )}
      </div>
      {!row ? (
        <p className="text-sm text-fg-3">{kind === 'nemesis' ? t('Nobody has a winning record (3+ games).') : t('Nobody is beaten consistently (3+ games).')}</p>
      ) : (
        <>
          <Matchup name={d.username} rating={row.ownRating} row={row} />
          <p className="mt-3 text-xs text-fg-3">{t('Form · newest first')}</p>
          <Form marks={row.form} />
        </>
      )}
    </div>
  );
}

function RivalDetail({ row, d, games }: { row: RivalRow; d: OpponentDossier; games: OpponentGameSummary[] }) {
  const ids = useMemo(() => new Set(row.gameIds), [row.gameIds]);
  const subset = useMemo(() => games.filter((g) => ids.has(g.id)), [games, ids]);
  const [side, setSide] = useState<Side>(row.bySide.w.games >= row.bySide.b.games ? 'w' : 'b');
  const first = useMemo(() => movesFrom(subset, side, START4), [subset, side]);
  const sideT = row.bySide[side];
  const pct = (n: number) => (sideT.games ? Math.round((n / sideT.games) * 100) : 0);
  const { t } = useI18n();
  return (
    <div className="space-y-4 bg-sunken/40 px-3 py-4 sm:px-5">
      <Matchup name={d.username} rating={row.ownRating} row={row} />
      <p className="text-center text-xs tabular-nums text-fg-3">
        {rivalGames(row, t)}
      </p>
      <WdlBar t={row} height={8} />
      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="text-xs text-fg-3">{t('Win rate')}</p>
          <p className={`font-semibold tabular-nums ${scoreTone(row.games ? (row.wins / row.games) * 100 : null)}`}>{row.games ? Math.round((row.wins / row.games) * 100) : 0}%</p>
        </div>
        <div>
          <p className="text-xs text-fg-3">{t('Streak')}</p>
          <p className={`font-semibold ${row.streak?.result === 'win' ? 'text-win' : row.streak?.result === 'loss' ? 'text-loss' : 'text-fg'}`}>
            {row.streak ? (row.streak.result === 'win' ? tpl(t, row.streak.count, '{n} win', '{n} wins') : row.streak.result === 'loss' ? tpl(t, row.streak.count, '{n} loss', '{n} losses') : tpl(t, row.streak.count, '{n} draw', '{n} draws')) : '–'}
          </p>
        </div>
        <div>
          <p className="text-xs text-fg-3">{t('Avg moves')}</p>
          <p className="font-semibold tabular-nums text-fg">{row.avgMoves ?? '–'}</p>
        </div>
      </div>
      <div>
        <p className="text-xs text-fg-3">{t('Form')}</p>
        <Form marks={row.form} />
      </div>
      <div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs tabular-nums text-fg-2">
            {t('{n} games as {colour}: wins {w}%, draws {d}%, losses {l}%', { n: sideT.games, colour: side === 'w' ? t('White') : t('Black'), w: pct(sideT.wins), d: pct(sideT.draws), l: pct(sideT.losses) })}
          </p>
          <SegToggle value={side} options={[{ id: 'w', label: t('White') }, { id: 'b', label: t('Black') }]} onChange={setSide} label={t('Colour')} />
        </div>
        {first.moves.length === 0 ? (
          <p className="text-xs text-fg-3">{t('No games with this colour.')}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-2xs font-semibold text-fg-3">
                <th className="py-1 font-semibold">{t('Move')}</th>
                <th className="py-1 text-right font-semibold">{t('Games')}</th>
                <th className="w-[55%] py-1 pl-3 font-semibold">{t('W · D · L (%)')}</th>
                <th className="py-1 text-right font-semibold">{t('Score')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {first.moves.map((m) => (
                <tr key={m.san}>
                  <td className="py-1 font-semibold text-fg">1. {m.san}</td>
                  <td className="py-1 text-right tabular-nums text-fg-2">{m.games}</td>
                  <td className="py-1 pl-3">
                    <WdlBar t={m} height={16} />
                  </td>
                  <td className="py-1 text-right">
                    <ScoreText score={m.score} tally={m} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function HeadToHeadPanel({
  rows,
  d,
  games,
  userName,
  onUserNameChange,
}: {
  rows: RivalRow[];
  d: OpponentDossier;
  games: OpponentGameSummary[];
  userName: string;
  onUserNameChange: (v: string) => void;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [shown, setShown] = useState(10);
  const haveNumber = rows.filter((r) => r.score < 50).length;
  const me = userName.trim().toLowerCase();
  const filtered = rows.filter((r) => !q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase()) || (r.opening ?? '').toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Panel
      id="h2h"
      title={t('Head to head')}
      hint={
        <span className="tabular-nums">
          {t('{n} rivals met twice or more, {k} have their number', { n: rows.length, k: haveNumber })}
        </span>
      }
      action={
        <label className="relative">
          <span className="sr-only">{t('Search rival or opening')}</span>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('Search rival or opening…')}
            className="w-56 rounded-lg border border-line-strong bg-surface py-1.5 pl-8 pr-2 text-xs text-fg placeholder:text-fg-3 focus:border-ink"
          />
        </label>
      }
    >
      <label className="mb-3 flex flex-col gap-1.5 text-xs text-fg-2 sm:flex-row sm:items-center">
          <span className="shrink-0">{t('Your {platform} username', { platform: d.platform === 'chesscom' ? 'Chess.com' : 'Lichess' })}</span>
          <input
            value={userName}
            onChange={(e) => onUserNameChange(e.target.value)}
            placeholder={t('To find your own games against them…')}
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-fg placeholder:text-fg-3 focus:border-ink sm:max-w-[260px]"
          />
          {d.rivals.headToHead && (
            <span className="tabular-nums text-fg-3">
              {d.rivals.headToHead.games === 0 ? t('No games against you in this sample.') : t('{n} games against you, they score {score}%.', { n: d.rivals.headToHead.games, score: d.rivals.headToHead.score })}
            </span>
          )}
        </label>
      {rows.length === 0 ? (
        <Empty>{t('No opponent was met twice in this sample.')}</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-2xs font-semibold text-fg-3">
                <th className="w-8 py-1.5 font-semibold">#</th>
                <th className="py-1.5 font-semibold">{t('Rival')}</th>
                <th className="py-1.5 text-right font-semibold">{t('Games')}</th>
                <th className="py-1.5 pl-3 font-semibold">{t('Main opening')}</th>
                <th className="w-[28%] py-1.5 pl-2 font-semibold">{t('W · D · L (%)')}</th>
                <th className="py-1.5 text-right font-semibold">{t('Score')}</th>
                <th className="w-6" />
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, shown).map((r, i) => {
                const isOpen = open === r.name;
                const isMe = me && r.name.toLowerCase() === me;
                return (
                  <React.Fragment key={r.name}>
                    <tr className={`cursor-pointer border-b border-line hover:bg-sunken ${isMe ? 'bg-ink/8' : ''}`} onClick={() => setOpen(isOpen ? null : r.name)}>
                      <td className="py-2 text-xs tabular-nums text-fg-3">{i + 1}</td>
                      <td className="py-2 pr-2">
                        <button type="button" aria-expanded={isOpen} className="text-left font-semibold text-fg hover:text-ink" translate="no">
                          {r.name}
                          {r.rating ? <span className="ml-1 font-normal tabular-nums text-fg-3">{r.rating}</span> : null}
                          {isMe && <span className="ml-1.5 rounded bg-ink/15 px-1 text-2xs font-semibold text-ink">{t('you')}</span>}
                        </button>
                      </td>
                      <td className="py-2 text-right tabular-nums text-fg">{r.games}</td>
                      <td className="max-w-[180px] truncate py-2 pl-3 text-xs text-fg-2">{r.opening ?? '–'}</td>
                      <td className="py-2 pl-2">
                        <WdlBar t={r} height={18} />
                      </td>
                      <td className="py-2 text-right">
                        <ScoreText score={r.score} tally={r} />
                      </td>
                      <td className="py-2 text-right">
                        <ChevronRight className={`ml-auto h-3.5 w-3.5 text-fg-3 transition-transform ${isOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="border-b border-line">
                        <td colSpan={7} className="p-0">
                          <RivalDetail row={r} d={d} games={games} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {filtered.length > shown && (
        <button type="button" onClick={() => setShown(filtered.length)} className="mt-2 text-xs font-semibold text-ink hover:underline">
          {t('Show all {n} rivals', { n: filtered.length })}
        </button>
      )}
    </Panel>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────

export default function ScoutReport(props: ScoutReportProps) {
  const { sample, games, dossier: d, isAuthenticated = true, onSignIn } = props;
  const { t } = useI18n();
  const locked = !isAuthenticated && Boolean(onSignIn);
  const handleSignIn = onSignIn ?? (() => {});
  const reading = useMemo(() => readDossier(d, t), [d, t]);
  const facts = useMemo(() => factsFor(games), [games]);
  const families = useMemo(() => ({ w: familyTable(facts, 'w'), b: familyTable(facts, 'b') }), [facts]);
  const rivals = useMemo(() => rivalTable(facts), [facts]);
  const { nemesis, prey } = useMemo(() => nemesisAndPrey(rivals), [rivals]);

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="grid lg:grid-cols-2 lg:divide-x lg:divide-line">
        <PlayerCardPanel
          sample={sample}
          games={games}
          d={d}
          periodLabel={props.periodLabel}
          filtersOpen={props.filtersOpen}
          onToggleFilters={props.onToggleFilters}
        />
        <div className="border-t border-line lg:border-t-0">
          <PredictabilityPanel d={d} />
        </div>
      </div>
      {props.twinSlot && <div className="border-t border-line">{props.twinSlot}</div>}
      </div>

      {props.filtersOpen && props.filtersSlot}

      <nav aria-label={t('Report sections')} className="sticky top-0 z-20 -mx-3 flex gap-0.5 overflow-x-auto overscroll-x-contain border-b border-line bg-canvas px-3 py-1.5 sm:-mx-6 sm:px-6">
        {NAV.map((n) => (
          <a key={n.id} href={`#scout-${n.id}`} className="inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg">
            <span>{t(n.label)}</span>
            {locked && n.lockedWhenGuest && <Lock className="h-3 w-3 text-fg-3" aria-hidden="true" />}
          </a>
        ))}
      </nav>

      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        <OpeningsSection key={`${d.platform}:${d.username}`} d={d} headline={reading.headline} families={families} />
        <BlurredAuthGate
          locked={locked}
          title={t('Sign in to unlock the game plan')}
          description={t('See prioritized counter-strategies and concrete prep targets against this player.')}
          onSignIn={handleSignIn}
        >
          <PlanPanel d={d} />
        </BlurredAuthGate>
        <BlurredAuthGate
          locked={locked}
          title={t('Sign in to unlock rivals & head-to-head')}
          description={t('Discover their nemesis, easiest matchups, and your own head-to-head record.')}
          onSignIn={handleSignIn}
          className="divide-y divide-line"
        >
          <section id="scout-rivals" aria-labelledby="scout-rivals-h" className="scroll-mt-24">
            <div className="px-4 pt-4 sm:px-5 sm:pt-5">
              <h2 id="scout-rivals-h" className="font-narrow text-xl font-bold text-fg">
                {t('Frequent rivals')} <span className="ml-1 text-xs font-normal text-fg-3">{t('their nemesis, and their prey')}</span>
              </h2>
            </div>
            <div className="grid divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <RivalCard kind="nemesis" row={nemesis} d={d} />
              <RivalCard kind="prey" row={prey} d={d} />
            </div>
          </section>
          <HeadToHeadPanel rows={rivals} d={d} games={games} userName={props.userName} onUserNameChange={props.onUserNameChange} />
        </BlurredAuthGate>
        <div className="grid divide-y divide-line lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
          <BlurredAuthGate
            locked={locked}
            title={t('Sign in to unlock psychology radar')}
            description={t('Inspect tilt resistance, recovery after losses, loss streaks, and resignation habits.')}
            onSignIn={handleSignIn}
          >
            <PsychologyPanel d={d} reading={reading} />
          </BlurredAuthGate>
          <RecentPanel games={games} />
        </div>
        <BlurredAuthGate
          locked={locked}
          title={t('Sign in to unlock clock & mistake analysis')}
          description={t('See time-trouble patterns, phase accuracy, and engine blunder breakdowns.')}
          onSignIn={handleSignIn}
          className="divide-y divide-line"
        >
          <TimePanel facts={facts} />
          <MistakesPanel d={d} reading={reading} onEngineScan={props.onEngineScan} scanProgress={props.scanProgress} />
          {props.scanError && <p className="px-5 py-2 text-xs text-loss">{props.scanError}</p>}
        </BlurredAuthGate>
        <BlurredAuthGate
          locked={locked}
          title={t('Sign in to unlock gambits, endgames & move tree')}
          description={t('Explore their gambit traps, endgame weaknesses, and full interactive move tree.')}
          onSignIn={handleSignIn}
          className="divide-y divide-line"
        >
          <GambitsPanels facts={facts} />
          <EndgamesPanel facts={facts} d={d} minGames={d.minGames} />
          <RepertoirePanel
            games={games}
            d={d}
            reading={reading}
            repertoireTargets={props.repertoireTargets}
            onAddLine={props.onAddLine}
          />
        </BlurredAuthGate>
      </div>
    </div>
  );
}
