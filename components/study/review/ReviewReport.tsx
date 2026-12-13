'use client';

import { useMemo } from 'react';
import { Clock, Play, RefreshCw } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import { ChessKingIcon } from '@/components/icons/ChessPieceIcons';
import { CLASSIFICATION_META, detectGamePhases, type GameReviewResult, type MoveClassification } from '@/lib/chess/gameReview';
import { accuracyToPerformanceBadge, computeComparisonRadar } from '@/lib/chess/gameInsights';
import type { ImportedGame } from '@/types/chess';
import EvalChart from './EvalChart';

type Side = 'white' | 'black';

const REPORT_GRADES: readonly MoveClassification[] = [
  'book',
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'inaccuracy',
  'mistake',
  'miss',
  'blunder',
];

function precisionBadgeClass(acc: number): string {
  if (acc >= 85) return 'bg-win text-on-ink';
  if (acc >= 70) return 'bg-warn text-on-mark';
  return 'bg-loss text-on-ink';
}

function PhaseBadgeCell({ accuracy, label }: { accuracy: number | null; label: string }) {
  const { t } = useI18n();
  const grade = accuracyToPerformanceBadge(accuracy);
  if (!grade || accuracy === null) {
    return <span className="text-xs font-semibold text-fg-3">–</span>;
  }
  const meta = CLASSIFICATION_META[grade];
  return (
    <span
      title={`${label}: ${accuracy.toFixed(1)}% (${t(meta.label)})`}
      className="inline-flex items-center gap-1.5"
    >
      <ClassificationIcon classification={grade} size={22} />
      <span className="font-mono text-[11px] font-semibold tabular-nums text-fg-2">
        {accuracy.toFixed(0)}%
      </span>
    </span>
  );
}

/**
 * ChessFlare-inspired Summary view inside the right-hand panel:
 * Eval curve -> 5-axis You vs Opponent Radar -> Players & Precision -> Move Tally -> Phase Performance Badges -> Start button.
 */
export default function ReviewReport({
  game,
  review,
  insights,
  userColor,
  currentPly,
  retryCount,
  onOpenPly,
  onStartRetry,
}: {
  game: ImportedGame;
  review: GameReviewResult;
  insights: ReturnType<typeof import('@/lib/chess/gameInsights').computeGameInsights>;
  userColor: Side;
  currentPly: number;
  retryCount: number;
  onOpenPly: (ply: number) => void;
  onStartRetry: () => void;
}) {
  const { t } = useI18n();
  const phases = useMemo(() => detectGamePhases(review.positions), [review.positions]);
  const radarAxes = useMemo(
    () => computeComparisonRadar(review, insights, userColor),
    [review, insights, userColor]
  );

  // 5-axis pentagon coordinates
  const cx = 135;
  const cy = 102;
  const R = 58;
  const pointAt = (i: number, frac: number) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return { x: cx + R * frac * Math.cos(angle), y: cy + R * frac * Math.sin(angle) };
  };
  const youPoly = radarAxes
    .map((a, i) => pointAt(i, Math.max(0.1, Math.min(1, a.you / 100))))
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const oppPoly = radarAxes
    .map((a, i) => pointAt(i, Math.max(0.1, Math.min(1, a.opponent / 100))))
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  const platformName = game.platform === 'lichess' ? 'Lichess' : 'Chess.com';
  const tcLabel = game.timeControl || '';
  const whiteOverall = review.whiteAccuracy;
  const blackOverall = review.blackAccuracy;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
        {/* 1. Eval curve with phase dividers */}
        <EvalChart
          moves={review.moves}
          currentPly={currentPly}
          onSelectPly={onOpenPly}
          height={82}
          middlegameStartPly={phases.middlegameStartPly}
          endgameStartPly={phases.endgameStartPly}
          openingLabel={t('Opening')}
          middlegameLabel={t('Middlegame')}
          endgameLabel={t('Endgame')}
        />

        {/* 2. 5-axis You vs Opponent Radar (Ảnh 3) */}
        <div className="rounded-xl border border-line bg-raised p-3.5">
          <svg viewBox="0 0 270 198" className="mx-auto w-full max-w-[265px]" role="img" aria-label={t('Performance radar')}>
            {[0.33, 0.66, 1].map((frac) => (
              <polygon
                key={frac}
                points={radarAxes
                  .map((_, i) => {
                    const p = pointAt(i, frac);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="var(--line-strong)"
                strokeWidth="1"
              />
            ))}
            {radarAxes.map((_, i) => {
              const p = pointAt(i, 1);
              return (
                <line
                  key={i}
                  x1={cx}
                  y1={cy}
                  x2={p.x.toFixed(1)}
                  y2={p.y.toFixed(1)}
                  stroke="var(--line)"
                  strokeWidth="1"
                />
              );
            })}
            <polygon
              points={oppPoly}
              fill="none"
              stroke="var(--ink)"
              strokeWidth="1.75"
              strokeDasharray="4 3"
              strokeLinejoin="round"
            />
            <polygon
              points={youPoly}
              fill="var(--warn)"
              fillOpacity="0.22"
              stroke="var(--warn)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {radarAxes.map((a, i) => {
              const p = pointAt(i, 1.32);
              return (
                <text
                  key={a.id}
                  x={p.x.toFixed(1)}
                  y={p.y.toFixed(1)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-fg-2 text-[9px] font-semibold"
                >
                  {t(a.label)}
                </text>
              );
            })}
          </svg>
          <div className="mt-1 flex items-center justify-center gap-4 text-[11px] font-semibold text-fg-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 bg-warn" aria-hidden="true" />
              {t('You')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 border-t-2 border-dashed border-ink" aria-hidden="true" />
              {t('Opponent')}
            </span>
          </div>
        </div>

        {/* 3. Platform & Time control bar + Players & Precision (Ảnh 3 & 4) */}
        <div className="rounded-xl border border-line bg-raised p-3.5 space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-2 text-xs text-fg-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
              <PlatformLogo platform={game.platform} size={14} />
              {platformName}
            </span>
            {tcLabel && (
              <span className="inline-flex items-center gap-1 tabular-nums text-fg-3">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {tcLabel}
              </span>
            )}
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
            <div className="flex flex-col items-center gap-1 min-w-0">
              <ChessKingIcon color="white" size={18} />
              <span className="max-w-full truncate text-xs font-bold text-fg" translate="no">
                {game.white}
              </span>
              {game.whiteRating ? (
                <span className="text-[11px] tabular-nums text-fg-3">{game.whiteRating}</span>
              ) : null}
              <span className={`mt-0.5 rounded-md px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums ${precisionBadgeClass(whiteOverall)}`}>
                {whiteOverall.toFixed(1)}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 text-[11px] font-semibold text-fg-3">
              <span>{t('Players')}</span>
              <span className="mt-4">{t('Precision')}</span>
            </div>

            <div className="flex flex-col items-center gap-1 min-w-0">
              <ChessKingIcon color="black" size={18} />
              <span className="max-w-full truncate text-xs font-bold text-fg" translate="no">
                {game.black}
              </span>
              {game.blackRating ? (
                <span className="text-[11px] tabular-nums text-fg-3">{game.blackRating}</span>
              ) : null}
              <span className={`mt-0.5 rounded-md px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums ${precisionBadgeClass(blackOverall)}`}>
                {blackOverall.toFixed(1)}
              </span>
            </div>
          </div>

          {/* 4. Classification tally */}
          <div className="space-y-1 border-t border-line pt-2.5">
            {REPORT_GRADES.map((grade) => {
              const meta = CLASSIFICATION_META[grade];
              const w = review.counts.white[grade] || 0;
              const b = review.counts.black[grade] || 0;
              if ((grade === 'excellent' || grade === 'miss') && w === 0 && b === 0) return null;
              return (
                <div
                  key={grade}
                  title={t(meta.label)}
                  className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md px-2 py-0.5 text-xs hover:bg-fg/[0.03]"
                >
                  <span className="text-center font-mono font-bold tabular-nums" style={{ color: w ? meta.dotColor : 'var(--fg-3)' }}>
                    {w}
                  </span>
                  <div className="flex w-10 items-center justify-center">
                    <ClassificationIcon classification={grade} size={18} />
                  </div>
                  <span className="text-center font-mono font-bold tabular-nums" style={{ color: b ? meta.dotColor : 'var(--fg-3)' }}>
                    {b}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 5. Phase performance using move classification badges (Ảnh 4 with Best/Great/Good icons instead of A/B/C) */}
          <div className="space-y-2 border-t border-line pt-3">
            {[
              { label: t('Performance'), w: whiteOverall, b: blackOverall, strong: true },
              {
                label: t('Opening'),
                w: insights.phases.opening?.whiteAccuracy ?? null,
                b: insights.phases.opening?.blackAccuracy ?? null,
              },
              {
                label: t('Middlegame'),
                w: insights.phases.middlegame?.whiteAccuracy ?? null,
                b: insights.phases.middlegame?.blackAccuracy ?? null,
              },
              {
                label: t('Endgame'),
                w: insights.phases.endgame?.whiteAccuracy ?? null,
                b: insights.phases.endgame?.blackAccuracy ?? null,
              },
            ].map((row) => (
              <div key={row.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="flex justify-center">
                  <PhaseBadgeCell accuracy={row.w} label={`${t('White')} · ${row.label}`} />
                </div>
                <span className={`text-center ${row.strong ? 'text-xs font-bold text-fg' : 'text-[11px] font-medium text-fg-2'}`}>
                  {row.label}
                </span>
                <div className="flex justify-center">
                  <PhaseBadgeCell accuracy={row.b} label={`${t('Black')} · ${row.label}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom sticky Start button (Ảnh 3 & 4) */}
      <div className="shrink-0 space-y-2 border-t border-line bg-surface p-3.5">
        <button
          type="button"
          onClick={() => onOpenPly(1)}
          className="btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-extrabold"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>{t('Start')}</span>
        </button>
        {retryCount > 0 && (
          <button
            type="button"
            onClick={onStartRetry}
            className="btn-tactile flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
            <span>{t('Retry mistakes ({n})', { n: retryCount })}</span>
          </button>
        )}
      </div>
    </div>
  );
}
