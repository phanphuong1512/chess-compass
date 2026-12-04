import { cookies } from 'next/headers';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { COOKIE_NAME, verifySession, type AuthUser } from './session';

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
 * Google OAuth is the only sign-in method. All three values must come from the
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
