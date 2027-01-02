'use client';

import { useEffect, useCallback, useSyncExternalStore } from 'react';
import type { AuthUser } from './index';
import type { UserNotice } from '@/lib/db/noticeRepository';
import { clearLocalStudyCache } from '@/lib/db/client';
import { PLAN_CHANGED_EVENT } from '@/lib/billing/premiumEvents';
import { isPasswordUser } from './password';
import { rememberLastAccount } from './lastAccount';
import { clearDeviceConnectedAccounts } from '@/lib/chess/connectedAccounts';

/** /api/auth/google with an optional page to come back to and an account to suggest. */
export function googleSignInUrl(opts: { returnTo?: string; loginHint?: string } = {}): string {
  const q = new URLSearchParams();
  if (opts.returnTo && opts.returnTo.startsWith('/')) q.set('returnTo', opts.returnTo);
  if (opts.loginHint) q.set('login_hint', opts.loginHint);
  const qs = q.toString();
  return `/api/auth/google${qs ? `?${qs}` : ''}`;
}

/** The sign-in page: Google, or email and password. */
export function signInUrl(returnTo = `${window.location.pathname}${window.location.search}`): string {
  return `/login?returnTo=${encodeURIComponent(returnTo)}`;
}

/** The signed-in user as /api/auth/me returns it, with their plan. */
export interface MeUser extends AuthUser {
  plan?: string;
  premiumExpiresAt?: string | null;
  isPremium?: boolean;
  isLifetime?: boolean;
  /** False while payments are not open (or for Premium): no free-plan limit applies. */
  limited?: boolean;
  /** A message from the owner this user has not closed yet. */
  notice?: UserNotice | null;
}

interface AuthState {
  user: MeUser | null;
  isLoading: boolean;
}

/**
 * One copy of the signed-in user for the whole page. Many components call useAuth(); they share
 * a single /api/auth/me request instead of each sending their own.
 */
let authState: AuthState = { user: null, isLoading: true };
let inFlight: Promise<void> | null = null;
let loadedOnce = false;
const listeners = new Set<() => void>();

function setAuthState(next: AuthState) {
  authState = next;
  listeners.forEach((l) => l());
}

function fetchUser(): Promise<void> {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    let user: MeUser | null = null;
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        user = data.user || null;
        // The remembered account is offered through Google, so a password account is not one.
        if (user?.email && !isPasswordUser(user.id)) {
          rememberLastAccount({ name: user.name || '', email: user.email, picture: user.picture || '' });
        }
      }
    } catch {
      user = null;
    } finally {
      loadedOnce = true;
      inFlight = null;
      setAuthState({ user, isLoading: false });
    }
  })();
  return inFlight;
}

if (typeof window !== 'undefined') {
  // A payment or a manual grant changed the plan: refresh without a reload.
  window.addEventListener(PLAN_CHANGED_EVENT, () => void fetchUser());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER_STATE: AuthState = { user: null, isLoading: true };

export function useAuth() {
  const { user, isLoading } = useSyncExternalStore(subscribe, () => authState, () => SERVER_STATE);

  useEffect(() => {
    if (!loadedOnce) void fetchUser();
  }, []);

  const checkUser = useCallback(() => fetchUser(), []);

  const loginWithGoogle = useCallback((returnTo?: string) => {
    window.location.href = googleSignInUrl({ returnTo: typeof returnTo === 'string' ? returnTo : undefined });
  }, []);

  const signIn = useCallback((returnTo?: string) => window.location.assign(signInUrl(returnTo)), []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      try {
        await clearLocalStudyCache();
        localStorage.removeItem('cc_study_cache_owner');
        // Linked chess accounts are on the server; the next person on this browser starts empty.
        clearDeviceConnectedAccounts();
      } catch {}
      setAuthState({ user: null, isLoading: false });
      window.location.reload();
    } catch (err) {
      console.error('Logout error:', err);
    }
  }, []);

  return {
    user,
    isLoading,
    loginWithGoogle,
    signIn,
    logout,
    refreshUser: checkUser,
  };
}
