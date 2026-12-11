import { formatNumber, type Locale } from '@/lib/i18n';

/** "20.000đ" in Vietnamese, "20,000 VND" in English. */
export function formatVnd(locale: Locale, amount: number): string {
  const n = formatNumber(locale, amount);
  return locale === 'vi' ? `${n}đ` : `${n} VND`;
}
