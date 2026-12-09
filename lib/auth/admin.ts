import type { AuthUser } from './session';

export const ADMIN_EMAILS: readonly string[] = ['phuongandphan@gmail.com'];

/**
 * Checks whether an email belongs to the owner/admin allowlist.
 */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/**
 * Checks whether a verified Google session user is allowed to view /admin.
 */
export function isAdminUser(user: Pick<AuthUser, 'email'> | null | undefined): boolean {
  return isAdminEmail(user?.email);
}
