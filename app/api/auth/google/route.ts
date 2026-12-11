import { NextRequest, NextResponse } from 'next/server';
import {
  getAuthConfig,
  isAuthConfigured,
  createOAuthState,
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_MAX_AGE_SECONDS,
} from '@/lib/auth';
import { RETURN_TO_COOKIE, safeReturnTo } from '@/lib/auth/returnTo';
import { safeLoginHint } from '@/lib/auth/lastAccount';

export async function GET(request: NextRequest) {
  const config = await getAuthConfig();
  const { clientId } = config;
  const host = request.headers.get('host') || 'localhost:3000';
  const proto = request.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');

  if (!isAuthConfigured(config)) {
    console.error('Google sign-in is not configured: set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and AUTH_SECRET');
    return NextResponse.redirect(`${proto}://${host}/?auth_error=auth_not_configured`);
  }
  const redirectUri = `${proto}://${host}/api/auth/callback/google`;

  const state = createOAuthState();

  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', clientId);
  googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('state', state);
  // "Continue as …" passes the remembered email: Google skips the account chooser when it can.
  const loginHint = safeLoginHint(request.nextUrl.searchParams.get('login_hint'));
  if (loginHint) googleAuthUrl.searchParams.set('login_hint', loginHint);
  else googleAuthUrl.searchParams.set('prompt', 'select_account');

  const response = NextResponse.redirect(googleAuthUrl.toString());
  response.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: state,
    httpOnly: true,
    secure: proto === 'https',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
  });
  // ?returnTo=/pricing brings the user back to where they pressed "sign in".
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get('returnTo'));
  if (returnTo) {
    response.cookies.set({
      name: RETURN_TO_COOKIE,
      value: returnTo,
      httpOnly: true,
      secure: proto === 'https',
      sameSite: 'lax',
      path: '/api/auth',
      maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
    });
  }
  return response;
}
