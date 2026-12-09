'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LOCALE_COOKIE,
  LOCALE_TAGS,
  formatNumber,
  plural,
  translator,
  type Locale,
  type Params,
  type Translator,
} from '@/lib/i18n';

interface I18nValue {
  locale: Locale;
  t: Translator;
  /** Count-dependent text: English singular/plural, one Vietnamese form. */
  tp: (n: number, one: string, other: string, params?: Params) => string;
  /** Number in the locale's format (1,234 / 1.234). */
  num: (n: number, opts?: Intl.NumberFormatOptions) => string;
  /** BCP 47 tag for `toLocaleDateString` and friends. */
  tag: string;
  setLocale: (l: Locale) => void;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const router = useRouter();

  const setLocale = useCallback(
    (l: Locale) => {
      setLocaleState(l);
      document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = l;
      // Server-rendered parts (page titles) read the cookie.
      router.refresh();
    },
    [router]
  );

  const value = useMemo<I18nValue>(() => {
    const t = translator(locale);
    return {
      locale,
      t,
      // {n} is shown with the locale's digit grouping (206.316 in Vietnamese).
      tp: (n, one, other, params) => plural(t, n, one, other, { n: formatNumber(locale, n), ...params }),
      num: (n, opts) => formatNumber(locale, n, opts),
      tag: LOCALE_TAGS[locale],
      setLocale,
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const v = useContext(I18nContext);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}
