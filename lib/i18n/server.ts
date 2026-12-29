import type { Metadata } from 'next';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { DEFAULT_LOCALE, LOCALE_COOKIE, parseLocale, translate, translator, type Locale, type Translator } from './index';

/**
 * The visitor's language: their saved choice, else what the browser asks for. A request that names no
 * language (search engine crawlers) gets the default, Vietnamese.
 */
export const requestLocale = cache(async (): Promise<Locale> => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (saved) return parseLocale(saved);
  const accept = (await headers()).get('accept-language');
  if (!accept) return DEFAULT_LOCALE;
  return /(?:^|,)\s*vi\b/i.test(accept) ? 'vi' : 'en';
});

/** Page title and description in the visitor's language. */
export async function pageMetadata(title: string, description: string): Promise<Metadata> {
  const locale = await requestLocale();
  return { title: translate(locale, title), description: translate(locale, description) };
}

/** Translator for server components, in the visitor's language. */
export async function serverT(): Promise<Translator> {
  return translator(await requestLocale());
}
