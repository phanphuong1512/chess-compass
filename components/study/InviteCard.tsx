'use client';

import React from 'react';
import { Check, Copy, Gift, Loader2, Share2 } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { GIFT_DAYS, REFERRAL_PERCENT, referralLink } from '@/lib/billing/rewardRules';
import type { RewardsView } from '@/lib/billing/rewards';

export async function fetchRewards(): Promise<RewardsView | null> {
  try {
    const res = await fetch('/api/rewards', { cache: 'no-store' });
    return res.ok ? ((await res.json()).data as RewardsView) : null;
  } catch {
    return null;
  }
}

/** Invite friends: the user's own link, what each side gets, and how many friends paid. Signed-in only. */
export default function InviteCard() {
  const { t, num } = useI18n();
  const [rewards, setRewards] = React.useState<RewardsView | null | undefined>(undefined);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    void fetchRewards().then((r) => live && setRewards(r));
    return () => {
      live = false;
    };
  }, []);

  const link = rewards ? referralLink(window.location.origin, rewards.code) : '';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked: the link stays selectable
    }
  };
  const share = () =>
    navigator
      .share({ text: t('Learn chess openings with me on Chess Compass. This link takes {n}% off your first plan.', { n: REFERRAL_PERCENT }), url: link })
      .catch(() => {}); // closed the share sheet

  return (
    <section id="invite" aria-labelledby="invite-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink/15 text-ink" aria-hidden="true">
          <Gift size={20} />
        </span>
        <div className="min-w-0">
          <h2 id="invite-title" className="text-base font-bold text-fg">{t('Invite friends and family')}</h2>
          <p className="mt-0.5 text-sm text-fg-2">
            {t('They get an extra {n}% off their first plan. You get {days} days of Premium when they pay.', { n: REFERRAL_PERCENT, days: GIFT_DAYS })}
          </p>
        </div>
      </div>

      <div className="mt-4 min-h-[4.75rem]">
        {rewards === undefined ? (
          <div className="flex h-[4.75rem] items-center justify-center text-fg-3" role="status">
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            <span className="sr-only">{t('Loading…')}</span>
          </div>
        ) : rewards === null ? (
          <p className="text-sm text-fg-2" role="alert">{t('Could not load your invite link. Try again in a moment.')}</p>
        ) : (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
                aria-label={t('Your invite link')}
                className="h-11 w-full min-w-0 shrink-0 rounded-xl border border-line-strong sm:w-auto sm:flex-1 sm:shrink bg-sunken px-3.5 text-sm text-fg focus:border-ink"
              />
              <div className="flex gap-2">
                <button type="button" onClick={copy} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-sm font-bold text-on-ink transition-colors hover:bg-ink-strong sm:w-36 sm:flex-none">
                  {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  <span aria-live="polite">{copied ? t('Copied') : t('Copy link')}</span>
                </button>
                {typeof navigator.share === 'function' && (
                  <button type="button" onClick={share} aria-label={t('Share')} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-strong text-fg transition-colors hover:bg-fg/5">
                    <Share2 size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <p className="mt-2.5 text-xs tabular-nums text-fg-2">
              {t('Friends who paid: {n}', { n: num(rewards.friendsPaid) })} · {t('Code: {code}', { code: rewards.code })}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
