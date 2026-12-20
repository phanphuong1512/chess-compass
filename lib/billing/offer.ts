/**
 * When the discount offer pops up for a free account (components/study/OfferDialog.tsx).
 * Pure: the caller reads the stored state and the clock. Owner (2026-12-20): free users see the extra
 * 70% off on their next visit; it must not nag, so it waits OFFER_COOLDOWN_MS after it was last shown.
 */

export const OFFER_COOLDOWN_MS = 3 * 86_400_000;
export const OFFER_SEEN_KEY = 'cc_offer_seen_at';
/** Set once a browser has opened the app; a later browser session is a return visit. */
export const VISITED_KEY = 'cc_visited';
/** Set per browser session (sessionStorage), so a return visit is decided once per session. */
export const VISIT_SESSION_KEY = 'cc_visit_session';

export interface OfferInput {
  /** Free plan and payments open (the /api/auth/me `limited` flag). */
  limited: boolean;
  /** This browser opened the app in an earlier browser session. */
  returning: boolean;
  /** When the offer was last shown here, or null. */
  lastShownAt: number | null;
  /** Launch-price slots left; at 0 the list price applies and there is no offer to make. */
  launchLeft: number;
  checkoutOpen: boolean;
  now: number;
}

export function shouldShowOffer(i: OfferInput): boolean {
  if (!i.limited || !i.returning || !i.checkoutOpen || i.launchLeft <= 0) return false;
  return i.lastShownAt === null || i.now - i.lastShownAt >= OFFER_COOLDOWN_MS;
}

/** Can the offer apply at all, before any network call (no fetch for paying users or first visits)? */
export function mayShowOffer(i: Pick<OfferInput, 'limited' | 'returning' | 'lastShownAt' | 'now'>): boolean {
  return shouldShowOffer({ ...i, launchLeft: 1, checkoutOpen: true });
}

/** Reads a stored timestamp; anything else is null. */
export function parseStoredTime(value: string | null): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}
