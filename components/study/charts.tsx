'use client';
import { useI18n } from '@/components/i18n/I18nProvider';

import React from 'react';
import { formatChessScore } from '@/lib/chess/scoreFormat';

/*
 * Small chart primitives shared by the study views. Plain HTML boxes, so they inherit
 * the theme tokens and stay crisp at any width. Every chart carries a text equivalent
 * for screen readers via aria-label.
 */

export interface Segment {
  value: number;
  /** Tailwind background class from the token set, e.g. bg-win. */
  className: string;
  label: string;
}

/** One horizontal bar split into proportional segments. */
export function StackedBar({
  segments,
  height = 8,
  className = '',
  label,
}: {
  segments: Segment[];
  height?: number;
  className?: string;
  label?: string;
}) {
  const { t } = useI18n();
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const aria =
    label ??
    segments
      .filter((s) => s.value > 0)
      .map((s) => `${s.label} ${s.value}`)
      .join(', ');
  return (
    <div
      role="img"
      aria-label={aria || t('No data')}
      className={`flex w-full gap-px overflow-hidden rounded-full bg-fg/8 ${className}`}
      style={{ height }}
    >
      {total > 0 &&
        segments.map((s) =>
          s.value > 0 ? (
            <div
              key={s.label}
              className={`h-full first:rounded-l-full last:rounded-r-full ${s.className}`}
              style={{ width: `${(s.value / total) * 100}%` }}
            />
          ) : null
        )}
    </div>
  );
}

export function LegendDot({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-fg-2">
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${className}`} />
      {children}
    </span>
  );
}

export interface Column {
  key: string;
  label: string;
  value: number;
  /** Highlighted column uses the ink colour, others a quiet tint. */
  highlight?: boolean;
  title?: string;
}

/** Vertical columns with the value printed on top and the label below. */
export function ColumnChart({
  data,
  height = 96,
  label,
  formatValue: formatFn,
  valueFormat,
  emptyText,
}: {
  data: Column[];
  height?: number;
  label: string;
  formatValue?: (v: number) => string;
  /** Serializable alternative to formatValue for server components: 'compact' shows 20K, 1.2M. */
  valueFormat?: 'compact';
  /** Shown in place of the columns when every value is zero. */
  emptyText?: string;
}) {
  const formatValue =
    formatFn ??
    (valueFormat === 'compact'
      ? (v: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
      : (v: number) => String(v));
  const max = Math.max(1, ...data.map((d) => d.value));
  if (emptyText && data.every((d) => d.value === 0)) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-line px-3 py-6 text-center text-xs text-fg-3">
        {emptyText}
      </div>
    );
  }
  return (
    <figure aria-label={label} className="w-full">
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((d) => (
          <div key={d.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={d.title}>
            <span className={`text-2xs tabular-nums ${d.value > 0 ? 'text-fg-2' : 'text-fg-3'}`}>
              {d.value > 0 ? formatValue(d.value) : ''}
            </span>
            <div
              className={`w-full rounded-t-[3px] ${d.highlight ? 'bg-ink' : 'bg-fg/15'}`}
              style={{ height: `${d.value > 0 ? Math.max(4, (d.value / max) * (height - 22)) : 2}px` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 border-t border-line pt-1.5">
        {data.map((d) => (
          <span key={d.key} className="min-w-0 flex-1 truncate text-center text-2xs text-fg-3">
            {d.label}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        {label}: {data.map((d) => `${d.label} ${d.value}`).join(', ')}
      </figcaption>
    </figure>
  );
}

/** Wins, draws and losses as one bar with scoresheet marks (1, ½, 0) underneath. */
export function ResultBar({
  wins,
  draws,
  losses,
  height = 8,
  showCounts = true,
  perspective = 'their',
}: {
  wins: number;
  draws: number;
  losses: number;
  height?: number;
  showCounts?: boolean;
  /** Whose results these are, for the accessible label. */
  perspective?: 'their' | 'your';
}) {
  const { t } = useI18n();
  const { pointsText, total: n, scorePct: score } = formatChessScore(wins, draws, losses);
  return (
    <div className="w-full">
      <StackedBar
        height={height}
        label={t(perspective === 'their' ? 'Their results: {w} wins, {d} draws, {l} losses, {pts}/{n} pts ({score}% score)' : 'Your results: {w} wins, {d} draws, {l} losses, {pts}/{n} pts ({score}% score)', { w: wins, d: draws, l: losses, pts: pointsText, n, score })}
        segments={[
          { value: wins, className: 'bg-win', label: t('Wins') },
          { value: draws, className: 'bg-draw', label: t('Draws') },
          { value: losses, className: 'bg-loss', label: t('Losses') },
        ]}
      />
      {showCounts && (
        <div className="mt-1 flex items-center justify-between text-xs tabular-nums text-fg-2">
          <span>
            <span className="text-win">1</span>&nbsp;×{wins}
            <span className="mx-1.5 text-fg-3/60">/</span>
            <span className="text-fg-2">½</span>&nbsp;×{draws}
            <span className="mx-1.5 text-fg-3/60">/</span>
            <span className="text-loss">0</span>&nbsp;×{losses}
          </span>
          <span className="font-semibold text-fg">
            {t('{pts}/{n} pts ({score}% score)', { pts: pointsText, n, score })}
          </span>
        </div>
      )}
    </div>
  );
}

/** A single proportion as a thin meter with its percentage. */
export function Meter({
  value,
  max = 100,
  className = 'bg-ink',
  label,
}: {
  value: number;
  max?: number;
  className?: string;
  label: string;
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-fg/8"
    >
      <div className={`h-full rounded-full ${className}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
