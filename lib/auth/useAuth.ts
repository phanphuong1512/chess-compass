'use client';

import { useState, useEffect, useCallback } from 'react';
import type { AuthUser } from './index';
import { clearLocalStudyCache } from '@/lib/db/client';
import { PLAN_CHANGED_EVENT } from '@/lib/billing/premiumEvents';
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

/** The signed-in user as /api/auth/me returns it, with their plan. */
export interface MeUser extends AuthUser {
  plan?: string;
  premiumExpiresAt?: string | null;
  isPremium?: boolean;
  isLifetime?: boolean;
  /** False while payments are not open (or for Premium): no free-plan limit applies. */
  limited?: boolean;
}

export function useAuth() {
  const [user, setUser] = useState<MeUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (data.user?.email) {
          rememberLastAccount({ name: data.user.name || '', email: data.user.email, picture: data.user.picture || '' });
        }
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkUser();
    // A payment or a manual grant changed the plan: refresh without a reload.
    window.addEventListener(PLAN_CHANGED_EVENT, checkUser);
    return () => window.removeEventListener(PLAN_CHANGED_EVENT, checkUser);
  }, [checkUser]);

  const loginWithGoogle = useCallback((returnTo?: string) => {
    window.location.href = googleSignInUrl({ returnTo: typeof returnTo === 'string' ? returnTo : undefined });
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      try {
        await clearLocalStudyCache();
        localStorage.removeItem('cc_study_cache_owner');
        // Linked chess accounts are on the server; the next person on this browser starts empty.
        clearDeviceConnectedAccounts();
      } catch {}
      setUser(null);
      window.location.reload();
    } catch (err) {
      console.error('Logout error:', err);
    }
  }, []);

  return {
    user,
    isLoading,
    loginWithGoogle,
    logout,
    refreshUser: checkUser,
  };
}
