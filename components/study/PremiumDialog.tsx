'use client';

import React from 'react';
import Dialog from '@/components/ui/Dialog';
import Link from '@/components/ui/IntentLink';
import { Crown, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { PREMIUM_REQUIRED_EVENT, type PremiumRequiredDetail } from '@/lib/billing/premiumEvents';

/**
 * The upgrade dialog. Opens whenever an API answers PREMIUM_REQUIRED (a free-plan limit),
 * says which limit was reached, and links to /pricing. Mounted once in the workspace.
 */
export default function PremiumDialog() {
  const { t } = useI18n();
  const [detail, setDetail] = React.useState<PremiumRequiredDetail | null>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    const onRequired = (e: Event) => setDetail((e as CustomEvent<PremiumRequiredDetail>).detail);
    window.addEventListener(PREMIUM_REQUIRED_EVENT, onRequired);
    return () => window.removeEventListener(PREMIUM_REQUIRED_EVENT, onRequired);
  }, []);

  React.useEffect(() => {
    if (!detail) return;
    closeRef.current?.focus();
  }, [detail]);

  if (!detail) return null;

  const message =
    detail.limit === 'lines'
      ? t('The free plan learns up to {n} lines. Every line stays in your repertoire, and the ones you learned can always be reviewed; Premium lifts the cap.', { n: detail.max })
      : detail.limit === 'scout'
        ? t('The free plan scouts {n} players a month. Premium scouts as many as you like.', { n: detail.max })
        : detail.limit === 'game_review'
          ? t('The free plan reviews {n} games a month with Stockfish. Premium reviews every game.', { n: detail.max })
          : detail.limit === 'scoresheet'
            ? t('The free plan reads {n} scoresheet photos a month. Premium has no monthly limit, and typing the moves is always free.', { n: detail.max })
          : t('The free plan links {n} game accounts. Premium links up to 10.', { n: detail.max });

  return (
    <Dialog onClose={() => setDetail(null)} labelledBy="premium-title" className="max-w-sm p-6 text-center">
        <button
          ref={closeRef}
          type="button"
          onClick={() => setDetail(null)}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
          aria-label={t('Close')}
        >
          <X size={18} aria-hidden="true" />
        </button>
        <Crown size={32} className="mx-auto text-ink" aria-hidden="true" />
        <h2 id="premium-title" className="mt-3 text-lg font-bold">{t('You reached a free-plan limit')}</h2>
        <p className="mt-2 text-sm text-fg-2">{message}</p>
        <div className="mt-5 flex justify-center gap-2">
          <button type="button" onClick={() => setDetail(null)} className="rounded-lg border border-line-strong px-4 py-2 text-sm font-semibold text-fg transition-colors hover:bg-fg/5">
            {t('Not now')}
          </button>
          <Link data-cta="premium-limit" href="/pricing" onClick={() => setDetail(null)} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong">
            {t('See plans')}
          </Link>
        </div>
    </Dialog>
  );
}
