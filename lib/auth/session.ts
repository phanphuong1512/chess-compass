import { SignJWT, jwtVerify } from 'jose';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

export const COOKIE_NAME = 'cc_session';
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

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
