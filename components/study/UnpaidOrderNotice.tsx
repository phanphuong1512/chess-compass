'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Crown } from 'lucide-react';
import CornerNotice from './CornerNotice';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { PLANS, type PlanId } from '@/lib/billing/plans';
import { UNPAID_KEY, unpaidPlan } from '@/lib/billing/unpaidOrder';

/** Offers to finish a payment that was started and left, until answered once. */
export default function UnpaidOrderNotice() {
  const { t } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [plan, setPlan] = React.useState<PlanId | null>(null);
  const userId = user && !user.isPremium ? user.id : null;

  React.useEffect(() => {
    try {
      setPlan(userId ? unpaidPlan(localStorage.getItem(UNPAID_KEY), userId, Date.now()) : null);
    } catch {
      // storage blocked: stay quiet
    }
  }, [userId]);

  if (!plan || pathname === '/pricing') return null;
  const close = () => {
    setPlan(null);
    try {
      localStorage.removeItem(UNPAID_KEY);
    } catch {
      // storage blocked
    }
  };
  return (
    <CornerNotice
      icon={Crown}
      title={t('Your payment is not finished')}
      body={t('{plan} is waiting. Open a new QR code to finish.', { plan: t(PLANS[plan].name) })}
      action={{
        label: t('Continue payment'),
        onClick: () => {
          close();
          router.push(`/pricing?checkout=${plan}`);
        },
      }}
      secondaryAction={{ label: t('Not now'), onClick: close }}
      onClose={close}
    />
  );
}
