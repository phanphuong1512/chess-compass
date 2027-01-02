import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { getAuthConfig, setSessionCookie, signSession } from '@/lib/auth';
import { isAdminEmail } from '@/lib/auth/admin';
import { parsePasswordRequest } from '@/lib/auth/password';
import { getD1Database } from '@/lib/db/d1';
import { loginPassword, registerPassword } from '@/lib/db/passwordRepository';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Limits each address to a few tries a minute (binding AUTH_LIMITER in wrangler.jsonc; absent in `next dev`). */
async function tooMany(request: NextRequest): Promise<boolean> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const limiter = (env as unknown as { AUTH_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> } }).AUTH_LIMITER;
    return limiter ? !(await limiter.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' })).success : false;
  } catch {
    return false;
  }
}

/** Body: { email, key } to sign in, plus { name } to register. key comes from stretchPassword(). Errors: invalid, wrong, taken, locked, busy, unavailable. */
export async function POST(request: NextRequest) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return fail('invalid', 403);
  const r = parsePasswordRequest(await request.json().catch(() => null));
  if (!r) return fail('invalid', 400);
  if (await tooMany(request)) return fail('busy', 429);
  try {
    const { authSecret } = await getAuthConfig();
    const db = await getD1Database();
    if (!db || !authSecret) return fail('unavailable', 503);
    const user = r.name === null ? await loginPassword(db, r) : isAdminEmail(r.email) ? null : await registerPassword(db, { ...r, name: r.name });
    if (!user) return fail('taken', 409);
    if (user === 'locked') return fail('locked', 429);
    if (user === 'wrong') return fail('wrong', 401);
    const response = NextResponse.json({ success: true, data: null });
    setSessionCookie(response, await signSession(user, authSecret), request);
    return response;
  } catch (err) {
    console.error('password sign-in:', err);
    return fail('unavailable', 503);
  }
}
