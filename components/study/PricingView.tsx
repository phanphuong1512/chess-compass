'use client';

import React from 'react';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronDown,
  Crosshair,
  Crown,
  Cpu,
  Database,
  GitBranch,
  Link2,
  Loader2,
  Minus,
  Puzzle,
  QrCode,
  Rocket,
  Infinity as InfinityIcon,
  X,
  Repeat,
  ShieldCheck,
  Signpost,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { tk } from '@/lib/i18n';
import { formatVnd } from '@/lib/billing/format';
import { MONTHLY_PRICE, PLAN_IDS, PLANS, FEATURES, freeMonths, perMonth, savingPercent, type FeatureRow, type Plan, type PlanId } from '@/lib/billing/plans';
import CheckoutDialog from './CheckoutDialog';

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

const FALLBACK: PlansPayload = { checkoutOpen: false, plans: PLAN_IDS.map((id) => PLANS[id]), features: [...FEATURES] };

/** Plans from the server, so the page shows exactly what the server charges. Falls back to the shared table. */
function usePlans(): PlansPayload | null {
  const [data, setData] = React.useState<PlansPayload | null>(null);
  React.useEffect(() => {
    let live = true;
    fetch('/api/payments/plans', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && setData(j?.data ?? FALLBACK))
      .catch(() => live && setData(FALLBACK));
    return () => {
      live = false;
    };
  }, []);
  return data;
}

/** "200.000" and "đ" apart, so the number can be large and the currency small. */
function priceParts(locale: Parameters<typeof formatVnd>[0], amount: number): { num: string; unit: string } {
  const full = formatVnd(locale, amount);
  const m = full.match(/^([\d.,]+)\s?(.*)$/);
  return m ? { num: m[1], unit: m[2] } : { num: full, unit: '' };
}

type TierFeature = { label: string; on: boolean };

const FREE_FEATURES: TierFeature[] = [
  { label: tk('500 repertoire lines'), on: true },
  { label: tk('Unlimited spaced-repetition reviews'), on: true },
  { label: tk('2 linked game accounts'), on: true },
  { label: tk('5 scouting analyses a month'), on: true },
  { label: tk('10 Stockfish game reviews a month'), on: true },
  { label: tk('Courses, puzzles and endgames'), on: true },
  { label: tk('Unlimited repertoire'), on: false },
  { label: tk('Unlimited scouting and reviews'), on: false },
];

const PREMIUM_FEATURES: string[] = [
  tk('No cap on repertoire lines'),
  tk('Up to 10 linked game accounts'),
  tk('Scout as many opponents as you like'),
  tk('Stockfish review for every game you play'),
  tk('Everything in the free plan'),
];

const LIFETIME_FEATURES: string[] = [
  tk('Everything in Premium, for good'),
  tk('Every future Premium feature included'),
  tk('No renewals to remember'),
  tk('One payment, no expiry date'),
];

const DURATIONS: PlanId[] = ['premium_1m', 'premium_6m', 'premium_12m'];
const DURATION_LABEL: Record<string, string> = { premium_1m: tk('1 month'), premium_6m: tk('6 months'), premium_12m: tk('12 months') };

function FeatureList({ items, tone }: { items: TierFeature[]; tone: string }) {
  const { t } = useI18n();
  return (
    <ul className="space-y-3.5">
      {items.map(({ label, on }) => (
        <li key={label} className={`flex items-start gap-3 text-sm ${on ? 'font-medium text-fg' : 'text-fg-3'}`}>
          {on ? (
            <Check size={18} strokeWidth={2.5} className={`mt-px shrink-0 ${tone}`} aria-label={t('Included')} />
          ) : (
            <X size={18} className="mt-px shrink-0 text-fg-3" aria-label={t('Not included')} />
          )}
          <span>{t(label)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Big price, the struck reference price and the unit on one baseline. */
function Price({ amount, full, unit, tone }: { amount: number; full?: number | null; unit?: string; tone: string }) {
  const { locale } = useI18n();
  const short = (n: number) => (n >= 1000 && n % 1000 === 0 ? `${(n / 1000).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}k` : formatVnd(locale, n));
  return (
    <p className="flex h-14 flex-wrap items-baseline gap-x-2">
      <span className={`font-narrow text-5xl font-bold leading-none tabular-nums ${tone}`}>{amount === 0 ? formatVnd(locale, 0) : short(amount)}</span>
      {full ? <span className="text-lg font-semibold tabular-nums text-fg-3 line-through decoration-2">{short(full)}</span> : null}
      {unit ? <span className="text-base text-fg-2">{unit}</span> : null}
    </p>
  );
}

const PROMISES: Array<{ Icon: LucideIcon; label: string }> = [
  { Icon: Repeat, label: tk('No automatic renewal') },
  { Icon: Database, label: tk('Your data stays when it ends') },
  { Icon: BadgeCheck, label: tk('On in about a minute') },
];

const FEATURE_ICON: Record<string, LucideIcon> = {
  lines: GitBranch,
  reviews: Repeat,
  accounts: Link2,
  scout: Crosshair,
  'game-review': Cpu,
  deviations: Signpost,
  library: BookOpen,
  puzzles: Puzzle,
};

function Cell({ value, premium }: { value: string | boolean; premium?: boolean }) {
  const { t } = useI18n();
  if (value === true) return <Check size={18} className={`mx-auto ${premium ? 'text-ink' : 'text-win'}`} aria-label={t('Included')} />;
  if (value === false) return <Minus size={18} className="mx-auto text-fg-3" aria-label={t('Not included')} />;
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

/** /pricing: plan picker beside what Premium adds, then Free vs Premium and questions. Checkout opens in a dialog. */
export default function PricingView() {
  const { t, locale } = useI18n();
  const { user, loginWithGoogle } = useAuth();
  const data = usePlans();
  const [premiumId, setPremiumId] = React.useState<PlanId>('premium_12m');
  const [checkout, setCheckout] = React.useState<PlanId | null>(null);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);
  const plans = data?.plans ?? FALLBACK.plans;
  const premiumPlan = plans.find((p) => p.id === premiumId) ?? PLANS[premiumId];
  const premiumGift = freeMonths(premiumPlan);
  const cheapest = Math.min(...plans.map((p) => perMonth(p) ?? Infinity));

  const buy = (id: PlanId) => {
    if (!user) {
      loginWithGoogle('/pricing');
      return;
    }
    setCheckout(id);
  };

  const BuyButton = ({ plan, className }: { plan: Plan; className: string }) => (
    <div className="mt-auto pt-8">
    <button
      type="button"
      onClick={() => buy(plan.id)}
      disabled={!data || !data.checkoutOpen || Boolean(user?.isLifetime)}
      className={`group h-14 w-full whitespace-nowrap rounded-full px-5 text-base font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <span className="inline-flex items-center justify-center gap-2">
        {!data ? (
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        ) : !data.checkoutOpen ? (
          t('Payments open soon')
        ) : !user ? (
          t('Sign in to buy Premium')
        ) : (
          <>
            {plan.months === null
              ? t('Buy lifetime')
              : t('Upgrade · {price}', { price: formatVnd(locale, plan.amount) })}
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </>
        )}
      </span>
    </button>
    </div>
  );

  const premiumUntil =
    user?.isPremium && user.premiumExpiresAt && !user.isLifetime
      ? new Date(user.premiumExpiresAt).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : null;

  return (
    <div className="w-full">
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="font-narrow text-4xl font-bold leading-tight tracking-tight text-fg sm:text-5xl">{t('Choose the plan that fits you')}</h1>
        {/* One line for the subtitle or, for Premium, the plan status: the cards never move. */}
        <p className="mx-auto mt-3 flex min-h-[2rem] max-w-2xl items-center justify-center text-base text-fg-2" role="status">
          {user?.isPremium ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-ink/40 bg-ink/10 px-3 py-1 text-sm text-fg">
              <Crown size={15} className="text-ink" aria-hidden="true" />
              {user.isLifetime ? t('You have Premium for life.') : t('You have Premium until {date}. Buying again adds to it.', { date: premiumUntil ?? '' })}
            </span>
          ) : (
            t('Start free, upgrade when your preparation outgrows it. Every free feature stays free.')
          )}
        </p>
      </header>

      <div className="mx-auto mt-12 grid max-w-6xl items-stretch gap-x-6 gap-y-10 lg:grid-cols-3">
        {/* Free */}
        <article className="relative flex flex-col rounded-[2rem] border border-line bg-surface p-7 sm:p-8">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-fg/[0.06] text-fg-2">
            <Rocket size={26} aria-hidden="true" />
          </span>
          <h2 className="mt-7 font-narrow text-3xl font-bold text-fg">{t('Free')}</h2>
          <div className="mt-2"><Price amount={0} tone="text-fg" /></div>
          <p className="mt-2 min-h-[2.5rem] text-sm text-fg-2">{t('Everything you need to start a repertoire.')}</p>
          {/* Same height as the Premium duration switch, so the three cards line up. */}
          <div aria-hidden="true" className="hidden h-[2.75rem] lg:block" />
          <div className="my-6 border-t border-line" />
          <FeatureList items={FREE_FEATURES} tone="text-ink" />
          <div className="mt-auto pt-8">
            <button type="button" disabled className="h-14 w-full rounded-full bg-fg/[0.06] text-base font-bold text-fg-3">
              {user && !user.isPremium ? t('Your current plan') : t('Free forever')}
            </button>
          </div>
        </article>

        {/* Premium (by duration) */}
        <article className="relative order-first flex flex-col rounded-[2rem] border-2 border-ink bg-surface p-7 sm:p-8 lg:order-none">
          {premiumGift > 0 && (
            <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-on-ink">
              {t('{n} months free · save {p}%', { n: premiumGift, p: savingPercent(premiumPlan) })}
            </span>
          )}
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-on-ink">
            <Zap size={26} aria-hidden="true" />
          </span>
          <h2 className="mt-7 font-narrow text-3xl font-bold text-fg">{t('Premium')}</h2>
          <div className="mt-2">
            <Price
              amount={premiumPlan.amount}
              full={premiumPlan.months && premiumPlan.months > 1 ? MONTHLY_PRICE * premiumPlan.months : null}
              unit={premiumPlan.months && premiumPlan.months > 1 ? t('/{n} months', { n: premiumPlan.months }) : t('/month')}
              tone="text-ink"
            />
          </div>
          <p className="mt-2 min-h-[2.5rem] text-sm text-fg-2 tabular-nums">
            {premiumPlan.months && premiumPlan.months > 1
              ? t('≈ {price} a month, paid once', { price: formatVnd(locale, perMonth(premiumPlan) ?? 0) })
              : t('Billed each month, no automatic renewal')}
          </p>
          <div role="radiogroup" aria-label={t('Plans')} className="mt-1 grid grid-cols-3 rounded-full border border-line bg-canvas p-1">
            {DURATIONS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={premiumId === id}
                onClick={() => setPremiumId(id)}
                className={`h-8 whitespace-nowrap rounded-full px-2 text-xs font-semibold transition-colors ${
                  premiumId === id ? 'bg-ink text-on-ink' : 'text-fg-2 hover:text-fg'
                }`}
              >
                {t(DURATION_LABEL[id])}
              </button>
            ))}
          </div>
          <div className="my-6 border-t border-line" />
          <FeatureList items={PREMIUM_FEATURES.map((label) => ({ label, on: true }))} tone="text-ink" />
          <BuyButton plan={premiumPlan} className="bg-ink text-on-ink hover:bg-ink-strong" />
        </article>

        {/* Lifetime */}
        <article className="relative flex flex-col rounded-[2rem] border border-warn/50 bg-surface p-7 sm:p-8">
          <span className="absolute -top-3.5 right-8 whitespace-nowrap rounded-full border border-warn/50 bg-canvas px-3 py-1 text-xs font-bold uppercase tracking-wide text-warn">
            {t('Pay once')}
          </span>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-warn/15 text-warn">
            <InfinityIcon size={28} aria-hidden="true" />
          </span>
          <h2 className="mt-7 font-narrow text-3xl font-bold text-fg">{t('Lifetime')}</h2>
          <div className="mt-2"><Price amount={PLANS.premium_lifetime.amount} tone="text-warn" /></div>
          <p className="mt-2 min-h-[2.5rem] text-sm text-fg-2">{t('One payment, Premium for as long as Chess Compass runs.')}</p>
          {/* Same height as the Premium duration switch, so the three cards line up. */}
          <div aria-hidden="true" className="hidden h-[2.75rem] lg:block" />
          <div className="my-6 border-t border-line" />
          <FeatureList items={LIFETIME_FEATURES.map((label) => ({ label, on: true }))} tone="text-warn" />
          <BuyButton plan={PLANS.premium_lifetime} className="bg-warn text-canvas hover:opacity-90" />
        </article>
      </div>

      <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-fg-2">
        {data && !data.checkoutOpen ? (
          t('Every feature is free until payments open.')
        ) : (
          PROMISES.map(({ Icon, label }) => (
            <span key={label} className="inline-flex items-center gap-1.5"><Icon size={14} aria-hidden="true" />{t(label)}</span>
          ))
        )}
      </p>

      <section className="mx-auto mt-14 max-w-5xl rounded-3xl border border-line bg-surface p-5 sm:p-8">
        <h2 className="text-center font-narrow text-2xl font-bold text-fg">{t('Compare in detail')}</h2>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[34rem] table-fixed text-sm">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="w-[44%] pb-4 text-left text-sm font-semibold text-fg-2">{t('Feature')}</th>
                <th scope="col" className="pb-4 text-center align-bottom">
                  <span className="block text-base font-bold text-fg">{t('Free')}</span>
                  <span className="mt-1 inline-block h-5 rounded-md bg-fg/[0.06] px-2 text-2xs font-semibold uppercase leading-5 tracking-wide text-fg-2">
                    {user && !user.isPremium ? t('Your plan') : t('Default')}
                  </span>
                </th>
                <th scope="col" className="pb-4 text-center align-bottom">
                  <span className="inline-flex items-center gap-1.5 text-base font-bold text-ink">
                    <Crown size={16} aria-hidden="true" />
                    {t('Premium')}
                  </span>
                  <span className="mt-1 block h-5 text-2xs font-semibold uppercase leading-5 tracking-wide text-fg-2">
                    {user?.isPremium ? t('Your plan') : Number.isFinite(cheapest) ? t('From {price} a month', { price: formatVnd(locale, cheapest) }) : ''}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.features ?? FEATURES).map((f) => {
                const Icon = FEATURE_ICON[f.id] ?? Check;
                return (
                  <tr key={f.id} className="border-b border-line">
                    <th scope="row" className="py-3.5 text-left font-medium text-fg">
                      <span className="flex items-center gap-3">
                        <Icon size={17} className="shrink-0 text-fg-2" aria-hidden="true" />
                        {t(f.label)}
                      </span>
                    </th>
                    <td className="py-3.5 text-center text-fg-2 tabular-nums"><Cell value={f.free} /></td>
                    <td className="py-3.5 text-center font-semibold text-fg tabular-nums"><Cell value={f.premium} premium /></td>
                  </tr>
                );
              })}
              <tr>
                <th scope="row" className="pt-5 text-left font-bold text-fg">{t('Price')}</th>
                <td className="pt-5 text-center font-narrow text-xl font-bold tabular-nums text-fg">{formatVnd(locale, 0)}</td>
                <td className="pt-5 text-center tabular-nums">
                  <span className="font-narrow text-xl font-bold text-ink">{formatVnd(locale, MONTHLY_PRICE)}</span>
                  <span className="text-xs text-fg-2">{t('/month')}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-line pt-5 text-xs text-fg-2">
          <span className="inline-flex items-center gap-1.5"><QrCode size={14} aria-hidden="true" />{t('VietQR bank transfer')}</span>
          <span className="inline-flex items-center gap-1.5"><Zap size={14} aria-hidden="true" />{t('Turns on by itself')}</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} aria-hidden="true" />{t('No automatic renewal')}</span>
        </p>
      </section>

      <section className="mx-auto mt-14 max-w-3xl">
        <h2 className="text-center font-narrow text-2xl font-bold text-fg">{t('Questions')}</h2>
        <div className="mt-6 space-y-3">
          {FAQ.map((item, i) => {
            const open = openFaq === i;
            return (
              <div key={item.q} className="overflow-hidden rounded-2xl border border-line bg-surface">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-fg transition-colors hover:bg-fg/[0.03]"
                >
                  {t(item.q)}
                  <ChevronDown size={18} className={`shrink-0 text-fg-2 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
                <div className={`grid transition-[grid-template-rows] duration-200 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <div className="overflow-hidden">
                    <p className="border-t border-line px-5 py-4 text-sm leading-relaxed text-fg-2">{t(item.a)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {checkout && <CheckoutDialog plan={checkout} onClose={() => setCheckout(null)} />}
    </div>
  );
}
