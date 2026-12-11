'use client';

import React from 'react';
import { GearSix, Sun, Moon } from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { LOCALES, LOCALE_NAMES } from '@/lib/i18n';
import { usePopover } from './usePopover';

type Theme = 'light' | 'dark';

function readTheme(): Theme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function applyTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('cc_theme', next);
  } catch {
    // storage unavailable: the choice lasts for this page only
  }
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string; lang?: string; Icon?: React.ElementType }>;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="px-0.5 pb-1.5 text-xs font-semibold text-fg-2">{label}</p>
      <div role="group" aria-label={label} className="grid grid-cols-2 gap-0.5 rounded-lg bg-sunken p-0.5">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              lang={o.lang}
              aria-pressed={active}
              onClick={() => onChange(o.value)}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                active ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-fg-2 hover:text-fg'
              }`}
            >
              {o.Icon && <o.Icon size={14} weight={active ? 'fill' : 'regular'} aria-hidden="true" />}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Settings button in the sidebar footer: language and theme in one small popover.
 * The popover is positioned against the footer's utility row, which must be `relative`.
 */
export default function SettingsMenu() {
  const { t, locale, setLocale } = useI18n();
  const { open, setOpen, rootRef } = usePopover();
  const [theme, setTheme] = React.useState<Theme>('dark');

  React.useEffect(() => {
    setTheme(readTheme());
  }, []);

  const chooseTheme = (next: Theme) => {
    applyTheme(next);
    setTheme(next);
  };

  return (
    <div ref={rootRef}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors duration-150 ${
          open ? 'bg-rail-active text-rail-fg' : 'text-rail-fg-2 hover:bg-rail-hover hover:text-rail-fg'
        }`}
      >
        <GearSix size={16} weight={open ? 'fill' : 'regular'} aria-hidden="true" />
        <span className="truncate">{t('Settings')}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('Settings')}
          className="absolute bottom-full right-0 z-50 mb-2 w-[208px] max-w-full space-y-3 rounded-xl border border-line bg-raised p-3 text-fg shadow-[0_8px_24px_-8px_oklch(0_0_0/0.35)]"
        >
          <Segmented
            label={t('Language')}
            value={locale}
            onChange={setLocale}
            options={LOCALES.map((l) => ({ value: l, label: LOCALE_NAMES[l], lang: l }))}
          />
          <Segmented<Theme>
            label={t('Theme')}
            value={theme}
            onChange={chooseTheme}
            options={[
              { value: 'light', label: t('Light'), Icon: Sun },
              { value: 'dark', label: t('Dark'), Icon: Moon },
            ]}
          />
        </div>
      )}
    </div>
  );
}
