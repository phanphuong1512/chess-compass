'use client';

import React from 'react';
import { Check, ChevronDown, Crown, Loader2, Minus } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { tk } from '@/lib/i18n';
import { formatVnd } from '@/lib/billing/format';
import { PLAN_IDS, PLANS, PREMIUM_HIGHLIGHTS, FEATURES, freeMonths, perMonth, savingPercent, type FeatureRow, type Plan, type PlanId } from '@/lib/billing/plans';
import CheckoutDialog from './CheckoutDialog';

const CARD = 'rounded-2xl border border-line bg-surface';

const PERIOD_LABEL: Record<PlanId, string> = {
  premium_1m: tk('Monthly'),
  premium_6m: tk('6 months'),
  premium_12m: tk('12 months'),
  premium_lifetime: tk('Lifetime'),
};

interface PlansPayload {
  checkoutOpen: boolean;
  plans: Plan[];
  features: FeatureRow[];
}

/** Plans from the server, so the page shows exactly what the server charges. Falls back to the shared table. */
function usePlans(): PlansPayload | null {
  const [data, setData] = React.useState<PlansPayload | null>(null);
  React.useEffect(() => {
    let live = true;
    fetch('/api/payments/plans', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && setData(j?.data ?? { checkoutOpen: false, plans: PLAN_IDS.map((id) => PLANS[id]), features: [...FEATURES] }))
      .catch(() => live && setData({ checkoutOpen: false, plans: PLAN_IDS.map((id) => PLANS[id]), features: [...FEATURES] }));
    return () => {
      live = false;
    };
  }, []);
  return data;
}

function PlanCard({ plan, selected, onSelect }: { plan: Plan; selected: boolean; onSelect: () => void }) {
  const { t, locale } = useI18n();
  const monthly = perMonth(plan);
  const saving = savingPercent(plan);
  const gift = freeMonths(plan);
  const recommended = plan.id === 'premium_12m';
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`relative flex h-full flex-col rounded-2xl border p-4 text-left transition-colors ${
        selected ? 'border-ink bg-ink/10' : 'border-line bg-surface hover:border-line-strong'
      }`}
    >
      {recommended && (
        <span className="absolute -top-2.5 left-4 rounded-full bg-ink px-2 py-0.5 text-2xs font-semibold text-on-ink">{t('Best value')}</span>
      )}
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-fg-2">{t(PERIOD_LABEL[plan.id])}</span>
        <span
          aria-hidden="true"
          className={`flex h-4 w-4 items-center justify-center rounded-full border ${selected ? 'border-ink bg-ink text-on-ink' : 'border-line-strong'}`}
        >
          {selected && <Check size={11} strokeWidth={3} />}
        </span>
      </span>
      <span className="mt-3 font-narrow text-2xl font-bold tabular-nums text-fg">{formatVnd(locale, plan.amount)}</span>
      {/* Two fixed lines under the price on every card, so the cards stay the same height. */}
      <span className="mt-1 min-h-[1.25rem] text-xs text-fg-2 tabular-nums">
        {plan.months === null ? t('One payment, yours for good') : plan.months > 1 && monthly !== null ? t('{price} a month', { price: formatVnd(locale, monthly) }) : t('Billed each month')}
      </span>
      <span className="mt-1 min-h-[1.25rem] text-xs font-semibold text-win">
        {gift > 0 ? t('{n} months free · save {p}%', { n: gift, p: saving }) : ''}
      </span>
    </button>
  );
}

function Cell({ value }: { value: string | boolean }) {
  const { t } = useI18n();
  if (value === true) return <Check size={16} className="mx-auto text-win" aria-label={t('Included')} />;
  if (value === false) return <Minus size={16} className="mx-auto text-fg-3" aria-label={t('Not included')} />;
  return <span>{t(value)}</span>;
}

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: tk('How does paying by bank transfer work?'),
    a: tk('Pick a plan and you get a VietQR code. Scan it with any Vietnamese banking app: the account, the amount and the transfer note fill in by themselves. Premium turns on within a minute of the money arriving.'),
  },
  {
    q: tk('Do I need to type the transfer note?'),
    a: tk('Not if you scan the QR code. If you transfer by hand, copy the note exactly as shown: it is how we match your payment to your account.'),
  },
  {
    q: tk('What happens when Premium ends?'),
    a: tk('Nothing is deleted. You can still open, review and edit everything you built; only adding new lines past the free limit, and new scouts or game reviews past the monthly limit, wait until you renew.'),
  },
  {
    q: tk('Does buying again add to the time I have left?'),
    a: tk('Yes. A new plan starts when the current one ends, so no paid day is lost. Lifetime never ends.'),
  },
  {
    q: tk('I paid but Premium did not turn on.'),
    a: tk('Send us feedback with your order code (the transfer note). We check every transfer against the bank statement and turn it on by hand if needed.'),
  },
];

/** /pricing: Premium plans, Free vs Premium, and questions. Checkout opens in a dialog. */
export default function PricingView() {
  const { t, locale } = useI18n();
  const { user, loginWithGoogle } = useAuth();
  const data = usePlans();
  const [selected, setSelected] = React.useState<PlanId>('premium_12m');
  const [checkout, setCheckout] = React.useState<PlanId | null>(null);
  const plan = PLANS[selected];

  const buy = () => {
    if (!user) {
      loginWithGoogle('/pricing');
      return;
    }
    setCheckout(selected);
  };

  const premiumUntil =
    user?.isPremium && user.premiumExpiresAt && !user.isLifetime
      ? new Date(user.premiumExpiresAt).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : null;

  return (
    <div className="w-full">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,4fr)] lg:gap-10">
        <section>
          <h1 className="font-narrow text-3xl font-bold text-fg sm:text-4xl">{t('Prepare more. Go Premium.')}</h1>
          <p className="mt-2 max-w-xl text-sm text-fg-2">{t('One plan, four ways to pay. Every free feature stays free.')}</p>

          {user?.isPremium && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-ink/40 bg-ink/10 px-3 py-2 text-sm text-fg" role="status">
              <Crown size={16} className="text-ink" aria-hidden="true" />
              {user.isLifetime ? t('You have Premium for life.') : t('You have Premium until {date}. Buying again adds to it.', { date: premiumUntil ?? '' })}
            </p>
          )}

          <div role="radiogroup" aria-label={t('Plans')} className="mt-6 grid grid-cols-2 gap-3 pt-2 min-[1600px]:grid-cols-4">
            {(data?.plans ?? PLAN_IDS.map((id) => PLANS[id])).map((p) => (
              <PlanCard key={p.id} plan={p} selected={p.id === selected} onSelect={() => setSelected(p.id)} />
            ))}
          </div>

          <button
            type="button"
            onClick={buy}
            disabled={!data || !data.checkoutOpen || Boolean(user?.isLifetime)}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!data ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : !data.checkoutOpen ? (
              t('Payments open soon')
            ) : !user ? (
              t('Sign in to buy Premium')
            ) : (
              t('Pay {price}', { price: formatVnd(locale, plan.amount) })
            )}
          </button>
          <p className="mt-2 text-center text-xs text-fg-3">
            {data && !data.checkoutOpen ? t('Every feature is free until payments open.') : t('VietQR bank transfer · Premium turns on automatically')}
          </p>
        </section>

        <aside className={`${CARD} h-fit p-5 sm:p-6`}>
          <h2 className="flex items-center gap-2 text-base font-bold text-fg">
            <Crown size={18} className="text-ink" aria-hidden="true" />
            {t('What Premium adds')}
          </h2>
          <ul className="mt-4 space-y-3">
            {PREMIUM_HIGHLIGHTS.map((h) => (
              <li key={h} className="flex items-start gap-2.5 text-sm text-fg">
                <Check size={16} className="mt-0.5 shrink-0 text-win" aria-hidden="true" />
                {t(h)}
              </li>
            ))}
          </ul>
          <p className="mt-5 border-t border-line pt-4 text-xs text-fg-2">
            {t('Reviews, puzzles, endgames, the opening library and deviation checks stay free for everyone.')}
          </p>
        </aside>
      </div>

      <section className={`${CARD} mt-10 overflow-x-auto p-5 sm:p-6`}>
        <h2 className="text-base font-bold text-fg">{t('Free and Premium side by side')}</h2>
        <table className="mt-4 w-full min-w-[32rem] table-fixed text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-fg-2">
              <th scope="col" className="w-[46%] py-2.5 font-semibold">{t('Feature')}</th>
              <th scope="col" className="py-2.5 text-center font-semibold">{t('Free')}</th>
              <th scope="col" className="py-2.5 text-center font-semibold text-ink">{t('Premium')}</th>
            </tr>
          </thead>
          <tbody>
            {(data?.features ?? FEATURES).map((f) => (
              <tr key={f.id} className="border-b border-line last:border-0">
                <th scope="row" className="py-3 text-left font-medium text-fg">{t(f.label)}</th>
                <td className="py-3 text-center text-fg-2 tabular-nums"><Cell value={f.free} /></td>
                <td className="py-3 text-center font-semibold text-fg tabular-nums"><Cell value={f.premium} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-10 w-full lg:w-[70%]">
        <h2 className="text-base font-bold text-fg">{t('Questions')}</h2>
        <div className="mt-4 space-y-2">
          {FAQ.map((item) => (
            <details key={item.q} className={`${CARD} group px-5 py-4`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-fg [&::-webkit-details-marker]:hidden">
                {t(item.q)}
                <ChevronDown size={16} className="shrink-0 text-fg-2 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mt-3 text-sm text-fg-2">{t(item.a)}</p>
            </details>
          ))}
        </div>
      </section>

      {checkout && <CheckoutDialog plan={checkout} onClose={() => setCheckout(null)} />}
    </div>
  );
}
