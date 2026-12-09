'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React from 'react';
import { Sun, Moon } from '@phosphor-icons/react';

type Theme = 'light' | 'dark';

function readTheme(): Theme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Paper / Carbon switch. The pre-paint script in app/layout.tsx applies the stored choice. */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { t } = useI18n();
  const [theme, setTheme] = React.useState<Theme>('light');

  React.useEffect(() => {
    setTheme(readTheme());
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('cc_theme', next);
    } catch {
      // storage unavailable: the choice lasts for this page only
    }
    setTheme(next);
  };

  const label = theme === 'dark' ? t('Switch to light theme') : t('Switch to dark theme');
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rail-fg-2 transition-colors duration-150 hover:bg-rail-hover hover:text-rail-fg ${className}`}
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
