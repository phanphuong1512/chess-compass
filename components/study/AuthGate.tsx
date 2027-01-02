'use client';

import type { CtaId } from '@/lib/usage/events';
import React from 'react';
import { Lock, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import GoogleIcon from '@/components/icons/GoogleIcon';
import { forgetLastAccount, readLastAccount, type LastAccount } from '@/lib/auth/lastAccount';
import { googleSignInUrl, signInUrl } from '@/lib/auth/useAuth';

/**
 * The one sign-in button, everywhere: Google's own "Sign in with Google" material button
 * (light theme, pill), styled by `.gsi-material-button` in app/globals.css.
 *
 * When an account signed in on this device before, it becomes "Continue as {name}" with that
 * account's picture and email (Google passes it as login_hint, so the chooser is skipped), plus
 * "Use another account" and "Forget". `.cc-signin-slot` reserves the taller card's height before
 * hydration (the head script sets `html[data-last-account]`), so nothing jumps on load.
 */
export function GoogleSignInButton({
  onClick,
  className = '',
  autoFocus,
  fullWidth,
  disabled,
  text = 'signin_with',
  compact,
  returnTo,
  cta,
  hideOther,
}: {
  onClick: () => void;
  /** Name under which this button is counted. */
  cta?: CtaId;
  /** On /login, which already offers the other ways. */
  hideOther?: boolean;
  /** Page to open after "Continue as"; the current page when left out. */
  returnTo?: string;
  /** 36px tall, for a toolbar: "Continue as" for a remembered account, otherwise a plain button to /login. */
  compact?: boolean;
  /** Google's two label options: "Sign in with Google" or the short "Sign in" for tight spots. */
  text?: 'signin_with' | 'signin';
  className?: string;
  autoFocus?: boolean;
  fullWidth?: boolean;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const [last, setLast] = React.useState<LastAccount | null>(null);
  React.useEffect(() => {
    setLast(readLastAccount());
  }, []);

  if (last) {
    const display = last.name || last.email;
    const continueAs = () => {
      window.location.href = googleSignInUrl({
        returnTo: returnTo ?? `${window.location.pathname}${window.location.search}`,
        loginHint: last.email,
      });
    };
    if (compact) {
      return (
        <button
          type="button"
          data-cta={cta}
          onClick={continueAs}
          disabled={disabled}
          title={last.email}
          className={`h-9 max-w-[15rem] items-center gap-2 rounded-full border border-[#747775] bg-white pl-1.5 pr-3 text-[13px] font-medium text-[#1f1f1f] transition-colors hover:bg-[#f3f4f6] disabled:opacity-60 ${className || 'inline-flex'}`}
          style={{ fontFamily: "'Roboto', arial, sans-serif" }}
        >
          {last.picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={last.picture} alt="" width={24} height={24} referrerPolicy="no-referrer" className="h-6 w-6 shrink-0 rounded-full object-cover" />
          ) : (
            <GoogleIcon className="block h-[18px] w-[18px] shrink-0" />
          )}
          <span className="truncate">{t('Continue as {name}', { name: display })}</span>
        </button>
      );
    }
    return (
      <div className={`cc-signin-slot ${fullWidth ? 'w-full' : 'inline-block w-full max-w-[19rem] align-top'} ${className}`}>
        <button
          type="button"
          data-cta={cta}
          onClick={continueAs}
          autoFocus={autoFocus}
          disabled={disabled}
          className="flex h-12 w-full items-center gap-2.5 rounded-xl border border-[#747775] bg-white px-2.5 text-left text-[#1f1f1f] transition-colors hover:bg-[#f3f4f6] disabled:cursor-default disabled:opacity-60"
          style={{ fontFamily: "'Roboto', arial, sans-serif" }}
        >
          {last.picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={last.picture} alt="" width={28} height={28} referrerPolicy="no-referrer" className="h-7 w-7 shrink-0 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1a73e8] text-xs font-bold text-white">
              {display[0].toUpperCase()}
            </span>
          )}
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[13px] font-medium">{t('Continue as {name}', { name: display })}</span>
            <span className="block truncate text-[11px] text-[#5f6368]">{last.email}</span>
          </span>
          <GoogleIcon className="block h-[18px] w-[18px] shrink-0" />
        </button>
        <span className="mt-1 flex h-5 items-center justify-center gap-3 text-2xs">
          <button
            type="button"
            onClick={hideOther ? onClick : () => window.location.assign(signInUrl(returnTo))}
            disabled={disabled}
            className="font-medium text-fg-2 underline-offset-2 transition-colors hover:text-fg hover:underline"
          >
            {t('Use another account')}
          </button>
          <span aria-hidden="true" className="text-fg-3">·</span>
          <button
            type="button"
            onClick={() => {
              forgetLastAccount();
              setLast(null);
            }}
            className="font-medium text-fg-3 underline-offset-2 transition-colors hover:text-fg hover:underline"
          >
            {t('Forget')}
          </button>
        </span>
      </div>
    );
  }

  if (compact) {
    return (
      <button type="button" data-cta={cta} onClick={() => window.location.assign(signInUrl(returnTo))} disabled={disabled} className={`btn-tactile h-9 items-center px-4 text-sm font-semibold ${className || 'inline-flex'}`}>
        {t('Sign in')}
      </button>
    );
  }

  return (
    <span className={`cc-signin-slot ${fullWidth ? 'block w-full' : 'inline-block align-top'} ${className}`}>
      <button
        data-cta={cta}
        type="button"
        onClick={onClick}
        autoFocus={autoFocus}
        disabled={disabled}
        className={`gsi-material-button ${fullWidth ? 'w-full max-w-none' : ''}`}
      >
        <span className="gsi-material-button-state" />
        <span className={`gsi-material-button-content-wrapper ${fullWidth ? 'justify-center' : ''}`}>
          <span className="gsi-material-button-icon">
            <GoogleIcon className="block h-5 w-5" />
          </span>
          <span className={`gsi-material-button-contents ${fullWidth ? 'grow-0' : ''}`}>{text === 'signin' ? t('Sign in') : t('Sign in with Google')}</span>
        </span>
      </button>
      {!hideOther && (
        <button
          type="button"
          data-cta="signin-email"
          onClick={() => window.location.assign(signInUrl(returnTo))}
          className="mt-1.5 block w-full text-center text-xs font-medium underline-offset-2 opacity-80 transition-opacity hover:underline hover:opacity-100"
        >
          {t('Use email and password')}
        </button>
      )}
    </span>
  );
}

interface AuthRequiredCardProps {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  title: string;
  description: string;
  benefits?: string[];
  onSignIn: () => void;
}

/**
 * Full-panel sign-in wall for server-backed study workspaces (Repertoire, Statistics, Achievements).
 * Ensures user data is stored safely on the server and never silently trapped in local-only cache.
 */
export function AuthRequiredCard({
  icon: Icon,
  title,
  description,
  benefits,
  onSignIn,
}: AuthRequiredCardProps) {
  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto mt-4 max-w-xl rounded-xl border border-line bg-surface p-6 text-center sm:p-8">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-raised text-fg-2">
          <Icon className="h-5 w-5" aria-hidden={true} />
        </div>
        <h1 className="mt-4 font-narrow text-2xl font-bold text-fg">{title}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-2">{description}</p>

        {benefits && benefits.length > 0 && (
          <ul className="mx-auto mt-5 max-w-md space-y-1.5 rounded-lg border border-line bg-canvas/60 px-4 py-3 text-left text-xs text-fg-2">
            {benefits.map((b) => (
              <li key={b} className="flex items-start gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-fg-3" aria-hidden="true" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}

        <GoogleSignInButton cta="signin-wall" onClick={onSignIn} className="mt-6" />
      </div>
    </div>
  );
}

/**
 * Small modal asking a signed-out visitor to sign in before an action that saves to their
 * account (save a course, create a repertoire, add a line). Closes on Escape or a scrim click.
 */
export function SignInDialog({
  open,
  title,
  description,
  onSignIn,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  onSignIn: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-scrim p-4"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-dialog-title"
        aria-describedby="signin-dialog-desc"
        className="relative w-full max-w-sm rounded-xl border border-line bg-raised p-6 text-center shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close')}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-fg-3 transition-colors hover:bg-fg/5 hover:text-fg"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <h2 id="signin-dialog-title" className="font-narrow text-xl font-bold text-fg">
          {title}
        </h2>
        <p id="signin-dialog-desc" className="mx-auto mt-2 max-w-xs text-sm text-fg-2">
          {description}
        </p>
        <GoogleSignInButton cta="signin-blur" onClick={onSignIn} className="mt-5" autoFocus />
        <button
          type="button"
          onClick={onClose}
          className="mx-auto mt-2 block rounded-lg px-3 py-1.5 text-xs font-semibold text-fg-2 transition-colors hover:text-fg"
        >
          {t('Not now')}
        </button>
      </div>
    </div>
  );
}

interface BlurredAuthGateProps {
  locked: boolean;
  title: string;
  description: string;
  onSignIn: () => void;
  children: React.ReactNode;
  className?: string;
}

/**
 * Shows a blurred, non-interactive preview of deeper Scout analytics with a sign-in prompt
 * when the viewer is not authenticated. `isolate` keeps the prompt under the sticky section
 * nav, and the minimum height keeps a short section from clipping the prompt.
 */
export function BlurredAuthGate({
  locked,
  title,
  description,
  onSignIn,
  children,
  className,
}: BlurredAuthGateProps) {
  if (!locked) return <>{children}</>;

  return (
    <div className={`relative isolate min-h-[17rem] overflow-hidden ${className ?? ''}`}>
      <div className="pointer-events-none select-none blur-[6px] opacity-55" aria-hidden="true" inert>
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-canvas/35 p-4">
        <div className="w-full max-w-sm rounded-xl border border-line-strong bg-raised px-5 py-5 text-center shadow-2xl">
          <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-fg-2">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          <h3 className="mt-2.5 font-narrow text-lg font-bold text-fg">{title}</h3>
          <p className="mt-1 text-xs text-fg-2">{description}</p>
          <GoogleSignInButton onClick={onSignIn} className="mt-4" />
        </div>
      </div>
    </div>
  );
}
