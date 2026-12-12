'use client';

import React from 'react';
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
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDetail(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detail]);

  if (!detail) return null;

  const message =
    detail.limit === 'lines'
      ? t('The free plan holds up to {n} repertoire lines. You can still review and edit them; Premium lifts the cap.', { n: detail.max })
      : detail.limit === 'scout'
        ? t('The free plan scouts {n} players a month. Premium scouts as many as you like.', { n: detail.max })
        : detail.limit === 'game_review'
          ? t('The free plan reviews {n} games a month with Stockfish. Premium reviews every game.', { n: detail.max })
          : t('The free plan links {n} game accounts. Premium links up to 10.', { n: detail.max });

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-scrim p-4 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && setDetail(null)}>
      <div role="dialog" aria-modal="true" aria-labelledby="premium-title" className="relative w-full max-w-sm rounded-2xl border border-line bg-surface p-6 text-center text-fg shadow-2xl">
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
          <Link href="/pricing" onClick={() => setDetail(null)} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong">
            {t('See plans')}
          </Link>
        </div>
      </div>
    </div>
  );
}
