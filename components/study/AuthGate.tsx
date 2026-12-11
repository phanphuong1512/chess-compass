'use client';

import React from 'react';
import { Lock, LogIn } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';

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
  const { t } = useI18n();

  return (
    <div className="w-full min-h-[calc(100dvh-3.5rem)] bg-canvas p-4 sm:p-6 lg:p-8">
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
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-win" aria-hidden="true" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span>{t('Sign in with Google')}</span>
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
 * Shows a blurred, non-interactive preview of deeper Scout analytics with a centered
 * Google sign-in prompt when the viewer is not authenticated.
 */
export function BlurredAuthGate({
  locked,
  title,
  description,
  onSignIn,
  children,
  className,
}: BlurredAuthGateProps) {
  const { t } = useI18n();

  if (!locked) return <>{children}</>;

  return (
    <div className={`relative overflow-hidden ${className ?? ''}`}>
      <div className="pointer-events-none select-none blur-[6px] opacity-55" aria-hidden="true">
        {children}
      </div>
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-canvas/35 p-4">
        <div className="w-full max-w-sm rounded-xl border border-line-strong bg-raised/95 px-5 py-4 text-center backdrop-blur-sm">
          <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-fg-2">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          <h3 className="mt-2.5 font-narrow text-lg font-bold text-fg">{title}</h3>
          <p className="mt-1 text-xs text-fg-2">{description}</p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('Sign in with Google')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
