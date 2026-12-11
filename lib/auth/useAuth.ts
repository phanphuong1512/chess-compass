'use client';

import { useState, useEffect, useCallback } from 'react';
import type { AuthUser } from './index';
import { clearLocalStudyCache } from '@/lib/db/client';
import { PLAN_CHANGED_EVENT } from '@/lib/billing/premiumEvents';

/** The signed-in user as /api/auth/me returns it, with their plan. */
export interface MeUser extends AuthUser {
  plan?: string;
  premiumExpiresAt?: string | null;
  isPremium?: boolean;
  isLifetime?: boolean;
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
    const q = typeof returnTo === 'string' && returnTo.startsWith('/') ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
    window.location.href = `/api/auth/google${q}`;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      try {
        await clearLocalStudyCache();
        localStorage.removeItem('cc_study_cache_owner');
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
