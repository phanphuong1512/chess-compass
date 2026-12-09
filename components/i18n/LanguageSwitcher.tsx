'use client';

import { LOCALES, LOCALE_NAMES } from '@/lib/i18n';
import { useI18n } from './I18nProvider';

/** Two-option segmented control: Tiếng Việt / English. */
export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div role="group" aria-label={t('Language')} className={`grid grid-cols-2 rounded-lg bg-rail-hover p-0.5 ${className}`}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
            locale === l ? 'bg-rail-active text-rail-fg' : 'text-rail-fg-2 hover:text-rail-fg'
          }`}
        >
          {LOCALE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}
