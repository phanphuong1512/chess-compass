import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { LOCALE_COOKIE, parseLocale, translate, translator, type Translator } from './index';

/** Page title and description in the visitor's language (from the locale cookie). */
export async function pageMetadata(title: string, description: string): Promise<Metadata> {
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  return { title: translate(locale, title), description: translate(locale, description) };
}

/** Translator for server components, in the visitor's language. */
export async function serverT(): Promise<Translator> {
  return translator(parseLocale((await cookies()).get(LOCALE_COOKIE)?.value));
}
