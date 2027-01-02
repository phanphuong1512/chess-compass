'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import Link from '@/components/ui/IntentLink';
import { GoogleSignInButton } from '@/components/study/AuthGate';
import { useI18n } from '@/components/i18n/I18nProvider';
import { normalizeEmail, PASSWORD_MAX, PASSWORD_MIN, stretchPassword } from '@/lib/auth/password';
import { googleSignInUrl } from '@/lib/auth/useAuth';
import { tk } from '@/lib/i18n';

const ERRORS: Record<string, string> = {
  email: tk('Enter a valid email address.'),
  wrong: tk('Wrong email or password. If you signed up with Google, use the Google button.'),
  taken: tk('This email already has an account. Sign in, or use the Google button.'),
  locked: tk('Too many wrong passwords. Try again in 15 minutes.'),
  busy: tk('Too many tries. Wait a minute and try again.'),
  unavailable: tk('Could not sign in right now. Try again in a moment.'),
};

const LABEL = 'mb-1.5 block text-xs font-semibold text-fg';
const INPUT = 'h-11 w-full rounded-xl border border-line-strong bg-canvas px-3 text-base text-fg outline-none placeholder:text-fg-3 focus:border-ink sm:text-sm';

/** /login: Google first, then email and password, for signing in or for a new account. */
export default function LoginForm({ returnTo }: { returnTo: string }) {
  const { t } = useI18n();
  const [register, setRegister] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = normalizeEmail(form.get('email'));
    if (!email) return setError('email');
    setBusy(true);
    setError(null);
    try {
      const key = await stretchPassword(email, String(form.get('password')));
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, key, ...(register ? { name: String(form.get('name')) } : {}) }),
      });
      if (res.ok) {
        window.location.assign(returnTo); // stays busy until the next page opens
        return;
      }
      const code = (await res.json().catch(() => null))?.error;
      setError(typeof code === 'string' && code in ERRORS ? code : 'unavailable');
    } catch {
      setError('unavailable');
    }
    setBusy(false);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-8 text-fg">
      <div className="w-full max-w-sm">
        <Link href="/" className="mx-auto mb-5 flex w-fit items-center gap-2 font-narrow text-lg font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg?v=5" alt="" width={32} height={32} />
          Chess Compass
        </Link>
        <div className="rounded-xl border border-line bg-surface p-6">
          <h1 className="mb-4 text-center font-narrow text-2xl font-bold">{register ? t('Create an account') : t('Sign in')}</h1>
          <GoogleSignInButton hideOther fullWidth returnTo={returnTo} onClick={() => window.location.assign(googleSignInUrl({ returnTo }))} />
          <p className="my-4 flex items-center gap-3 text-xs text-fg-3 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{t('or with email')}</p>
          <form onSubmit={submit} className="space-y-3.5">
            {register && (
              <div>
                <label htmlFor="name" className={LABEL}>{t('Display name')}</label>
                <input id="name" name="name" autoComplete="name" required maxLength={40} pattern=".*\S.*" className={INPUT} />
              </div>
            )}
            <div>
              <label htmlFor="email" className={LABEL}>{t('Email')}</label>
              <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} className={INPUT} />
            </div>
            <div>
              <label htmlFor="password" className={LABEL}>{t('Password')}</label>
              <input
                key={register ? 'new' : 'current'}
                id="password"
                name="password"
                type="password"
                autoComplete={register ? 'new-password' : 'current-password'}
                required
                minLength={register ? PASSWORD_MIN : undefined}
                maxLength={PASSWORD_MAX}
                aria-describedby={register ? 'password-note' : undefined}
                className={INPUT}
              />
              {register && (
                <p id="password-note" className="mt-1.5 text-xs text-fg-2">
                  {t('At least {n} characters. Keep it safe: a forgotten password cannot be reset yet.', { n: PASSWORD_MIN })}
                </p>
              )}
            </div>
            {error && <p role="alert" className="text-sm text-loss">{t(ERRORS[error])}</p>}
            <button type="submit" disabled={busy} className="btn-primary flex h-11 w-full items-center justify-center gap-2 text-sm disabled:opacity-60">
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              {register ? t('Create account') : t('Sign in')}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-fg-2">
            {register ? t('Already have an account?') : t('New here?')}{' '}
            <button
              type="button"
              onClick={() => {
                setRegister(!register);
                setError(null);
              }}
              className="font-semibold text-ink underline-offset-2 hover:underline"
            >
              {register ? t('Sign in') : t('Create an account')}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
