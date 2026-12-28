'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Crown } from 'lucide-react';
import CornerNotice from './CornerNotice';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { parseReferralCode, REFERRAL_KEY, RENEW_NOTICE_KEY, renewNoticeDays } from '@/lib/billing/rewardRules';

/** Keeps the code of an invite link (?ref=) through sign-in, until checkout uses it. */
export function captureReferral() {
  try {
    const code = parseReferralCode(new URLSearchParams(window.location.search).get('ref'));
    if (code) localStorage.setItem(REFERRAL_KEY, code);
  } catch {
    // storage blocked: the friend can still type the code at checkout
  }
}

/** Says that Premium ends within a week, until closed once for that end date, since nothing renews by itself. */
export default function RenewNotice() {
  const { t, tp } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  // Tied to the end date it was computed for, so extending hides it.
  const [notice, setNotice] = React.useState<{ until: string; days: number } | null>(null);
  const until = user?.isPremium && !user.isLifetime ? user.premiumExpiresAt : null;

  React.useEffect(() => {
    if (!until) return;
    try {
      const left = renewNoticeDays(until, localStorage.getItem(RENEW_NOTICE_KEY), Date.now());
      if (left === null) return;
      setNotice({ until, days: left });
    } catch {
      // storage blocked: stay quiet
    }
  }, [until]);

  if (!notice || notice.until !== until) return null;
  // Remembered when closed, not when shown: the workspace can mount twice while it loads.
  const close = () => {
    setNotice(null);
    try {
      localStorage.setItem(RENEW_NOTICE_KEY, notice.until);
    } catch {
      // storage blocked: it shows again on the next load
    }
  };
  return (
    <CornerNotice
      icon={Crown}
      title={tp(notice.days, 'Premium ends in {n} day', 'Premium ends in {n} days')}
      body={t('It does not renew by itself. Extending now adds to the time you have left.')}
      action={{
        label: t('Extend Premium'),
        onClick: () => {
          close();
          router.push('/pricing');
        },
      }}
      secondaryAction={{ label: t('Not now'), onClick: close }}
      onClose={close}
    />
  );
}
