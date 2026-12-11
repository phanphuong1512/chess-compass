/** Where to land after Google sign-in: a same-site path only, never another origin. */
export const RETURN_TO_COOKIE = 'cc_return_to';

export function safeReturnTo(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 200) return null;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  if (/[\u0000-\u001f]/.test(value) || value.startsWith('/api/')) return null;
  return value;
}
