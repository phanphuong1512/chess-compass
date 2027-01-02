/** Email and password accounts: rules shared by the form and the server. No React, no database. */

/** Ids of password accounts start with this. Their email is not verified: never trust it for rights or send mail to it. */
export const PASSWORD_ID_PREFIX = 'pw_';
export const isPasswordUser = (id: string) => id.startsWith(PASSWORD_ID_PREFIX);

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;
const NAME_MAX = 40;
const STRETCH_ROUNDS = 600_000;

const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(email) ? email : null;
}

/**
 * Stretches the password in the browser. A Worker has too little CPU time for a slow hash, so the slow part runs here
 * and the server keeps only a salted hash of the result: a stolen table still costs 600,000 rounds per guess.
 * Changing anything here locks every password account out.
 */
export async function stretchPassword(email: string, password: string): Promise<string> {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`chess-compass:${email}`), iterations: STRETCH_ROUNDS }, base, 256));
}

export async function hashKey(salt: string, key: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + key)));
}

export interface PasswordRequest {
  email: string;
  key: string;
  /** Set when registering. */
  name: string | null;
}

/** Reads the body of a sign-in, or of a registration when it carries a name; null when anything is off. */
export function parsePasswordRequest(body: unknown): PasswordRequest | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const email = normalizeEmail(b.email);
  if (!email || typeof b.key !== 'string' || !/^[0-9a-f]{64}$/.test(b.key)) return null;
  if (b.name === undefined) return { email, key: b.key, name: null };
  if (typeof b.name !== 'string') return null;
  const name = b.name.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return name && name.length <= NAME_MAX ? { email, key: b.key, name } : null;
}
