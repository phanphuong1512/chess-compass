import type { AuthUser } from './session';
import { isPasswordUser } from './password';

export const ADMIN_EMAILS: readonly string[] = ['phuongandphan@gmail.com'];

/**
 * Checks whether an email belongs to the owner/admin allowlist.
 */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/**
 * Checks whether a verified Google session user is allowed to view /admin. A password account never is: nobody checked its email.
 */
export function isAdminUser(user: Pick<AuthUser, 'id' | 'email'> | null | undefined): boolean {
  return !!user && !isPasswordUser(user.id) && isAdminEmail(user.email);
}
