'use client';

import { useEffect } from 'react';
import { HEARTBEAT_MS } from '@/lib/admin/presence';

/**
 * While the user is signed in and the tab is visible, tells the server once a minute that the
 * app is open. Feeds "online now" and visit days on the admin dashboard; sends no page or content.
 */
export function usePresenceHeartbeat(signedIn: boolean): void {
  useEffect(() => {
    if (!signedIn) return;
    let last = 0;
    const beat = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - last < HEARTBEAT_MS / 2) return;
      last = now;
      fetch('/api/presence', { method: 'POST', keepalive: true }).catch(() => {});
    };
    beat();
    const id = window.setInterval(beat, HEARTBEAT_MS);
    document.addEventListener('visibilitychange', beat);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', beat);
    };
  }, [signedIn]);
}
