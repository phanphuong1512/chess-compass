'use client';

import React, { useEffect, useState } from 'react';
import { Wrench, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';
import { DB_OUTAGE_HEADER } from '@/lib/db/outage';
import IntentLink from '@/components/ui/IntentLink';

/**
 * Shown whenever the database is down (daily limit, D1 unreachable). Checks /api/status once per
 * page load and again when any API answer is a 5xx, and points to the parts of the site that work
 * without the database.
 */

const WORKING = [
  { href: '/explorer', label: tk('Opening explorer') },
  { href: '/library', label: tk('Opening library') },
  { href: '/scout', label: tk('Scout a player') },
  { href: '/puzzles', label: tk('Puzzles') },
  { href: '/middlegame', label: tk('Middlegame') },
  { href: '/endgames', label: tk('Endgames') },
];

const DISMISS_KEY = 'cc:db-banner-dismissed-until';

let installed = false;
let checking: Promise<void> | null = null;
let lastCheck = 0;

function announce(until: number | null) {
  window.dispatchEvent(new CustomEvent('cc:db-status', { detail: until }));
}

function check(force = false) {
  if (checking || (!force && Date.now() - lastCheck < 60_000)) return;
  lastCheck = Date.now();
  checking = fetch('/api/status', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((s: { db?: string; until?: number | null } | null) => {
      if (s) announce(s.db === 'down' ? s.until ?? Date.now() + 5 * 60_000 : null);
    })
    .catch(() => {})
    .finally(() => {
      checking = null;
    });
}

/** Watches API answers: an outage header shows the notice at once, any other 5xx triggers a check. */
function installFetchWatch() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const original = window.fetch.bind(window);
  window.fetch = async (...args: Parameters<typeof fetch>) => {
    const res = await original(...args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : args[0] instanceof URL ? args[0].href : args[0].url;
      if (url.includes('/api/') && !url.includes('/api/status')) {
        const until = res.headers.get(DB_OUTAGE_HEADER);
        if (until) announce(Date.parse(until) || Date.now() + 5 * 60_000);
        else if (res.status >= 500) check();
      }
    } catch {}
    return res;
  };
}

export default function DbStatusBanner() {
  const { t, tag } = useI18n();
  const [until, setUntil] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(0);

  useEffect(() => {
    try {
      setDismissed(Number(sessionStorage.getItem(DISMISS_KEY)) || 0);
    } catch {}
    const on = (e: Event) => setUntil((e as CustomEvent<number | null>).detail);
    window.addEventListener('cc:db-status', on);
    installFetchWatch();
    check(true);
    return () => window.removeEventListener('cc:db-status', on);
  }, []);

  // Look again once the expected end has passed.
  useEffect(() => {
    if (!until) return;
    const id = window.setTimeout(() => check(true), Math.max(30_000, until - Date.now() + 15_000));
    return () => window.clearTimeout(id);
  }, [until]);

  if (!until || dismissed >= until) return null;
  const sameDay = new Date(until).toDateString() === new Date().toDateString();
  const time = new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit' }).format(until);
  const when = sameDay ? t('until {time} today', { time }) : t('until {time} tomorrow', { time });

  return (
    <div role="status" className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm text-fg">
      <div className="mx-auto flex max-w-6xl items-start gap-3">
        <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p>
            <span className="font-semibold">{t('Saving and syncing are under maintenance {when}.', { when })}</span>{' '}
            {t('Your repertoire, reviews and progress are safe but cannot load or save until then. These work as usual:')}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {WORKING.map((w) => (
              <IntentLink
                key={w.href}
                href={w.href}
                className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium text-fg transition-colors hover:bg-sunken"
              >
                {t(w.label)}
              </IntentLink>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setDismissed(until);
            try {
              sessionStorage.setItem(DISMISS_KEY, String(until));
            } catch {}
          }}
          aria-label={t('Hide')}
          className="rounded-md p-1 text-fg-2 hover:bg-sunken hover:text-fg"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
