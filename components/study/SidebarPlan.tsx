'use client';

import React from 'react';
import Link from '@/components/ui/IntentLink';
import { Crown, TreeStructure } from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { Premium3DIcon } from '@/components/icons/Tactile3DIcons';
import { FREE_LIMITS } from '@/lib/billing/plans';
import { useLearnedLines } from './useLearnedLines';
import type { MeUser } from '@/lib/auth/useAuth';

/**
 * Sidebar footer block for a signed-in user: lines learned against the plan's learning cap, and
 * the way to the plans page (or the billing tab for Premium). The count is computed in the browser
 * from the graph the workspace already holds (lib/billing/learnCap.ts), so it costs no request.
 * Fixed heights, so loading and plan changes never move the account card under it.
 */
export default function SidebarPlan({ user, onNavigate }: { user: MeUser; onNavigate?: () => void }) {
  const { t, tag } = useI18n();
  const counted = useLearnedLines();
  const lines = counted ? { used: counted.learned, limit: user.limited ? FREE_LIMITS.lines : null } : null;

  const fmt = (n: number) => n.toLocaleString(tag);
  const limit = lines?.limit ?? null;
  const pct = lines && limit ? Math.min(100, (lines.used / limit) * 100) : 0;
  const full = !!lines && limit !== null && lines.used >= limit;

  return (
    <div className="mb-2 space-y-2">
      <div className="px-1">
        <div className="flex h-5 items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-medium text-rail-fg-2">
            <TreeStructure size={14} aria-hidden="true" />
            {t('Lines learned')}
          </span>
          <span className={`inline-flex items-center tabular-nums font-semibold ${full ? 'text-loss' : 'text-rail-fg'}`}>
            {lines ? (
              limit === null ? (
                <>
                  <span>{fmt(lines.used)} /</span>
                  <span className="ml-1 text-base leading-none">∞</span>
                </>
              ) : (
                `${fmt(lines.used)} / ${fmt(limit)}`
              )
            ) : (
              '—'
            )}
          </span>
        </div>
        <div
          className="mt-1 h-1.5 overflow-hidden rounded-full bg-rail-fg/15"
          role="progressbar"
          aria-label={t('Lines learned')}
          aria-valuemin={0}
          aria-valuemax={limit ?? undefined}
          aria-valuenow={lines?.used ?? 0}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${full ? 'bg-loss' : limit === null ? 'bg-rail-fg/30' : 'bg-win'}`}
            style={{ width: limit === null ? (lines ? '100%' : '0%') : `${pct}%` }}
          />
        </div>
      </div>

      <Link
        data-cta={user.isPremium ? undefined : 'premium-sidebar'}
        href={user.isPremium ? '/settings#billing' : '/pricing'}
        onClick={onNavigate}
        className="flex h-12 items-center gap-2.5 rounded-xl border border-ink/40 bg-ink/10 px-3 transition-colors hover:border-ink hover:bg-ink/15"
      >
        <Premium3DIcon className="h-6 w-6 shrink-0" />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-semibold text-rail-fg">
            {user.isPremium ? (user.isLifetime ? t('Premium · Lifetime') : t('Premium')) : t('Go Premium')}
          </span>
          <span className="block truncate text-2xs text-rail-fg-2">
            {user.isPremium ? t('Unlimited lines') : t('Unlimited lines and analysis')}
          </span>
        </span>
      </Link>
    </div>
  );
}
