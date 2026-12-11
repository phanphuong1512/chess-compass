/**
 * The last account signed in on this device, kept after sign-out so the sign-in button can offer
 * "Continue as …" like Google's own button. Name, email and picture only; the user can forget it.
 */
export interface LastAccount {
  name: string;
  email: string;
  picture: string;
}

export const LAST_ACCOUNT_KEY = 'cc_last_account';

export function parseLastAccount(raw: string | null): LastAccount | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<LastAccount>;
    if (typeof v.email !== 'string' || !/^[^@\s]+@[^@\s]+$/.test(v.email) || v.email.length > 254) return null;
    return {
      email: v.email,
      name: typeof v.name === 'string' ? v.name.slice(0, 80) : '',
      picture: typeof v.picture === 'string' && v.picture.startsWith('https://') ? v.picture : '',
    };
  } catch {
    return null;
  }
}

export function readLastAccount(): LastAccount | null {
  try {
    return parseLastAccount(localStorage.getItem(LAST_ACCOUNT_KEY));
  } catch {
    return null;
  }
}

export function rememberLastAccount(a: LastAccount): void {
  try {
    localStorage.setItem(LAST_ACCOUNT_KEY, JSON.stringify(a));
    document.documentElement.dataset.lastAccount = '1';
  } catch {
    // storage unavailable: the plain sign-in button is shown
  }
}

export function forgetLastAccount(): void {
  try {
    localStorage.removeItem(LAST_ACCOUNT_KEY);
    delete document.documentElement.dataset.lastAccount;
  } catch {}
}

/** A valid email to pass to Google as login_hint, or null. */
export function safeLoginHint(value: unknown): string | null {
  return typeof value === 'string' && value.length <= 254 && /^[^@\s<>"']+@[^@\s<>"']+$/.test(value) ? value : null;
}
