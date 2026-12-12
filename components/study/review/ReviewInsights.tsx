'use client';

import { BookOpen, CheckCircle2, ChevronLeft } from 'lucide-react';
import { Clock } from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import type { GameInsightsData, PhaseData } from '@/lib/chess/gameReview';
import { tk } from '@/lib/i18n';
import type { ImportedGame } from '@/types/chess';
import AccuracyRing from './AccuracyRing';

type Side = 'white' | 'black';

const PHASES = [
  ['opening', tk('Opening')],
  ['middlegame', tk('Middlegame')],
  ['endgame', tk('Endgame')],
] as const;

function PhaseCard({
  label,
  phase,
  userColor,
  opponent,
  onOpenPly,
}: {
  label: string;
  phase: PhaseData | null;
  userColor: Side;
  opponent: string;
  onOpenPly: (ply: number) => void;
}) {
  const { t } = useI18n();
  const mine = phase ? (userColor === 'white' ? phase.whiteAccuracy : phase.blackAccuracy) : null;
  const theirs = phase ? (userColor === 'white' ? phase.blackAccuracy : phase.whiteAccuracy) : null;
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-xl border border-fg/[0.06] bg-fg/[0.02] p-3.5">
      <span className="text-xs font-bold text-fg">{label}</span>
      {mine === null || !phase ? (
        <div className="flex size-20 items-center justify-center">
          <span className="text-xs text-fg-3">{t('Not reached')}</span>
        </div>
      ) : (
        <>
          <AccuracyRing accuracy={mine} shown={`${mine.toFixed(0)}%`} className="size-20" />
          {theirs !== null && (
            <span className="max-w-full truncate text-2xs text-fg-2">
              {opponent}: <strong className="font-mono text-fg">{theirs.toFixed(0)}%</strong>
            </span>
          )}
          <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
            {phase.userErrors.length === 0 ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-win/30 bg-win/15 px-2 py-0.5 text-2xs font-bold text-win">
                <CheckCircle2 className="h-3 w-3" /> {t('No errors')}
              </span>
            ) : (
              phase.userErrors.slice(0, 6).map((err) => (
                <button
                  key={err.ply}
                  type="button"
                  onClick={() => onOpenPly(err.ply)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-fg/10 bg-fg/5 px-1.5 py-0.5 font-mono text-2xs font-bold text-fg transition-colors hover:bg-fg/15"
                  title={t('Go to {move} (−{n}% win chance)', { move: `${err.moveNum}. ${err.san}`, n: err.winDrop })}
                >
                  <ClassificationIcon classification={err.classification} size={13} />
                  <span>{err.san}</span>
                </button>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** One row of the side-by-side comparison: White's figure, the label, Black's figure. */
function CompareRow({ label, white, black, strong }: { label: string; white: string; black: string; strong?: boolean }) {
  const weight = strong ? 'font-extrabold tabular-nums' : 'font-bold';
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5">
      <span className={`font-mono text-sm text-fg ${weight}`}>{white}</span>
      <span className="text-xs font-semibold text-fg-2">{label}</span>
      <span className={`text-right font-mono text-sm text-fg ${weight}`}>{black}</span>
    </div>
  );
}

/** Opening, accuracy per phase, key moments and a comparison of both players. */
export default function ReviewInsights({
  game,
  insights,
  userColor,
  onOpenPly,
  onBack,
}: {
  game: ImportedGame;
  insights: GameInsightsData;
  userColor: Side;
  onOpenPly: (ply: number) => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const dots = userColor === 'white' ? '. ' : '... ';
  const or = (v: number | null, unit = '') => (v === null ? '—' : `${v}${unit}`);
  const { costliestMove: costly, longestThink: think } = insights;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-fg-2 transition-colors hover:text-fg">
          <ChevronLeft className="h-4 w-4" />
          <span>{t('Back to Report')}</span>
        </button>
        <span className="text-xs font-bold text-win">{t('Game Insights')}</span>
      </div>

      <div className="flex items-center gap-3.5 rounded-2xl border border-fg/10 bg-fg/[0.03] px-4 py-3.5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-ink/30 bg-ink/15 text-ink">
          <BookOpen className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-extrabold text-fg">{insights.openingName ?? t('Unknown opening')}</p>
            {insights.openingEco && (
              <span className="rounded bg-fg/10 px-1.5 py-0.5 font-mono text-2xs font-bold text-fg">{insights.openingEco}</span>
            )}
          </div>
          {insights.lastBookPly > 0 && (
            <p className="mt-0.5 text-xs text-fg-2">{t('Last book move: move {n}', { n: Math.ceil(insights.lastBookPly / 2) })}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-fg/10 bg-fg/[0.02] p-4 sm:p-5">
        <p className="text-2xs font-bold text-fg-2">{t('Accuracy by Phase')}</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {PHASES.map(([key, label]) => (
            <PhaseCard
              key={key}
              label={t(label)}
              phase={insights.phases[key]}
              userColor={userColor}
              opponent={userColor === 'white' ? game.black : game.white}
              onOpenPly={onOpenPly}
            />
          ))}
        </div>
      </div>

      {(costly || think) && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {costly && (
            <button
              type="button"
              onClick={() => onOpenPly(costly.ply)}
              className="flex cursor-pointer items-center gap-3.5 rounded-2xl border border-fg/10 bg-fg/[0.03] px-4 py-3.5 text-left transition-colors hover:bg-fg/[0.06]"
            >
              <ClassificationIcon classification={costly.classification} size={32} />
              <div className="min-w-0 flex-1">
                <p className="text-2xs font-bold text-fg-2">{t('Costliest Move')}</p>
                <p className="mt-0.5 text-sm font-extrabold text-fg">
                  {costly.moveNum}
                  {dots}
                  {costly.san}{' '}
                  <span className="font-mono text-xs font-bold text-loss">{t('(−{n}% win chance)', { n: costly.winDrop })}</span>
                </p>
                {costly.bestSan && <p className="mt-0.5 font-mono text-xs text-win">{t('Best was {move}', { move: costly.bestSan })}</p>}
              </div>
            </button>
          )}
          {think && (
            <button
              type="button"
              onClick={() => onOpenPly(think.ply)}
              className="flex cursor-pointer items-center gap-3.5 rounded-2xl border border-fg/10 bg-fg/[0.03] px-4 py-3.5 text-left transition-colors hover:bg-fg/[0.06]"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-ink/30 bg-ink/15 text-ink">
                <Clock className="h-5 w-5" weight="bold" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-2xs font-bold text-fg-2">{t('Longest Think')}</p>
                <p className="mt-0.5 text-sm font-extrabold text-fg">
                  {think.timeSeconds}s{' '}
                  <span className="text-xs font-normal text-fg-2">
                    {t('on')} {think.moveNum}
                    {dots}
                    {think.san}
                  </span>
                </p>
              </div>
            </button>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-fg/10 bg-fg/[0.02] p-4 sm:p-5">
        <div className="mb-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-fg/10 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full bg-raised ring-2 ring-fg/20" />
            <span className="truncate text-xs font-bold text-fg">{game.white}</span>
          </div>
          <span className="text-2xs font-bold text-fg-3">{t('vs')}</span>
          <div className="flex min-w-0 items-center justify-end gap-2">
            <span className="truncate text-xs font-bold text-fg">{game.black}</span>
            <span className="size-2.5 shrink-0 rounded-full border border-fg/50 bg-surface" />
          </div>
        </div>
        <div className="flex flex-col divide-y divide-fg/[0.05]">
          <CompareRow label={t('Rating')} white={or(insights.whiteRating)} black={or(insights.blackRating)} strong />
          <CompareRow label={t('Avg Centipawn Loss (ACPL)')} white={or(insights.whiteAcpl)} black={or(insights.blackAcpl)} />
          {(insights.whiteAvgMoveTime !== null || insights.blackAvgMoveTime !== null) && (
            <CompareRow label={t('Avg Move Time')} white={or(insights.whiteAvgMoveTime, 's')} black={or(insights.blackAvgMoveTime, 's')} />
          )}
        </div>
      </div>
    </div>
  );
}
