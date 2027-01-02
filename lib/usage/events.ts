import { tk } from '@/lib/i18n';
import { STUDY_TAB_PATHS } from '@/lib/navigation/routes';

/** What the app counts about its own use. Every name is listed here; the server drops anything else. */

/** page: opened; quick: left within 10 s; seen / click: a call to action; limit: free limit reached; error: a script error on the page. */
export const USAGE_KINDS = ['page', 'quick', 'seen', 'click', 'limit', 'error'] as const;
export type UsageKind = (typeof USAGE_KINDS)[number];

/** Calls to action, marked in the page with data-cta. */
export const CTAS = {
  'signin-sidebar': tk('Sign in, sidebar'),
  'signin-welcome-top': tk('Sign in, top of the welcome page'),
  'signin-welcome-end': tk('Sign in, end of the welcome page'),
  'signin-dashboard': tk('Sign in, dashboard'),
  'signin-email': tk('Use email and password'),
  'signin-wall': tk('Sign in, locked page'),
  'signin-blur': tk('Sign in, blurred report'),
  'welcome-scan': tk('Scan an account, welcome page'),
  'connect-account': tk('Connect an account'),
  'scan-sheet': tk('Scan a scoresheet'),
  'premium-sidebar': tk('Go Premium, sidebar'),
  'premium-banner': tk('Go Premium, banner'),
  'premium-limit': tk('See plans, free limit reached'),
  'premium-offer': tk('See plans, offer'),
  'premium-twin': tk('Premium feature, opponent twin'),
  'pricing-buy': tk('Pay, pricing page'),
  'checkout-save-qr': tk('Save the QR code, payment on a phone'),
  'first-lesson': tk('Learn the first line, new repertoire'),
} as const;
export type CtaId = keyof typeof CTAS;

export const PAGES: readonly string[] = [...Object.keys(STUDY_TAB_PATHS), 'welcome'];
export const LIMITS: readonly string[] = ['lines', 'scout', 'game_review', 'linked_accounts', 'scoresheet'];

export const MAX_EVENTS = 60;

export interface UsageEvent {
  kind: UsageKind;
  subject: string;
}

const allowed = (kind: UsageKind, subject: string) => (kind === 'seen' || kind === 'click' ? Object.hasOwn(CTAS, subject) : kind === 'limit' ? LIMITS.includes(subject) : PAGES.includes(subject));

/** Reads a request body of "kind:subject" strings: known names only, each once, at most MAX_EVENTS. */
export function parseUsageEvents(body: unknown): UsageEvent[] {
  if (!Array.isArray(body)) return [];
  const out = new Map<string, UsageEvent>();
  for (const item of body.slice(0, MAX_EVENTS)) {
    if (typeof item !== 'string') continue;
    const [kind, subject, rest] = item.split(':');
    const known = USAGE_KINDS.find((k) => k === kind);
    if (known && subject && rest === undefined && allowed(known, subject)) out.set(item, { kind: known, subject });
  }
  return [...out.values()];
}
