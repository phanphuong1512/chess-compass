'use client';

import React from 'react';
import { GearSix, Sun, Moon, Globe, CaretRight, Check } from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { Moon3DIcon, Globe3DIcon } from '@/components/icons/Tactile3DIcons';
import { LOCALES, LOCALE_NAMES, type Locale } from '@/lib/i18n';
import { usePopover } from './usePopover';

type Theme = 'light' | 'dark';

// Language codes (ISO 639-1), not country codes.
const LOCALE_CODES: Record<Locale, string> = { vi: 'VI', en: 'EN' };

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

export function useTheme(): [Theme, (next: Theme) => void] {
  const [theme, setTheme] = React.useState<Theme>('dark');
  const pending = React.useRef<number | undefined>(undefined);
  React.useEffect(() => {
    setTheme(readTheme());
    return () => window.clearTimeout(pending.current);
  }, []);
  const choose = React.useCallback((next: Theme) => {
    // The switch knob moves first; the whole page repaints once it has landed, so the
    // repaint does not stall the knob halfway.
    setTheme(next);
    window.clearTimeout(pending.current);
    pending.current = window.setTimeout(() => applyTheme(next), KNOB_MS);
  }, []);
  return [theme, choose];
}

const KNOB_MS = 260;
const KNOB_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const ROW = 'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-fg transition-colors hover:bg-fg/5';

/** "Dark mode" with a switch whose knob shows a sun or a moon. */
export function ThemeSwitchRow() {
  const { t } = useI18n();
  const [theme, setTheme] = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" role="switch" aria-checked={dark} onClick={() => setTheme(dark ? 'light' : 'dark')} className={ROW}>
      <Moon3DIcon className="h-5 w-5 shrink-0" />
      <span className="flex-1">{t('Dark mode')}</span>
      <span
        aria-hidden="true"
        // Fixed pixel sizes (the page content scale must not shrink the track), and a 2px inset
        // on every side so the knob sits dead centre at both ends.
        style={{ transitionDuration: `${KNOB_MS}ms`, transitionTimingFunction: KNOB_EASE }}
        className={`relative inline-block h-[24px] w-[44px] shrink-0 rounded-full border transition-colors ${
          dark ? 'border-ink/60 bg-ink/30' : 'border-line-strong bg-sunken'
        }`}
      >
        <span
          style={{
            transitionDuration: `${KNOB_MS}ms`,
            transitionTimingFunction: KNOB_EASE,
            transitionProperty: 'transform, background-color, color',
          }}
          className={`absolute left-0 top-[2px] flex h-[18px] w-[18px] items-center justify-center rounded-full will-change-transform ${
            dark ? 'translate-x-[22px] bg-ink text-on-ink' : 'translate-x-[2px] bg-surface text-warn'
          }`}
        >
          {/* Both icons stay mounted and cross-fade with a quarter turn, so nothing pops. */}
          <Sun
            size={11}
            weight="fill"
            style={{ transitionDuration: `${KNOB_MS}ms`, transitionTimingFunction: KNOB_EASE }}
            className={`absolute transition-[opacity,transform] ${dark ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}
          />
          <Moon
            size={11}
            weight="fill"
            style={{ transitionDuration: `${KNOB_MS}ms`, transitionTimingFunction: KNOB_EASE }}
            className={`absolute transition-[opacity,transform] ${dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0'}`}
          />
        </span>
      </span>
    </button>
  );
}

/**
 * Language with a submenu: it opens to the right on wide screens and below the row on phones,
 * where there is no room beside the sidebar.
 */
export function LanguageRow() {
  const { t, locale, setLocale } = useI18n();
  const [open, setOpen] = React.useState(false);
  const list = (
    <ul role="menu" aria-label={t('Language')} className="space-y-0.5">
      {LOCALES.map((l) => (
        <li key={l}>
          <button
            type="button"
            role="menuitemradio"
            aria-checked={l === locale}
            lang={l}
            onClick={() => {
              setLocale(l);
              setOpen(false);
            }}
            className={ROW}
          >
            <span className="w-6 shrink-0 text-2xs font-semibold text-fg-3">{LOCALE_CODES[l]}</span>
            <span className="flex-1">{LOCALE_NAMES[l]}</span>
            {l === locale && <Check size={14} weight="bold" className="text-ink" aria-hidden="true" />}
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="relative" onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => window.matchMedia('(min-width: 768px)').matches && setOpen(true)}
        className={`${ROW} ${open ? 'bg-fg/5' : ''}`}
      >
        <Globe3DIcon className="h-5 w-5 shrink-0" />
        <span className="flex-1">
          <span className="mr-1.5 text-2xs font-semibold text-fg-3">{LOCALE_CODES[locale]}</span>
          {LOCALE_NAMES[locale]}
        </span>
        <CaretRight size={14} aria-hidden="true" className={`shrink-0 text-fg-2 transition-transform ${open ? 'max-md:rotate-90' : ''}`} />
      </button>
      {open && (
        <>
          <div className="hidden md:block md:absolute md:bottom-0 md:left-full md:z-50 md:pl-2">
            <div className="w-48 rounded-xl border border-line bg-raised p-1.5 shadow-xl">{list}</div>
          </div>
          <div className="ml-6 md:hidden">{list}</div>
        </>
      )}
    </div>
  );
}

/** Settings for signed-out visitors (signed-in users find these in the account menu). */
export default function SettingsMenu() {
  const { t } = useI18n();
  const { open, setOpen, rootRef } = usePopover();
  return (
    <div ref={rootRef} className="relative">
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
        <div role="dialog" aria-label={t('Settings')} className="absolute bottom-full left-0 right-0 z-50 mb-2 rounded-xl border border-line bg-raised p-1.5 text-fg shadow-xl">
          <ThemeSwitchRow />
          <LanguageRow />
        </div>
      )}
    </div>
  );
}
