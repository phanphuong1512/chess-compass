'use client';

import React from 'react';
import { AlertTriangle, ArrowRight, Check, Clock, Crown, Copy, Download, Gift, Loader2, RefreshCw, ScanLine, ShieldCheck, Tag, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { formatVnd } from '@/lib/billing/format';
import { notifyPlanChanged } from '@/lib/billing/premiumEvents';
import type { PlanId } from '@/lib/billing/plans';
import { GIFT_DAYS, parseReferralCode, REFERRAL_KEY } from '@/lib/billing/rewardRules';
import { UNPAID_KEY, unpaidOrderValue } from '@/lib/billing/unpaidOrder';
import { useAuth } from '@/lib/auth/useAuth';

interface Order {
  orderCode: string;
  amount: number;
  planName: string;
  listAmount?: number | null;
  promoCode?: string | null;
  expiresAt: string;
  qrUrl: string;
  bankInfo: { bankName: string; accountNo: string; accountName: string; amount: number; content: string };
}

type Phase =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'open'; order: Order }
  | { kind: 'paid'; order: Order }
  | { kind: 'expired'; order: Order }
  | { kind: 'underpaid'; order: Order };

/** The code of the invite link this browser came from; read and cleared here, set by captureReferral(). */
function storedReferral(): string | null {
  try {
    return parseReferralCode(localStorage.getItem(REFERRAL_KEY));
  } catch {
    return null;
  }
}

function forgetReferral() {
  try {
    localStorage.removeItem(REFERRAL_KEY);
  } catch {
    // storage blocked: nothing was stored either
  }
}

/** On a phone the code cannot be scanned off its own screen: hand the picture to the share sheet (Photos, banking app), or download it. */
async function saveQr(order: Order) {
  try {
    const blob = await (await fetch(order.qrUrl)).blob();
    const file = new File([blob], `${order.orderCode}.png`, { type: 'image/png' });
    if (blob.type === 'image/png' && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return; // closed the share sheet
  }
  window.location.assign(`${order.qrUrl}&download=true`); // sent as an attachment: the page stays
}

const POLL_VISIBLE_MS = 3000;
const POLL_HIDDEN_MS = 15000;

/** One line of the transfer details: label left, value right, a quiet copy button. */
function DetailRow({
  label,
  value,
  copyValue,
  note = false,
}: {
  label: string;
  value: string;
  copyValue?: string;
  note?: boolean;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyValue ?? value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked: the value stays selectable
    }
  };
  return (
    <div className={`flex items-center gap-3 px-3.5 ${note ? 'flex-wrap gap-y-1 bg-ink/[0.08] py-3 sm:flex-nowrap' : 'py-2.5'}`}>
      <dt className={`shrink-0 whitespace-nowrap text-xs ${note ? 'w-full font-semibold text-ink sm:w-auto' : 'text-fg-3'}`}>{label}</dt>
      <dd
        className={`min-w-0 flex-1 select-all tabular-nums ${
          note ? 'break-all font-mono text-lg font-bold tracking-wider text-fg sm:text-right sm:text-base' : 'truncate text-right text-sm font-semibold text-fg'
        }`}
      >
        {value}
      </dd>
      <button
        type="button"
        onClick={copy}
        aria-label={`${t('Copy')} ${label}`}
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors ${
          note ? 'bg-ink text-on-ink hover:bg-ink-strong' : 'text-fg-3 hover:bg-fg/[0.06] hover:text-fg'
        }`}
      >
        {/* Same box for both icons, so the row never shifts when "copied" shows. */}
        {copied ? <Check size={14} className={note ? '' : 'text-win'} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      </button>
    </div>
  );
}

function useCountdown(until: string | null): { text: string; left: number } {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!until) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [until]);
  if (!until) return { text: '', left: 0 };
  const left = Math.max(0, Math.floor((Date.parse(until) - now) / 1000));
  return { text: `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`, left };
}

/** Bank-transfer checkout: VietQR code, the transfer details, and live status until paid. */
export default function CheckoutDialog({ plan, onClose }: { plan: PlanId; onClose: () => void }) {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const userId = user?.id;
  const [phase, setPhase] = React.useState<Phase>({ kind: 'loading' });
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const [promoDraft, setPromoDraft] = React.useState('');
  const [promoBusy, setPromoBusy] = React.useState(false);
  const [promoError, setPromoError] = React.useState<string | null>(null);

  const promoMessage = (code: unknown): string => {
    switch (code) {
      case 'promo_not_found':
      case 'promo_invalid':
        return t('This code does not exist.');
      case 'promo_inactive':
        return t('This code is no longer active.');
      case 'promo_expired':
        return t('This code has expired.');
      case 'promo_used_up':
        return t('This code has been used up.');
      case 'promo_already_used':
        return t('You have already used this code.');
      case 'promo_own_code':
        return t('This is your own invite code. Share it with a friend.');
      case 'promo_first_purchase_only':
        return t('An invite code is for the first purchase only.');
      default:
        return t('Could not apply the code. Try again in a moment.');
    }
  };

  /** Applies a code: the server makes a new order at the discounted price (the old QR stops being valid). */
  const applyPromo = async (code: string | null) => {
    setPromoBusy(true);
    setPromoError(null);
    try {
      const res = await fetch('/api/payments/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, promoCode: code }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        setPhase({ kind: 'open', order: json.data as Order });
        if (code) setPromoDraft('');
      } else setPromoError(promoMessage(json?.error));
    } catch {
      setPromoError(promoMessage(null));
    } finally {
      setPromoBusy(false);
    }
  };

  const start = React.useCallback(async () => {
    setPhase({ kind: 'loading' });
    const order = (promoCode: string | null) =>
      fetch('/api/payments/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, promoCode }),
      });
    try {
      const invite = storedReferral();
      let res = await order(invite);
      let json = await res.json().catch(() => null);
      // The invite does not apply to this account (own link, not a first purchase): pay the normal price.
      if (invite && typeof json?.error === 'string' && json.error.startsWith('promo_')) {
        forgetReferral();
        res = await order(null);
        json = await res.json().catch(() => null);
      }
      if (res.ok && json?.data) setPhase({ kind: 'open', order: json.data as Order });
      else if (res.status === 503) setPhase({ kind: 'error', message: t('Payments are not open yet. Every feature is free for now.') });
      else if (res.status === 401) setPhase({ kind: 'error', message: t('Sign in to buy Premium.') });
      else setPhase({ kind: 'error', message: t('Could not create the payment. Try again in a moment.') });
    } catch {
      setPhase({ kind: 'error', message: t('Could not create the payment. Try again in a moment.') });
    }
  }, [plan, t]);

  React.useEffect(() => {
    void start();
  }, [start]);

  // Poll the order every 3 s while the dialog is open (every 15 s in a hidden tab).
  const openOrder = phase.kind === 'open' ? phase.order : null;
  React.useEffect(() => {
    if (!openOrder) return;
    let stopped = false;
    let timer: number | undefined;
    const tick = async () => {
      try {
        const res = await fetch(`/api/payments/orders/${encodeURIComponent(openOrder.orderCode)}`, { cache: 'no-store' });
        const json = await res.json().catch(() => null);
        const status = json?.data?.status;
        if (stopped) return;
        if (status === 'paid') {
          setPhase({ kind: 'paid', order: openOrder });
          forgetReferral();
          notifyPlanChanged();
          return;
        }
        if (status === 'expired' || status === 'underpaid') {
          setPhase({ kind: status, order: openOrder });
          return;
        }
      } catch {
        // offline for a moment: keep polling
      }
      if (!stopped) timer = window.setTimeout(tick, document.hidden ? POLL_HIDDEN_MS : POLL_VISIBLE_MS);
    };
    timer = window.setTimeout(tick, POLL_VISIBLE_MS);
    const onVisible = () => {
      if (!document.hidden && !stopped) {
        window.clearTimeout(timer);
        timer = window.setTimeout(tick, 200);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [openOrder]);

  React.useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Remembered from the first QR code until paid, for UnpaidOrderNotice.
  const kind = phase.kind;
  React.useEffect(() => {
    try {
      if (kind === 'open' && userId) localStorage.setItem(UNPAID_KEY, unpaidOrderValue(userId, plan, Date.now()));
      else if (kind === 'paid' || kind === 'underpaid') localStorage.removeItem(UNPAID_KEY);
    } catch {
      // storage blocked: no reminder on this device
    }
  }, [kind, userId, plan]);

  const perks = [t('Unlimited repertoire lines'), t('Up to 10 linked game accounts'), t('Unlimited scouting'), t('Stockfish review for every game')];
  const countdown = useCountdown(openOrder?.expiresAt ?? null);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto sm:items-center bg-scrim p-4 backdrop-blur-sm"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="checkout-title" className="relative w-full max-w-[48rem] overflow-hidden rounded-2xl border border-line bg-surface text-fg shadow-2xl">
        <div className="flex items-start gap-3 border-b border-line px-5 py-4 sm:gap-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-fg-2">{t('Pay by bank transfer')}</p>
            <h2 id="checkout-title" className="mt-0.5 font-narrow text-lg font-bold text-fg sm:text-xl">
              {'order' in phase ? t(phase.order.planName) : t('Premium')}
            </h2>
          </div>
          {'order' in phase && (
            <div className="shrink-0 pt-1.5 text-right">
              {/* Same height with or without a code: the struck price line is always there. */}
              <p className="h-4 text-xs tabular-nums text-fg-3">
                {phase.order.promoCode && phase.order.listAmount ? <s>{formatVnd(locale, phase.order.listAmount)}</s> : null}
              </p>
              <p className="font-narrow text-xl font-bold leading-none text-ink tabular-nums sm:text-2xl">{formatVnd(locale, phase.order.amount)}</p>
            </div>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="-mr-2 shrink-0 rounded-lg p-1.5 text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
            aria-label={t('Close')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* A fixed minimum height keeps the dialog from jumping between loading, open and done. */}
        <div className="min-h-[22rem] px-5 py-6 sm:px-6">
          {phase.kind === 'loading' && (
            <div className="flex h-[20rem] items-center justify-center text-fg-2" role="status">
              <Loader2 size={22} className="animate-spin" aria-hidden="true" />
              <span className="sr-only">{t('Loading…')}</span>
            </div>
          )}

          {phase.kind === 'error' && (
            <div className="flex h-[20rem] flex-col items-center justify-center gap-3 text-center" role="alert">
              <AlertTriangle size={28} className="text-warn" aria-hidden="true" />
              <p className="max-w-sm text-sm text-fg-2">{phase.message}</p>
            </div>
          )}

          {phase.kind === 'open' && (
            <div className="grid gap-6 sm:grid-cols-[18.5rem_minmax(0,1fr)] sm:items-center sm:gap-7">
              {/* Left: the QR and how long it stays valid. Right: discount code, then manual transfer details. */}
              <div className="flex flex-col items-center justify-center gap-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-fg">
                  <ScanLine size={14} className="text-fg-3" aria-hidden="true" />
                  {t('Scan the QR code with your banking app')}
                </p>
                {/* QR codes need a light, quiet background to scan in both themes. */}
                <div className="w-full max-w-[296px] overflow-hidden rounded-2xl bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={phase.order.qrUrl} alt={t('VietQR code for this payment')} width={280} height={280} className="block aspect-square h-auto w-full" />
                </div>
                <div className="w-full max-w-[296px] sm:hidden">
                  <button
                    type="button"
                    data-cta="checkout-save-qr"
                    onClick={() => void saveQr(phase.order)}
                    className="btn-primary flex h-11 w-full items-center justify-center gap-2 text-sm"
                  >
                    <Download size={16} aria-hidden="true" />
                    {t('Save the QR code')}
                  </button>
                  <p className="mt-2 text-center text-xs text-fg-2">{t('Paying on this phone? Save the code, then choose the picture in your banking app\'s QR scanner.')}</p>
                </div>
                <p className="text-center text-2xs leading-relaxed text-fg-3">{t('The amount and transfer note fill in by themselves.')}</p>
                <p
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                    countdown.left < 300 ? 'bg-warn/15 text-warn' : 'bg-fg/[0.06] text-fg-2'
                  }`}
                  aria-live="off"
                >
                  <Clock size={13} aria-hidden="true" />
                  {t('Code valid for {time}', { time: countdown.text })}
                </p>
              </div>

              <div className="flex min-w-0 flex-col gap-4">
                <section aria-labelledby="perks-label">
                  <p id="perks-label" className="mb-1.5 text-xs font-semibold text-fg">{t('What you get as soon as you pay')}</p>
                  <ul className="grid gap-1 text-xs text-fg-2">
                    {perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-2">
                        <Check size={13} className="shrink-0 text-win" aria-hidden="true" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                </section>

                {/* Discount code: always visible, applied before paying. Fixed height in every state. */}
                <section aria-labelledby="promo-label">
                  <p id="promo-label" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-fg">
                    <Tag size={13} className="text-fg-3" aria-hidden="true" />
                    {t('Discount code')}
                  </p>
                  {phase.order.promoCode ? (
                    <div className="flex h-10 items-center justify-between gap-2 rounded-xl border border-win/40 bg-win/[0.08] px-3">
                      <span className="flex min-w-0 items-center gap-2 text-sm">
                        <Check size={14} className="shrink-0 text-win" aria-hidden="true" />
                        <span className="truncate font-mono font-semibold tracking-wide text-fg">{phase.order.promoCode}</span>
                        {phase.order.listAmount ? (
                          <span className="shrink-0 text-xs font-semibold tabular-nums text-win">
                            −{formatVnd(locale, phase.order.listAmount - phase.order.amount)}
                          </span>
                        ) : null}
                      </span>
                      <button type="button" disabled={promoBusy} onClick={() => applyPromo(null)} className="shrink-0 text-xs text-fg-2 underline-offset-2 hover:text-fg hover:underline disabled:opacity-50">
                        {t('Remove code')}
                      </button>
                    </div>
                  ) : (
                    <form
                      className="flex h-10 gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (promoDraft.trim()) void applyPromo(promoDraft.trim());
                      }}
                    >
                      <input
                        value={promoDraft}
                        onChange={(e) => {
                          setPromoDraft(e.target.value.toUpperCase());
                          setPromoError(null);
                        }}
                        maxLength={24}
                        placeholder={t('Enter a code if you have one')}
                        aria-label={t('Discount code')}
                        aria-invalid={!!promoError}
                        className={`min-w-0 flex-1 rounded-xl border bg-canvas px-3 font-mono text-sm uppercase tracking-wide text-fg outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-fg-3 focus:border-ink ${promoError ? 'border-loss' : 'border-line'}`}
                      />
                      <button type="submit" disabled={promoBusy || !promoDraft.trim()} className="inline-flex w-24 shrink-0 items-center justify-center rounded-xl bg-ink text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:opacity-40">
                        {promoBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : t('Apply')}
                      </button>
                    </form>
                  )}
                  <p className={`mt-1 h-4 text-2xs ${promoError ? 'text-loss' : 'text-fg-3'}`} role={promoError ? 'alert' : undefined}>
                    {promoError ?? ''}
                  </p>
                </section>

                <section aria-labelledby="manual-label">
                  <p id="manual-label" className="mb-1.5 text-xs font-semibold text-fg">{t('Or transfer by hand with these details')}</p>
                  <dl className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                    <DetailRow label={t('Bank')} value={phase.order.bankInfo.bankName} />
                    <DetailRow label={t('Account number')} value={phase.order.bankInfo.accountNo} />
                    <DetailRow label={t('Account holder')} value={phase.order.bankInfo.accountName} />
                    <DetailRow label={t('Amount')} value={formatVnd(locale, phase.order.bankInfo.amount)} copyValue={String(phase.order.bankInfo.amount)} />
                    <DetailRow label={t('Transfer note')} value={phase.order.bankInfo.content} note />
                  </dl>
                  <p className="mt-1.5 text-2xs text-fg-3">{t('Keep the transfer note exactly as shown so Premium turns on by itself.')}</p>
                </section>

                <p className="mt-auto flex items-center gap-2 rounded-xl bg-fg/[0.04] px-3 py-2.5 text-xs text-fg-2" role="status">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-ink" />
                  </span>
                  {t('Waiting for your transfer. Premium turns on as soon as it arrives.')}
                </p>
              </div>
            </div>
          )}

          {phase.kind === 'paid' && (
            <div className="mx-auto flex max-w-md flex-col items-center py-2 text-center" role="status">
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-win/12 ring-1 ring-win/40" aria-hidden="true">
                <Crown size={28} className="text-win" />
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-win text-surface ring-4 ring-surface">
                  <Check size={14} strokeWidth={3} />
                </span>
              </span>
              <h3 className="mt-4 font-narrow text-2xl font-bold text-fg">{t('Premium is on')}</h3>
              <p className="mt-1 text-sm text-fg-2">{t('Payment received. Thank you for supporting Chess Compass.')}</p>

              <dl className="mt-5 w-full divide-y divide-line overflow-hidden rounded-xl border border-line text-sm">
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <dt className="text-fg-3">{t('Package')}</dt>
                  <dd className="font-semibold text-fg">{t(phase.order.planName)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <dt className="text-fg-3">{t('Amount')}</dt>
                  <dd className="font-semibold text-fg tabular-nums">{formatVnd(locale, phase.order.amount)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <dt className="text-fg-3">{t('Order code')}</dt>
                  <dd className="font-mono text-xs font-semibold tracking-wide text-fg">{phase.order.orderCode}</dd>
                </div>
              </dl>

              <ul className="mt-4 grid w-full grid-cols-1 gap-2 text-left text-xs text-fg-2 sm:grid-cols-2">
                {perks.map((perk) => (
                  <li key={perk} className="flex items-center gap-2 rounded-lg bg-fg/[0.04] px-3 py-2">
                    <Check size={13} className="shrink-0 text-win" aria-hidden="true" />
                    {perk}
                  </li>
                ))}
              </ul>

              <a href="/settings#billing" className="mt-4 flex w-full items-center gap-3 rounded-xl border border-line px-4 py-3 text-left text-sm text-fg transition-colors hover:border-ink">
                <Gift size={18} className="shrink-0 text-ink" aria-hidden="true" />
                <span className="min-w-0 flex-1">{t('Invite a friend and get {n} more days when they pay', { n: GIFT_DAYS })}</span>
                <ArrowRight size={15} className="shrink-0 text-fg-2" aria-hidden="true" />
              </a>

              <div className="mt-6 flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-line-strong px-5 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-ink"
                >
                  {t('Close')}
                </button>
                <a
                  href="/repertoire"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong"
                >
                  {t('Open my repertoires')}
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          {phase.kind === 'expired' && (
            <div className="flex h-[20rem] flex-col items-center justify-center gap-3 text-center" role="status">
              <Clock size={28} className="text-fg-2" aria-hidden="true" />
              <p className="max-w-sm text-sm text-fg-2">{t('This code has expired. If you already paid, Premium still turns on when the transfer arrives.')}</p>
              <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong">
                <RefreshCw size={15} aria-hidden="true" />
                {t('Get a new code')}
              </button>
            </div>
          )}

          {phase.kind === 'underpaid' && (
            <div className="flex h-[20rem] flex-col items-center justify-center gap-3 text-center" role="alert">
              <AlertTriangle size={28} className="text-warn" aria-hidden="true" />
              <p className="max-w-sm text-sm text-fg-2">
                {t('The amount received is less than the price. Send us feedback with your order code and we will sort it out.')}
              </p>
              <p className="rounded-lg border border-line px-3 py-1.5 font-semibold tracking-wide tabular-nums">{phase.order.orderCode}</p>
            </div>
          )}
        </div>
        <p className="flex items-center justify-center gap-1.5 border-t border-line bg-sunken/40 px-6 py-2.5 text-2xs text-fg-3">
          <ShieldCheck size={12} aria-hidden="true" />
          {t('Confirmed by SePay from the bank statement · no automatic renewal')}
        </p>
      </div>
    </div>
  );
}
