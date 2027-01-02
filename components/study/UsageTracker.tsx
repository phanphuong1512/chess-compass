'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth/useAuth';
import { PREMIUM_REQUIRED_EVENT, type PremiumRequiredDetail } from '@/lib/billing/premiumEvents';
import { isOnboardingPath, pathnameToStudyTab } from '@/lib/navigation/routes';
import { MAX_EVENTS, type UsageKind } from '@/lib/usage/events';

/** Signed-in and signed-out use are counted apart: the first visit after signing in must not be skipped. */
let sentKey = 'cc:usage-sent:out';
const QUICK_MS = 10_000;
const LOOK_MS = 2_000;

const counted = new Set<string>();
const waiting = new Set<string>();

/** Counts an event once per tab session; it leaves with the next flush. */
function count(kind: UsageKind, subject: string) {
  const key = `${kind}:${subject}`;
  if (counted.has(key)) return;
  counted.add(key);
  waiting.add(key);
}

function flush() {
  if (!waiting.size) return;
  const batch = [...waiting].slice(0, MAX_EVENTS);
  for (const key of batch) waiting.delete(key);
  navigator.sendBeacon?.('/api/events', JSON.stringify(batch));
  try {
    sessionStorage.setItem(sentKey, JSON.stringify([...counted]));
  } catch {
    /* storage blocked */
  }
}

const pageOf = (pathname: string) => (isOnboardingPath(pathname) ? 'welcome' : pathnameToStudyTab(pathname));

/** Counts pages, calls to action, limits and errors by fixed names; see lib/usage/events.ts. Sent when the tab is hidden. */
export default function UsageTracker() {
  const { user, isLoading } = useAuth();
  return isLoading ? null : <Tracker signedIn={!!user} />;
}

function Tracker({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const page = pageOf(pathname);

  useEffect(() => {
    counted.clear();
    sentKey = `cc:usage-sent:${signedIn ? 'in' : 'out'}`;
    try {
      const sent = JSON.parse(sessionStorage.getItem(sentKey) ?? '[]') as unknown;
      if (Array.isArray(sent)) for (const key of sent) counted.add(String(key));
    } catch {
      /* storage blocked */
    }
    const look = () => {
      if (document.visibilityState !== 'visible') return;
      for (const el of document.querySelectorAll<HTMLElement>('[data-cta]')) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight && el.checkVisibility()) count('seen', el.dataset.cta!);
      }
    };
    const onClick = (e: MouseEvent) => {
      const id = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-cta]')?.dataset.cta : undefined;
      if (!id) return;
      count('seen', id);
      count('click', id);
    };
    const onLimit = (e: Event) => count('limit', (e as CustomEvent<PremiumRequiredDetail>).detail.limit);
    const onHide = () => document.visibilityState === 'hidden' && flush();
    const timer = window.setInterval(look, LOOK_MS);
    document.addEventListener('click', onClick, true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    window.addEventListener(PREMIUM_REQUIRED_EVENT, onLimit);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener(PREMIUM_REQUIRED_EVENT, onLimit);
    };
  }, [signedIn]);

  useEffect(() => {
    const opened = Date.now();
    const onError = () => count('error', page);
    const onLeave = () => Date.now() - opened < QUICK_MS && count('quick', page);
    // React's development double mount must not count as leaving.
    const timer = window.setTimeout(() => count('page', page), 300);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onError);
    window.addEventListener('pagehide', onLeave, true);
    return () => {
      window.clearTimeout(timer);
      if (Date.now() - opened >= 300) onLeave();
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onError);
      window.removeEventListener('pagehide', onLeave, true);
    };
  }, [page]);

  return null;
}
