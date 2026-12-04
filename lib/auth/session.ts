import { SignJWT, jwtVerify } from 'jose';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

export const COOKIE_NAME = 'cc_session';
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const OAUTH_STATE_COOKIE = 'cc_oauth_state';
export const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;

/** 32 random bytes, hex-encoded, for the OAuth `state` parameter. */
export function createOAuthState(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time comparison of the returned `state` with the cookie value. */
export function isValidOAuthState(returned: string | null | undefined, expected: string | null | undefined): boolean {
  if (!returned || !expected || returned.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < returned.length; i++) diff |= returned.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function getSecretKey(secret: string): Uint8Array {
  if (!secret) throw new Error('AUTH_SECRET is not configured');
  return new TextEncoder().encode(secret);
}

export async function signSession(user: AuthUser, secret: string): Promise<string> {
  return new SignJWT({
    id: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey(secret));
}

export async function verifySession(token: string, secret: string): Promise<AuthUser | null> {
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(secret), { algorithms: ['HS256'] });
    if (!payload.id || !payload.email) return null;
    const email = String(payload.email);
    return {
      id: String(payload.id),
      email,
      name: String(payload.name || (email.includes('@') ? email.split('@')[0] : 'User')),
      picture: payload.picture ? String(payload.picture) : undefined,
    };
  } catch {
    return null;
  }
}
