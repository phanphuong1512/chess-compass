import { cookies } from 'next/headers';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, SESSION_MAX_AGE_SECONDS, verifySession, type AuthUser } from './session';

export {
  COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_MAX_AGE_SECONDS,
  createOAuthState,
  isValidOAuthState,
  signSession,
  verifySession,
} from './session';
export type { AuthUser } from './session';

/**
 * Google needs all three values, email and password only the last. They must come from the
 * environment (.dev.vars locally, Cloudflare secrets in production); there are
 * no built-in fallbacks. Empty strings mean "not configured".
 */
export async function getAuthConfig(): Promise<{
  clientId: string;
  clientSecret: string;
  authSecret: string;
}> {
  let clientId = process.env.GOOGLE_CLIENT_ID || '';
  let clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
  let authSecret = process.env.AUTH_SECRET || '';

  if (!clientId || !clientSecret || !authSecret) {
    try {
      const { env } = await getCloudflareContext({ async: true });
      const cfEnv = env as unknown as Record<string, string | undefined>;
      clientId = clientId || cfEnv.GOOGLE_CLIENT_ID || '';
      clientSecret = clientSecret || cfEnv.GOOGLE_CLIENT_SECRET || '';
      authSecret = authSecret || cfEnv.AUTH_SECRET || '';
    } catch {
      // Not running in a Cloudflare context
    }
  }

  return { clientId, clientSecret, authSecret };
}

export function isAuthConfigured(config: { clientId: string; clientSecret: string; authSecret: string }): boolean {
  return Boolean(config.clientId && config.clientSecret && config.authSecret);
}

export function setSessionCookie(response: NextResponse, token: string, request: NextRequest): void {
  const host = request.headers.get('host') || 'localhost:3000';
  const proto = request.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  response.cookies.set({ name: COOKIE_NAME, value: token, httpOnly: true, secure: proto === 'https', sameSite: 'lax', path: '/', maxAge: SESSION_MAX_AGE_SECONDS });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(COOKIE_NAME);
    if (!sessionCookie?.value) return null;

    const { authSecret } = await getAuthConfig();
    if (!authSecret) return null;
    return await verifySession(sessionCookie.value, authSecret);
  } catch {
    return null;
  }
}
