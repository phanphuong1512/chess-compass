'use client';

import React from 'react';
import { AlertTriangle, Check, CheckCircle2, Clock, Copy, Loader2, RefreshCw, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { formatVnd } from '@/lib/billing/format';
import { notifyPlanChanged } from '@/lib/billing/premiumEvents';
import type { PlanId } from '@/lib/billing/plans';

interface Order {
  orderCode: string;
  amount: number;
  planName: string;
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

const POLL_VISIBLE_MS = 3000;
const POLL_HIDDEN_MS = 15000;

function CopyRow({ label, value, copyValue, strong = false }: { label: string; value: string; copyValue?: string; strong?: boolean }) {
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
    <div className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${strong ? 'border-ink/50 bg-ink/10' : 'border-line'}`}>
      <div className="min-w-0 flex-1">
        <p className="text-2xs text-fg-3">{label}</p>
        <p className={`select-all truncate tabular-nums ${strong ? 'text-base font-bold tracking-wide text-fg' : 'text-sm font-semibold text-fg'}`}>{value}</p>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={`${t('Copy')} ${label}`}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
      >
        {/* Same box for both icons, so the row never shifts when "copied" shows. */}
        {copied ? <Check size={15} className="text-win" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      </button>
    </div>
  );
}

function useCountdown(until: string | null): string {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!until) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [until]);
  if (!until) return '';
  const left = Math.max(0, Math.floor((Date.parse(until) - now) / 1000));
  return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
}

/** Bank-transfer checkout: VietQR code, the transfer details, and live status until paid. */
export default function CheckoutDialog({ plan, onClose }: { plan: PlanId; onClose: () => void }) {
  const { t, locale } = useI18n();
  const [phase, setPhase] = React.useState<Phase>({ kind: 'loading' });
  const closeRef = React.useRef<HTMLButtonElement>(null);

  const start = React.useCallback(async () => {
    setPhase({ kind: 'loading' });
    try {
      const res = await fetch('/api/payments/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const json = await res.json().catch(() => null);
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

  const countdown = useCountdown(openOrder?.expiresAt ?? null);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-scrim p-4 backdrop-blur-sm"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="checkout-title" className="relative w-full max-w-2xl rounded-2xl border border-line bg-surface text-fg shadow-2xl">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
          aria-label={t('Close')}
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="border-b border-line px-6 pb-4 pt-5">
          <h2 id="checkout-title" className="text-lg font-bold">{t('Pay by bank transfer')}</h2>
          <p className="mt-0.5 text-sm text-fg-2">
            {'order' in phase ? `${t(phase.order.planName)} · ${formatVnd(locale, phase.order.amount)}` : t('Scan the QR code with your banking app.')}
          </p>
        </div>

        {/* A fixed minimum height keeps the dialog from jumping between loading, open and done. */}
        <div className="min-h-[22rem] px-6 py-5">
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
            <div className="grid gap-5 sm:grid-cols-[13.5rem_minmax(0,1fr)]">
              <div className="flex flex-col items-center gap-3">
                {/* QR codes need a light, quiet background to scan in both themes. */}
                <div className="rounded-xl bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={phase.order.qrUrl} alt={t('VietQR code for this payment')} width={196} height={196} className="block h-[196px] w-[196px]" />
                </div>
                <p className="flex items-center gap-1.5 text-xs text-fg-2 tabular-nums" aria-live="off">
                  <Clock size={13} aria-hidden="true" />
                  {t('Code valid for {time}', { time: countdown })}
                </p>
              </div>
              <div className="space-y-2">
                <CopyRow label={t('Bank')} value={phase.order.bankInfo.bankName} />
                <CopyRow label={t('Account number')} value={phase.order.bankInfo.accountNo} />
                <CopyRow label={t('Account holder')} value={phase.order.bankInfo.accountName} />
                <CopyRow label={t('Amount')} value={formatVnd(locale, phase.order.bankInfo.amount)} copyValue={String(phase.order.bankInfo.amount)} />
                <CopyRow label={t('Transfer note')} value={phase.order.bankInfo.content} strong />
                <p className="pt-1 text-xs text-fg-2">{t('Keep the transfer note exactly as shown so Premium turns on by itself.')}</p>
                <p className="flex items-center gap-2 text-xs text-fg-3" role="status">
                  <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                  {t('Waiting for your transfer…')}
                </p>
              </div>
            </div>
          )}

          {phase.kind === 'paid' && (
            <div className="flex h-[20rem] flex-col items-center justify-center gap-3 text-center" role="status">
              <CheckCircle2 size={36} className="text-win" aria-hidden="true" />
              <p className="text-base font-bold">{t('Payment received. Premium is on.')}</p>
              <button type="button" onClick={onClose} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong">
                {t('Done')}
              </button>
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
      </div>
    </div>
  );
}
