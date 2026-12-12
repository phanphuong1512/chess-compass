'use client';

import { useEffect } from 'react';
import { ACTIVE_IDLE_MS, VISIT_PING_MS } from '@/lib/admin/presence';

const LAST_PING_KEY = 'cc:last-visit-ping';
const UNSENT_KEY = 'cc:unsent-active-seconds';
const TICK_MS = 15_000;

function readNumber(key: string): number {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

function writeNumber(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* storage blocked */
  }
}

/**
 * Visits and total time of use, without a per-minute heartbeat.
 *
 * Time is counted in the browser: every 15 s, if the tab is visible and the user did something in
 * the last 5 minutes, 15 s are added to a local total (no network). The total is sent with a visit
 * ping, which goes out when the app opens and again only when the tab comes back after at least
 * 30 minutes, so a user costs about two requests an hour at most. Unsent time stays in
 * localStorage and goes with the next ping. Sends no page or content.
 */
export function usePresenceHeartbeat(signedIn: boolean): void {
  useEffect(() => {
    if (!signedIn) return;
    let lastInput = Date.now();
    const onInput = () => {
      lastInput = Date.now();
    };

    const ping = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - readNumber(LAST_PING_KEY) < VISIT_PING_MS) return;
      const seconds = readNumber(UNSENT_KEY);
      writeNumber(LAST_PING_KEY, now);
      writeNumber(UNSENT_KEY, 0);
      fetch('/api/presence', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seconds }),
      }).then(
        (res) => {
          if (!res.ok) writeNumber(UNSENT_KEY, readNumber(UNSENT_KEY) + seconds);
        },
        () => writeNumber(UNSENT_KEY, readNumber(UNSENT_KEY) + seconds)
      );
    };

    const tick = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastInput > ACTIVE_IDLE_MS) return;
      writeNumber(UNSENT_KEY, readNumber(UNSENT_KEY) + TICK_MS / 1000);
      ping();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') lastInput = Date.now();
      ping();
    };

    ping();
    const id = window.setInterval(tick, TICK_MS);
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    for (const e of events) window.addEventListener(e, onInput, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      for (const e of events) window.removeEventListener(e, onInput);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [signedIn]);
}
