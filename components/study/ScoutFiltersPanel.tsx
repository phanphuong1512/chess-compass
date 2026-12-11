'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useId, useState } from 'react';
import { CalendarRange, Check, ChevronDown } from 'lucide-react';
import {
  DEFAULT_SCOUT_FILTERS,
  GAME_TYPES,
  PERIODS,
  TIME_CLASSES,
  filtersProblem,
  type ScoutFilters,
  type TimeClass,
} from '@/lib/chess/scoutFilters';

interface ScoutFiltersPanelProps {
  value: ScoutFilters;
  onChange: (next: ScoutFilters) => void;
  /** Shown as the primary button when given; the search form applies filters on submit instead. */
  onApply?: () => void;
  applying?: boolean;
  className?: string;
}

/** Time controls, rated/casual and period for a Scout sample. Defaults: everything, last 6 months. */
export default function ScoutFiltersPanel({ value, onChange, onApply, applying = false, className = '' }: ScoutFiltersPanelProps) {
  const { t } = useI18n();
  const id = useId();
  const [customOpen, setCustomOpen] = useState(value.period === 'custom');
  const problemKey = filtersProblem(value);
  const problem = problemKey ? t(problemKey) : null;

  const toggleClass = (tc: TimeClass) => {
    const has = value.timeClasses.includes(tc);
    const next = has ? value.timeClasses.filter((x) => x !== tc) : TIME_CLASSES.map((x) => x.id).filter((x) => x === tc || value.timeClasses.includes(x));
    onChange({ ...value, timeClasses: next });
  };

  const label = 'mb-2 block text-2xs font-semibold uppercase tracking-wide text-fg-3';

  return (
    <div className={`rounded-xl border border-line bg-surface p-4 ${className}`} role="group" aria-label={t('Filters')}>
      <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-[minmax(145px,0.85fr)_minmax(125px,0.75fr)_minmax(280px,1.4fr)]">
        <fieldset>
          <legend className={label}>{t('Time control')}</legend>
          <div className="space-y-1.5">
            {TIME_CLASSES.map((tc) => {
              const on = value.timeClasses.includes(tc.id);
              return (
                <label key={tc.id} className="flex cursor-pointer items-center gap-2 text-sm text-fg">
                  <input type="checkbox" checked={on} onChange={() => toggleClass(tc.id)} className="peer sr-only" />
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink ${
                      on ? 'border-ink bg-ink text-on-ink' : 'border-line-strong bg-surface'
                    }`}
                  >
                    {on && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  {t(tc.label)}
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className={label}>{t('Game type')}</legend>
          <div className="space-y-1.5">
            {GAME_TYPES.map((g) => {
              const on = value.gameType === g.id;
              return (
                <label key={g.id} className="flex cursor-pointer items-center gap-2 text-sm text-fg">
                  <input
                    type="radio"
                    name={`${id}-type`}
                    checked={on}
                    onChange={() => onChange({ ...value, gameType: g.id })}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink ${
                      on ? 'border-ink' : 'border-line-strong'
                    }`}
                  >
                    {on && <span className="h-2 w-2 rounded-full bg-ink" />}
                  </span>
                  {t(g.label)}
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="sm:col-span-2 md:col-span-1">
          <legend className={label}>{t('Period')}</legend>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-sunken p-1">
            {PERIODS.map((p) => {
              const on = value.period === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    onChange({ ...value, period: p.id });
                    setCustomOpen(false);
                  }}
                  className={`rounded-md px-2 py-1.5 text-xs font-semibold whitespace-nowrap tabular-nums transition-colors ${
                    on ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
                  }`}
                >
                  {t(p.label)}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            aria-expanded={customOpen}
            onClick={() => {
              const open = !customOpen;
              setCustomOpen(open);
              if (open) onChange({ ...value, period: 'custom' });
              else if (value.period === 'custom') onChange({ ...value, period: DEFAULT_SCOUT_FILTERS.period });
            }}
            className={`mt-2 flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              value.period === 'custom' ? 'border-ink text-fg' : 'border-line text-fg-2 hover:text-fg'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Custom date range')}
            </span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${customOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {customOpen && (
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="min-w-0 space-y-1">
                <span className="block text-2xs text-fg-3">{t('From')}</span>
                <input
                  type="date"
                  value={value.from ?? ''}
                  max={value.to ?? undefined}
                  onChange={(e) => onChange({ ...value, period: 'custom', from: e.target.value || null })}
                  className="w-full rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-xs text-fg focus:border-ink"
                />
              </label>
              <label className="min-w-0 space-y-1">
                <span className="block text-2xs text-fg-3">{t('To')}</span>
                <input
                  type="date"
                  value={value.to ?? ''}
                  min={value.from ?? undefined}
                  onChange={(e) => onChange({ ...value, period: 'custom', to: e.target.value || null })}
                  className="w-full rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-xs text-fg focus:border-ink"
                />
              </label>
            </div>
          )}
          <p className="mt-2 text-2xs text-fg-3">{t('Every game in the period is downloaded, up to the game limit.')}</p>
        </fieldset>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => {
            onChange({ ...DEFAULT_SCOUT_FILTERS });
            setCustomOpen(false);
          }}
          className="text-xs font-semibold text-fg-2 underline-offset-2 hover:text-fg hover:underline"
        >
          {t('Reset')}
        </button>
        {problem && <p className="flex-1 text-right text-xs text-loss">{problem}</p>}
        {onApply && (
          <button
            type="button"
            onClick={onApply}
            disabled={!!problem || applying}
            className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-60"
          >
            {applying ? t('Applying…') : t('Apply filters')}
          </button>
        )}
      </div>
    </div>
  );
}
