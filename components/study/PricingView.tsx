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
  Gift,
  GitBranch,
  Link2,
  Loader2,
  Minus,
  Puzzle,
  QrCode,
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
import { MONTHLY_PRICE, PLAN_IDS, PLANS, FEATURES, freeMonths, perMonth, type FeatureRow, type Plan, type PlanId } from '@/lib/billing/plans';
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

function PlanCard({ plan, selected, onSelect }: { plan: Plan; selected: boolean; onSelect: () => void }) {
  const { t, locale } = useI18n();
  const monthly = perMonth(plan);
  const gift = freeMonths(plan);
  const recommended = plan.id === 'premium_12m';
  const full = plan.months && plan.months > 1 ? MONTHLY_PRICE * plan.months : null;
  const price = priceParts(locale, plan.amount);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`relative flex h-full flex-col rounded-2xl border-2 px-3.5 pb-4 pt-5 sm:px-4 text-left transition-colors ${
        selected ? 'border-ink bg-ink/[0.07]' : 'border-line bg-surface hover:border-line-strong'
      }`}
    >
      {recommended && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-on-ink">
          {t('Best value')}
        </span>
      )}
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-fg-2">{t(PERIOD_LABEL[plan.id])}</span>
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${selected ? 'border-ink bg-ink text-on-ink' : 'border-line-strong'}`}
        >
          {selected && <Check size={12} strokeWidth={3.5} />}
        </span>
      </span>
      <span className="mt-4 flex items-baseline gap-0.5 text-fg">
        <span className="font-narrow text-[1.625rem] font-bold leading-none tabular-nums sm:text-[2rem]">{price.num}</span>
        <span className="text-base font-semibold text-fg-2">{price.unit}</span>
      </span>
      {/* Same three lines on every card, so the cards keep one height. */}
      <span className="mt-2 h-5 text-sm tabular-nums text-fg-3 line-through decoration-fg-3/70">{full ? formatVnd(locale, full) : ''}</span>
      <span className="mt-2 flex h-6 items-center">
        {gift > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-win/40 bg-win/10 px-2 py-0.5 text-2xs font-semibold text-win">
            <Gift size={12} aria-hidden="true" />
            {t('{n} months free', { n: gift })}
          </span>
        ) : plan.months === null ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-ink/40 bg-ink/10 px-2 py-0.5 text-2xs font-semibold text-ink">
            <Crown size={12} aria-hidden="true" />
            {t('Pay once')}
          </span>
        ) : null}
      </span>
      <span className="mt-auto pt-3 text-xs text-fg-2 tabular-nums">
        {plan.months === null
          ? t('Yours for good, every future feature included')
          : plan.months > 1 && monthly !== null
            ? t('≈ {price} a month', { price: formatVnd(locale, monthly) })
            : t('Billed each month')}
      </span>
    </button>
  );
}

const HIGHLIGHTS: Array<{ Icon: LucideIcon; tone: string; title: string; body: string }> = [
  { Icon: GitBranch, tone: 'text-ink bg-ink/10', title: tk('Unlimited repertoire'), body: tk('Build every line you need. The free plan stops at 500.') },
  { Icon: Link2, tone: 'text-win bg-win/10', title: tk('Up to 10 linked accounts'), body: tk('Sync all your Lichess and Chess.com accounts, not just two.') },
  { Icon: Crosshair, tone: 'text-warn bg-warn/10', title: tk('Scout every opponent'), body: tk('Analyse as many players as you meet, every month.') },
  { Icon: Cpu, tone: 'text-loss bg-loss/10', title: tk('Stockfish on every game'), body: tk('Review all your games with the engine, with no monthly cap.') },
];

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
  const [selected, setSelected] = React.useState<PlanId>('premium_12m');
  const [checkout, setCheckout] = React.useState<PlanId | null>(null);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);
  const plan = PLANS[selected];
  const plans = data?.plans ?? FALLBACK.plans;
  const cheapest = Math.min(...plans.map((p) => perMonth(p) ?? Infinity));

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
      <div className="grid overflow-hidden rounded-3xl border border-line lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* Left: the choice */}
        <section className="bg-canvas px-5 py-8 sm:px-8 sm:py-10 xl:px-12">
          <h1 className="font-narrow text-4xl font-bold leading-[1.05] tracking-tight text-fg sm:text-5xl">
            {t('Master your openings.')}
            <span className="block text-ink">{t('Go Premium.')}</span>
          </h1>
          {/* One line for the subtitle or, for Premium, the plan status: the cards never move. */}
          <p className="mt-3 flex min-h-[2rem] max-w-xl items-center text-sm text-fg-2" role="status">
            {user?.isPremium ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-ink/40 bg-ink/10 px-3 py-1 text-fg">
                <Crown size={15} className="text-ink" aria-hidden="true" />
                {user.isLifetime ? t('You have Premium for life.') : t('You have Premium until {date}. Buying again adds to it.', { date: premiumUntil ?? '' })}
              </span>
            ) : (
              t('One plan, four ways to pay. Every free feature stays free.')
            )}
          </p>

          <div role="radiogroup" aria-label={t('Plans')} className="mt-8 grid grid-cols-2 gap-3 min-[1500px]:grid-cols-4">
            {plans.map((p) => (
              <PlanCard key={p.id} plan={p} selected={p.id === selected} onSelect={() => setSelected(p.id)} />
            ))}
          </div>

          <button
            type="button"
            onClick={buy}
            disabled={!data || !data.checkoutOpen || Boolean(user?.isLifetime)}
            className="group mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-base font-bold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!data ? (
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            ) : !data.checkoutOpen ? (
              t('Payments open soon')
            ) : !user ? (
              t('Sign in to buy Premium')
            ) : (
              <>
                {t('Pay {price}', { price: formatVnd(locale, plan.amount) })}
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </>
            )}
          </button>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-fg-2">
            {data && !data.checkoutOpen ? (
              t('Every feature is free until payments open.')
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5"><QrCode size={14} aria-hidden="true" />{t('VietQR, any Vietnamese bank')}</span>
                <span className="inline-flex items-center gap-1.5"><Zap size={14} aria-hidden="true" />{t('Turns on by itself')}</span>
                <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} aria-hidden="true" />{t('No card needed')}</span>
              </>
            )}
          </p>
        </section>

        {/* Right: what you get */}
        <aside className="flex flex-col border-t border-line bg-surface px-5 py-8 sm:px-8 sm:py-10 lg:border-l lg:border-t-0 xl:px-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-ink/30 bg-ink/10 text-ink">
            <Crown size={32} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-center font-narrow text-2xl font-bold text-fg">{t('What you get with Premium')}</h2>
          <ul className="mt-6 space-y-4">
            {HIGHLIGHTS.map(({ Icon, tone, title, body }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-fg">{t(title)}</span>
                  <span className="mt-0.5 block text-sm text-fg-2">{t(body)}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-fg-3">{t('Reviews, puzzles, endgames, the opening library and deviation checks stay free for everyone.')}</p>
          <div className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-6 text-center">
            {PROMISES.map(({ Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <Icon size={22} className="text-ink" aria-hidden="true" />
                <span className="text-xs leading-snug text-fg-2">{t(label)}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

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
