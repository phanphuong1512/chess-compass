'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Crown, X } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';
import Link from '@/components/ui/IntentLink';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { formatVnd } from '@/lib/billing/format';
import { OFFER_PERCENT, PLAN_IDS, PLANS } from '@/lib/billing/plans';
import {
  OFFER_SEEN_KEY,
  VISITED_KEY,
  VISIT_SESSION_KEY,
  mayShowOffer,
  parseStoredTime,
  shouldShowOffer,
} from '@/lib/billing/offer';

interface PlansData {
  checkoutOpen: boolean;
  launch: { total: number; used: number; left: number };
}

/** Return visit: this browser opened the app before, in an earlier browser session. Decided once per session. */
function readReturning(): boolean {
  try {
    const known = sessionStorage.getItem(VISIT_SESSION_KEY);
    if (known !== null) return known === '1';
    const returning = localStorage.getItem(VISITED_KEY) !== null;
    localStorage.setItem(VISITED_KEY, String(Date.now()));
    sessionStorage.setItem(VISIT_SESSION_KEY, returning ? '1' : '0');
    return returning;
  } catch {
    return false;
  }
}

/**
 * The discount offer: on a return visit, a free account sees the 70% launch offer with every plan's
 * old and new price, then the dialog rests for a few days (lib/billing/offer.ts). Mounted once.
 */
export default function OfferDialog() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const pathname = usePathname();
  const [launch, setLaunch] = React.useState<PlansData['launch'] | null>(null);
  // The visit is classified once per mount; a re-run of the effect (auth refresh) reuses it.
  const visit = React.useRef<{ returning: boolean; lastShownAt: number | null; done: boolean } | null>(null);
  const ctaRef = React.useRef<HTMLAnchorElement>(null);

  const userId = user?.id ?? null;
  const limited = !!user?.limited;
  const onPricing = !!pathname?.startsWith('/pricing');
  React.useEffect(() => {
    // Not on the pricing page: the prices are already in front of the user.
    if (!userId || onPricing) return;
    if (!visit.current) {
      let lastShownAt: number | null = null;
      try {
        lastShownAt = parseStoredTime(localStorage.getItem(OFFER_SEEN_KEY));
      } catch {
        lastShownAt = Date.now();
      }
      visit.current = { returning: readReturning(), lastShownAt, done: false };
    }
    const v = visit.current;
    const now = Date.now();
    if (v.done || !mayShowOffer({ limited, returning: v.returning, lastShownAt: v.lastShownAt, now })) return;
    let cancelled = false;
    // Wait a moment so the page the user came for draws first.
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/payments/plans');
        const body = (await res.json().catch(() => null)) as { success?: boolean; data?: PlansData } | null;
        const data = body?.success ? body.data : null;
        if (cancelled || !data) return;
        v.done = true;
        if (!shouldShowOffer({ limited, returning: v.returning, lastShownAt: v.lastShownAt, now, launchLeft: data.launch.left, checkoutOpen: data.checkoutOpen })) return;
        localStorage.setItem(OFFER_SEEN_KEY, String(Date.now()));
        setLaunch(data.launch);
      } catch {
        // no offer when the price list cannot be read
      }
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [userId, limited, onPricing]);

  React.useEffect(() => {
    if (launch) ctaRef.current?.focus();
  }, [launch]);

  if (!launch) return null;
  const close = () => setLaunch(null);
  const monthly = PLANS.premium_1m;

  return (
    <Dialog onClose={close} labelledBy="offer-title" className="max-w-md p-6">
      <button
        type="button"
        onClick={close}
        className="absolute right-3 top-3 rounded-lg p-1.5 text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
        aria-label={t('Close')}
      >
        <X size={18} aria-hidden="true" />
      </button>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warn/15 text-warn" aria-hidden="true">
          <Crown className="h-5 w-5" />
        </span>
        <span className="rounded-md bg-warn/15 px-2 py-1 text-xs font-bold tabular-nums text-warn">−{OFFER_PERCENT}%</span>
      </div>
      <h2 id="offer-title" className="mt-4 text-xl font-bold text-fg">
        {t('Premium is now {n}% cheaper', { n: OFFER_PERCENT })}
      </h2>
      <p className="mt-1.5 text-sm text-fg-2">
        {t('One month now costs {price}, down from {was}. Every plan is cut by the same share.', {
          price: formatVnd(locale, monthly.amount),
          was: formatVnd(locale, monthly.listAmount),
        })}
      </p>
      <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
        {PLAN_IDS.map((id) => {
          const p = PLANS[id];
          return (
            <li key={id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
              <span className="text-fg-2">{t(p.name)}</span>
              <span className="flex items-baseline gap-2 tabular-nums">
                <span className="text-xs text-fg-3 line-through">{formatVnd(locale, p.listAmount)}</span>
                <span className="font-semibold text-fg">{formatVnd(locale, p.amount)}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs tabular-nums text-fg-3">
        {t('For the first {n} members', { n: launch.total })} · {t('{left}/{total} spots left', { left: launch.left, total: launch.total })}
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={close} className="rounded-lg border border-line-strong px-4 py-2 text-sm font-semibold text-fg transition-colors hover:bg-fg/5">
          {t('Not now')}
        </button>
        <Link data-cta="premium-offer" ref={ctaRef} href="/pricing" onClick={close} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong">
          {t('Get the offer')}
        </Link>
      </div>
    </Dialog>
  );
}
