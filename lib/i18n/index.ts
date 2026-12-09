/**
 * Two-language UI (Vietnamese default, English).
 *
 * Keys are the English source text, gettext style: English needs no dictionary and a
 * missing Vietnamese entry falls back to readable English. `{name}` placeholders are
 * filled from `params`. `lib/i18n/__tests__/coverage.test.ts` fails when a literal key
 * used in the code has no Vietnamese entry, so the dictionary stays complete.
 */
import { vi } from './vi';

export type Locale = 'vi' | 'en';
export const LOCALES: readonly Locale[] = ['vi', 'en'];
export const DEFAULT_LOCALE: Locale = 'vi';
export const LOCALE_COOKIE = 'cc_locale';
export const LOCALE_NAMES: Record<Locale, string> = { vi: 'Tiếng Việt', en: 'English' };
/** BCP 47 tags for Intl number and date formatting. */
export const LOCALE_TAGS: Record<Locale, string> = { vi: 'vi-VN', en: 'en-US' };

export type Params = Record<string, string | number>;
export type Translator = (key: string, params?: Params) => string;

export function isLocale(v: unknown): v is Locale {
  return v === 'vi' || v === 'en';
}

export function parseLocale(v: string | null | undefined): Locale {
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

export function interpolate(text: string, params?: Params): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

export function translate(locale: Locale, key: string, params?: Params): string {
  const text = locale === 'vi' ? (vi[key] ?? key) : key;
  return interpolate(text, params);
}

export function translator(locale: Locale): Translator {
  return (key, params) => translate(locale, key, params);
}

/** English-only translator, the default for pure `lib/` code called without a locale. */
export const englishT: Translator = (key, params) => interpolate(key, params);

/**
 * Count-dependent text. English picks `one` or `other`; Vietnamese has no plural forms
 * and always uses the translation of `other`. `{n}` is filled with the count.
 */
export function plural(t: Translator, n: number, one: string, other: string, params?: Params): string {
  return t(n === 1 ? one : other, { n, ...params });
}

export function formatNumber(locale: Locale, n: number, opts?: Intl.NumberFormatOptions): string {
  return n.toLocaleString(LOCALE_TAGS[locale], opts);
}

/** Marks a static string as an i18n key (for the coverage test); returns it unchanged. Translate with `t()` where it is shown. */
export function tk(key: string): string {
  return key;
}

/**
 * An error whose message is an i18n key, thrown by `lib/` code that has no translator.
 * `message` holds the English text; UI shows it with `errorText`.
 */
export class LocalizedError extends Error {
  readonly key: string;
  readonly params?: Params;
  constructor(key: string, params?: Params) {
    super(interpolate(key, params));
    this.name = 'LocalizedError';
    this.key = key;
    this.params = params;
  }
}

/** The translated message of a `LocalizedError`, or the translated `fallback` for any other error. */
export function errorText(err: unknown, t: Translator, fallback: string): string {
  return err instanceof LocalizedError ? t(err.key, err.params) : t(fallback);
}
