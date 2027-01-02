'use client';

import React from 'react';
import Link from '@/components/ui/IntentLink';
import { Crown, Infinity as InfinityIcon, LineChart, Search } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';

/** Shown to free accounts under their repertoires: what Premium adds, and the way to it. */
export default function PremiumBanner() {
  const { t } = useI18n();
  const perks = [
    { Icon: InfinityIcon, label: t('Unlimited lines') },
    { Icon: Search, label: t('Unlimited scouting') },
    { Icon: LineChart, label: t('Game analysis') },
  ];
  return (
    <section
      aria-labelledby="premium-banner"
      className="flex flex-col gap-4 rounded-2xl border border-warn/35 bg-warn/[0.07] p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warn/15 text-warn" aria-hidden="true">
          <Crown className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 id="premium-banner" className="text-base font-semibold text-fg">
            {t('Unlock unlimited training')}
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {perks.map(({ Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-1.5 rounded-md bg-surface px-2 py-1 text-xs text-fg-2">
                <Icon className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Link
        data-cta="premium-banner"
        href="/pricing"
        className="inline-flex shrink-0 items-center justify-center rounded-lg border border-warn/40 bg-surface px-5 py-2 text-sm font-semibold text-warn transition-colors hover:border-warn hover:bg-warn/10"
      >
        {t('Go Premium')}
      </Link>
    </section>
  );
}
