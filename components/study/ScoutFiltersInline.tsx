'use client';

import React from 'react';
import { Check, Hourglass, Mail, Rocket, Timer, Zap, type LucideIcon } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { PERIODS, TIME_CLASSES, filtersProblem, type ScoutFilters, type TimeClass } from '@/lib/chess/scoutFilters';

export const TIME_CLASS_ICONS: Record<TimeClass, LucideIcon> = {
  bullet: Rocket,
  blitz: Zap,
  rapid: Timer,
  classical: Hourglass,
  daily: Mail,
};

/**
 * The Scout form's filters, always visible: time-control tiles (several can be on), period,
 * the game limit, and "Rated games only". The report keeps the fuller ScoutFiltersPanel.
 */
export default function ScoutFiltersInline<Size extends number | 'all'>({
  value,
  onChange,
  size,
  sizes,
  onSizeChange,
  disabled,
  showRated = true,
}: {
  value: ScoutFilters;
  onChange: (next: ScoutFilters) => void;
  size: Size;
  sizes: Size[];
  onSizeChange: (n: Size) => void;
  disabled?: boolean;
  /** False when the form shows RatedOnlyCheckbox itself, next to its submit button. */
  showRated?: boolean;
}) {
  const { t, num } = useI18n();
  const problem = filtersProblem(value);
  const label = 'mb-2 block text-xs font-medium text-fg-2';
  const segment = (on: boolean) =>
    `whitespace-nowrap rounded-md px-1.5 py-1.5 text-xs sm:py-[calc(0.625rem+clamp(0px,(100vh_-_740px)/24,0.625rem))] font-semibold tabular-nums transition-colors ${
      on ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
    }`;

  const toggleClass = (tc: TimeClass) => {
    const has = value.timeClasses.includes(tc);
    const next = has
      ? value.timeClasses.filter((x) => x !== tc)
      : TIME_CLASSES.map((x) => x.id).filter((x) => x === tc || value.timeClasses.includes(x));
    onChange({ ...value, timeClasses: next });
  };

  return (
    <div className="space-y-3 rounded-xl border border-line bg-sunken/40 p-3 sm:space-y-4 sm:p-4" role="group" aria-label={t('Filters')}>
      <fieldset disabled={disabled}>
        <legend className={label}>{t('Time control')}</legend>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {TIME_CLASSES.map((tc) => {
            const on = value.timeClasses.includes(tc.id);
            const Icon = TIME_CLASS_ICONS[tc.id];
            return (
              <button
                key={tc.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleClass(tc.id)}
                className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center sm:py-[calc(0.875rem+clamp(0px,(100vh_-_740px)/12,1.25rem))] transition-colors ${
                  on ? 'border-ink bg-ink/[0.06] text-fg' : 'border-line bg-surface text-fg-2 hover:border-line-strong hover:text-fg'
                }`}
              >
                <Icon className={`h-4 w-4 ${on ? 'text-ink' : ''}`} aria-hidden="true" />
                <span className="max-w-full text-2xs font-semibold leading-tight sm:truncate sm:text-xs">{t(tc.label)}</span>
              </button>
            );
          })}
        </div>
        {problem && <p className="mt-1.5 text-xs text-loss">{t(problem)}</p>}
      </fieldset>

      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <fieldset disabled={disabled} className="min-w-0">
          <legend className={label}>{t('Period')}</legend>
          <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-sunken p-0.5 sm:flex sm:[&>button]:flex-1">
            {PERIODS.map((p) => (
              <button key={p.id} type="button" aria-pressed={value.period === p.id} onClick={() => onChange({ ...value, period: p.id })} className={segment(value.period === p.id)}>
                {t(p.label)}
              </button>
            ))}
          </div>
          {value.period === 'custom' && <p className="mt-1.5 text-2xs text-fg-3">{t('Custom date range')}</p>}
        </fieldset>
        <fieldset disabled={disabled} className="min-w-0">
          <legend className={label}>{t('Their latest games, at most')}</legend>
          <div className="flex gap-0.5 rounded-lg bg-sunken p-0.5 [&>button]:flex-1">
            {sizes.map((n) => (
              <button key={String(n)} type="button" aria-pressed={size === n} onClick={() => onSizeChange(n)} className={segment(size === n)}>
                {n === 'all' ? t('All') : num(n)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {showRated && <RatedOnlyCheckbox value={value} onChange={onChange} disabled={disabled} />}
    </div>
  );
}

/** "Rated games only", on its own so a form can put it next to its submit button. */
export function RatedOnlyCheckbox({
  value,
  onChange,
  disabled,
}: {
  value: ScoutFilters;
  onChange: (next: ScoutFilters) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-fg">
      <input
        type="checkbox"
        disabled={disabled}
        checked={value.gameType === 'rated'}
        onChange={(e) => onChange({ ...value, gameType: e.target.checked ? 'rated' : 'all' })}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink ${
          value.gameType === 'rated' ? 'border-ink bg-ink text-on-ink' : 'border-line-strong bg-surface'
        }`}
      >
        {value.gameType === 'rated' && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      {t('Rated games only')}
    </label>
  );
}
