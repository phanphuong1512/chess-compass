'use client';

import { useEffect } from 'react';
import { VISIT_PING_MS } from '@/lib/admin/presence';

const STORAGE_KEY = 'cc:last-visit-ping';

/**
 * Records a visit: once when the signed-in app opens, and again only when the tab comes back after
 * at least VISIT_PING_MS. Feeds "last seen" and visit days on the admin dashboard. No timer: a
 * per-minute heartbeat from every open tab cost one Worker request and three D1 operations a
 * minute per user. Sends no page or content.
 */
export function usePresenceHeartbeat(signedIn: boolean): void {
  useEffect(() => {
    if (!signedIn) return;
    const ping = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      let last = 0;
      try {
        last = Number(localStorage.getItem(STORAGE_KEY)) || 0;
      } catch {
        /* storage blocked: fall back to one ping per page load */
      }
      if (now - last < VISIT_PING_MS) return;
      try {
        localStorage.setItem(STORAGE_KEY, String(now));
      } catch {
        /* ignore */
      }
      fetch('/api/presence', { method: 'POST', keepalive: true }).catch(() => {});
    };
    ping();
    document.addEventListener('visibilitychange', ping);
    return () => document.removeEventListener('visibilitychange', ping);
  }, [signedIn]);
}
