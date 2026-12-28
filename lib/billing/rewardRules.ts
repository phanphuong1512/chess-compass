/** Invite and gift rules shared by the server and the browser (no database code here). */

/** Extra percent off a friend's first purchase, on top of the launch price. */
export const REFERRAL_PERCENT = 10;
/** Days of Premium for a referral that paid, and for the first feedback. */
export const GIFT_DAYS = 30;

export const REFERRAL_KEY = 'cc_ref';
export const RENEW_NOTICE_KEY = 'cc_renew_notice';
export const RENEW_NOTICE_DAYS = 7;

/** An invite code as it appears in a link: letters and digits, upper-cased; null for anything else. */
export function parseReferralCode(value: string | null | undefined): string | null {
  const code = (value ?? '').trim().toUpperCase();
  return /^MOI[A-Z0-9]{8}$/.test(code) ? code : null;
}

export function referralLink(origin: string, code: string): string {
  return `${origin}/?ref=${code}`;
}

/** Whole days until Premium ends, when that is soon enough to say so and this end date was not announced yet. */
export function renewNoticeDays(expiresAt: string | null | undefined, announced: string | null, now: number): number | null {
  const end = Date.parse(expiresAt ?? '');
  if (!Number.isFinite(end) || end <= now || announced === expiresAt) return null;
  const days = Math.ceil((end - now) / 86_400_000);
  return days <= RENEW_NOTICE_DAYS ? days : null;
}
