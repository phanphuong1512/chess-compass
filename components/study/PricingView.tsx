'use client';

import React from 'react';
import {
  BadgeCheck,
  BookOpen,
  Check,
  ChevronDown,
  Crosshair,
  Crown,
  Cpu,
  Database,
  Gift,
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
  ScanText,
  ShieldCheck,
  Signpost,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { tk } from '@/lib/i18n';
import { formatVnd } from '@/lib/billing/format';
import { LAUNCH_SLOTS, OFFER_PERCENT, PLAN_IDS, PLANS, FEATURES, freeMonths, isPlanId, perMonth, priceFor, type FeatureRow, type Plan, type PlanId } from '@/lib/billing/plans';
import { parseReferralCode, REFERRAL_KEY, REFERRAL_PERCENT } from '@/lib/billing/rewardRules';
import CheckoutDialog from './CheckoutDialog';
import InviteCard from './InviteCard';

const PERIOD_LABEL: Record<PlanId, string> = {
  premium_1m: tk('Monthly'),
  premium_3m: tk('3 months'),
  premium_6m: tk('6 months'),
  premium_12m: tk('12 months'),
  premium_lifetime: tk('Lifetime'),
};

interface PlansPayload {
  checkoutOpen: boolean;
  launch: { total: number; used: number; left: number };
  plans: Plan[];
  features: FeatureRow[];
}

const FALLBACK: PlansPayload = {
  checkoutOpen: false,
  launch: { total: LAUNCH_SLOTS, used: 0, left: LAUNCH_SLOTS },
  plans: PLAN_IDS.map((id) => PLANS[id]), features: [...FEATURES] };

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

type Tone = { tile: string; eyebrow: string; price: string; button: string };
const FREE_TONE: Tone = { tile: 'bg-fg/[0.06] text-fg-2', eyebrow: 'text-fg-3', price: 'text-fg', button: '' };
const PREMIUM_TONE: Tone = { tile: 'bg-ink/15 text-ink', eyebrow: 'text-ink', price: 'text-ink', button: 'border border-ink/60 text-ink hover:bg-ink/10' };
const FEATURED_TONE: Tone = { tile: 'bg-ink text-on-ink', eyebrow: 'text-ink', price: 'text-ink', button: 'bg-ink text-on-ink hover:bg-ink-strong' };
const LIFETIME_TONE: Tone = { tile: 'bg-warn/15 text-warn', eyebrow: 'text-warn', price: 'text-warn', button: 'bg-warn text-on-mark hover:opacity-90' };

const ROWS: Array<{ id: PlanId | 'free'; Icon: LucideIcon; title: string; eyebrow: string; tone: Tone; featured?: boolean }> = [
  { id: 'free', Icon: Rocket, title: tk('Free'), eyebrow: tk('Basic'), tone: FREE_TONE },
  { id: 'premium_1m', Icon: Zap, title: tk('1 month'), eyebrow: tk('Premium'), tone: PREMIUM_TONE },
  { id: 'premium_3m', Icon: Zap, title: tk('3 months'), eyebrow: tk('Premium'), tone: PREMIUM_TONE },
  { id: 'premium_6m', Icon: Zap, title: tk('6 months'), eyebrow: tk('Premium'), tone: PREMIUM_TONE },
  { id: 'premium_12m', Icon: Crown, title: tk('12 months'), eyebrow: tk('Premium'), tone: FEATURED_TONE, featured: true },
  { id: 'premium_lifetime', Icon: InfinityIcon, title: tk('Lifetime'), eyebrow: tk('Premium'), tone: LIFETIME_TONE },
];

/** "19k", "1,999tr": short prices for tight rows. */
function shortVnd(locale: Parameters<typeof formatVnd>[0], n: number): string {
  const loc = locale === 'vi' ? 'vi-VN' : 'en-US';
  if (n >= 1_000_000 && n % 1000 === 0) return `${(n / 1_000_000).toLocaleString(loc, { maximumFractionDigits: 3 })}${locale === 'vi' ? 'tr' : 'M'}`;
  if (n >= 1000 && n % 1000 === 0) return `${(n / 1000).toLocaleString(loc)}k`;
  return formatVnd(locale, n);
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
  scoresheet: ScanText,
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
  const [checkout, setCheckout] = React.useState<PlanId | null>(null);
  const [selected, setSelected] = React.useState<PlanId>('premium_12m');
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);
  const [invited, setInvited] = React.useState(false);
  React.useEffect(() => {
    try {
      setInvited(!!parseReferralCode(localStorage.getItem(REFERRAL_KEY)));
    } catch {
      // storage blocked: no invite to show
    }
  }, []);
  const plans = data?.plans ?? FALLBACK.plans;
  const planOf = (id: PlanId): Plan => plans.find((p) => p.id === id) ?? PLANS[id];
  const launch = data?.launch ?? FALLBACK.launch;
  const launchOn = launch.left > 0;
  const priceOf = (p: Plan) => priceFor(p, launch.left);
  const cheapest = Math.min(...plans.map((p) => perMonth({ amount: priceOf(p), months: p.months }) ?? Infinity));

  // ?checkout=<plan> (reminder notice and email) opens that plan's checkout once, for a signed-in user.
  const checkoutOpen = Boolean(data?.checkoutOpen);
  const canBuy = Boolean(user && !user.isLifetime);
  React.useEffect(() => {
    if (!checkoutOpen || !canBuy) return;
    const url = new URL(window.location.href);
    const wanted = url.searchParams.get('checkout');
    if (!isPlanId(wanted)) return;
    url.searchParams.delete('checkout');
    window.history.replaceState(null, '', url);
    setSelected(wanted);
    setCheckout(wanted);
  }, [checkoutOpen, canBuy]);

  const buy = (id: PlanId) => {
    if (!user) {
      loginWithGoogle(`/pricing?checkout=${id}`);
      return;
    }
    setCheckout(id);
  };

  const premiumUntil =
    user?.isPremium && user.premiumExpiresAt && !user.isLifetime
      ? new Date(user.premiumExpiresAt).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : null;

  return (
    <div className="w-full">
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="font-narrow text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl">{t('Choose the plan that fits you')}</h1>
        {/* One line for the subtitle or, for Premium, the plan status: the cards never move. */}
        <p className="mx-auto mt-2 flex min-h-[1.75rem] max-w-2xl items-center justify-center text-sm text-fg-2" role="status">
          {user?.isPremium ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-ink/40 bg-ink/10 px-3 py-0.5 text-sm text-fg">
              <Crown size={14} className="text-ink" aria-hidden="true" />
              {user.isLifetime ? t('You have Premium for life.') : t('You have Premium until {date}. Buying again adds to it.', { date: premiumUntil ?? '' })}
            </span>
          ) : (
            t('Start free, upgrade when your preparation outgrows it. Every free feature stays free.')
          )}
        </p>
      </header>

      {invited && !user?.isPremium && (
        <p className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-xl bg-win/12 px-4 py-2 text-center text-sm font-semibold text-win">
          <Gift size={16} className="shrink-0" aria-hidden="true" />
          {t('A friend invited you: an extra {n}% off your first plan, taken off at checkout.', { n: REFERRAL_PERCENT })}
        </p>
      )}

      {launchOn && (
        <div className="mx-auto mt-5 flex max-w-xl flex-col items-center gap-2" role="note">
          <p className="flex flex-wrap items-center justify-center gap-x-2 text-center text-sm font-semibold text-fg">
            <Rocket size={15} className="text-ink" aria-hidden="true" />
            {t('{percent}% off for the first {n} members', { percent: OFFER_PERCENT, n: launch.total })}
            <span className="tabular-nums text-fg-2">{t('{left}/{total} spots left', { left: launch.left, total: launch.total })}</span>
          </p>
          <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-fg/[0.08]" aria-hidden="true">
            <div className="h-full rounded-full bg-ink" style={{ width: `${(launch.used / launch.total) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Free vs Premium on the left, the plan picker on the right (first on phones). */}
      <div className="mx-auto mt-8 grid max-w-6xl grid-cols-1 items-start gap-6 xl:-mx-16 xl:grid-cols-[minmax(0,6fr)_minmax(0,4fr)] 2xl:mx-auto">
        <section aria-labelledby="compare-heading" className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6">
          <h2 id="compare-heading" className="sr-only">{t('Compare in detail')}</h2>
          <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]">
            <thead>
              <tr>
                <th scope="col" className="w-[42%] border-b border-line pb-4 text-left align-bottom text-xs font-semibold text-fg-3">{t('Feature')}</th>
                <th scope="col" className="border-b border-line px-2 pb-4 pt-3 text-center align-bottom">
                  <span className="block text-sm font-bold text-fg">{t('Free')}</span>
                  <span className="mt-0.5 block text-xs font-medium text-fg-3 tabular-nums">{formatVnd(locale, 0)}</span>
                </th>
                <th scope="col" className="rounded-t-xl border-b border-ink/30 bg-ink/[0.07] px-2 pb-4 pt-3 text-center align-bottom">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Crown size={14} aria-hidden="true" />
                    {t('Premium')}
                  </span>
                  <span className="mt-0.5 block text-xs font-medium text-fg-2 tabular-nums">
                    {t('from {price}', { price: shortVnd(locale, priceOf(planOf('premium_1m'))) })}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.features ?? FEATURES).map((f) => {
                const Icon = FEATURE_ICON[f.id] ?? Check;
                return (
                  <tr key={f.id} className="group/row [&:last-child>*]:border-b-0">
                    <th scope="row" className="border-b border-line py-3 pr-2 text-left font-medium text-fg">
                      <span className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sunken">
                          <Icon size={14} className="text-fg-2" aria-hidden="true" />
                        </span>
                        {t(f.label)}
                      </span>
                    </th>
                    <td className="border-b border-line px-2 py-3 text-center text-fg-2 tabular-nums"><Cell value={f.free} /></td>
                    <td className="border-b border-ink/15 bg-ink/[0.07] px-2 py-3 text-center font-semibold text-fg tabular-nums group-last/row:rounded-b-xl"><Cell value={f.premium} premium /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 border-t border-line pt-3 text-xs text-fg-2">
            <span className="inline-flex items-center gap-1.5"><QrCode size={14} aria-hidden="true" />{t('VietQR bank transfer')}</span>
            <span className="inline-flex items-center gap-1.5"><Zap size={14} aria-hidden="true" />{t('Turns on by itself')}</span>
          </p>
        </section>
        {/* Plan picker: rows like radio cards; the chosen one lights up, one button pays for it. */}
        <section aria-labelledby="plans-heading" className="order-first min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5 xl:sticky xl:top-6 xl:order-none">
          <h2 id="plans-heading" className="font-narrow text-xl font-bold text-fg">{t('Choose a plan')}</h2>
          <div role="radiogroup" aria-labelledby="plans-heading" className="mt-4 space-y-2.5">
            {PLAN_IDS.map((id) => {
              const plan = planOf(id);
              const meta = ROWS.find((r) => r.id === id);
              const on = selected === id;
              const current = Boolean(user?.isPremium) && (user?.isLifetime ? 'premium_lifetime' : user?.plan) === id;
              const price = priceOf(plan);
              const pm = plan.months && plan.months > 1 ? perMonth({ amount: price, months: plan.months }) : null;
              const gift = freeMonths(plan);
              const sub =
                plan.months === null
                  ? t('Pay once, Premium for good')
                  : pm
                    ? t('≈ {price} a month, paid once', { price: formatVnd(locale, pm) })
                    : t('No automatic renewal');
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setSelected(id)}
                  className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors ${
                    on ? 'border-ink bg-ink/[0.12] ring-2 ring-ink/25 ring-offset-0' : 'border-line hover:border-line-strong hover:bg-fg/[0.03]'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {id === 'premium_lifetime' && <Crown size={15} className="text-warn" aria-hidden="true" />}
                      <span className="text-base font-bold text-fg">{t(meta?.title ?? PERIOD_LABEL[id])}</span>
                      {current ? (
                        <span className="rounded-full bg-win px-2 py-0.5 text-[10px] font-bold text-surface">{t('Current plan')}</span>
                      ) : meta?.featured ? (
                        <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-on-ink">{t('Best value')}</span>
                      ) : null}
                      {gift > 0 && <span className="text-xs font-semibold text-ink">{t('{n} months free', { n: gift })}</span>}
                    </span>
                    <span className="mt-0.5 block text-xs text-fg-2 tabular-nums">{sub}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-lg font-bold leading-6 text-fg tabular-nums">{formatVnd(locale, price)}</span>
                    {launchOn && plan.listAmount > price && (
                      <span className="block text-xs text-fg-3 line-through tabular-nums">{formatVnd(locale, plan.listAmount)}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            data-cta="pricing-buy"
            onClick={() => buy(selected)}
            disabled={!data || !data.checkoutOpen || Boolean(user?.isLifetime)}
            className="btn-primary mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {!data ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : !data.checkoutOpen ? (
              t('Opening soon')
            ) : !user ? (
              t('Sign in')
            ) : (
              t('Pay {price}', { price: formatVnd(locale, priceOf(planOf(selected))) })
            )}
          </button>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-fg-2">
            {data && !data.checkoutOpen
              ? t('Every feature is free until payments open.')
              : PROMISES.map(({ Icon, label }) => (
                  <span key={label} className="inline-flex items-center gap-1.5">
                    <Icon size={14} aria-hidden="true" />
                    {t(label)}
                  </span>
                ))}
          </p>
        </section>
      </div>

      {user && (
        <div className="mx-auto mt-10 max-w-3xl">
          <InviteCard />
        </div>
      )}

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
