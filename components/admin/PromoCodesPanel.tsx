'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import type { PromoCodeView } from '@/lib/billing/promoCodes';

/** Admin: create discount codes (percent off), switch them off, and see how often they were paid with. */
export default function PromoCodesPanel() {
  const { t, tag } = useI18n();
  const [items, setItems] = React.useState<PromoCodeView[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [form, setForm] = React.useState({ code: '', percent: '20', maxUses: '', expiresAt: '', note: '' });

  const errorText = (code: unknown) =>
    code === 'migration_missing'
      ? t('The promo code table is missing. Apply migration 0005_promo_codes.sql with wrangler d1 migrations apply chess-compass-db.')
      : code === 'invalid_duplicate'
        ? t('A code with this name already exists.')
        : code === 'invalid_code'
          ? t('Code: 3–24 letters or digits.')
          : code === 'invalid_percent'
            ? t('Percent: a whole number from 1 to 95.')
            : code === 'invalid_maxUses'
              ? t('Uses: a whole number from 1, or empty for no limit.')
              : t('Something went wrong. Try again.');

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/admin/promo-codes', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (res.ok) setItems(json.data as PromoCodeView[]);
      else setError(errorText(json?.error));
    } catch {
      setError(errorText(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  React.useEffect(() => void load(), [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/promo-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: form.code,
          percent: Number(form.percent),
          maxUses: form.maxUses ? Number(form.maxUses) : null,
          // End of the chosen day, Vietnam time.
          expiresAt: form.expiresAt ? `${form.expiresAt}T23:59:59+07:00` : null,
          note: form.note,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setForm({ code: '', percent: form.percent, maxUses: '', expiresAt: '', note: '' });
        await load();
      } else setError(errorText(json?.error));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (c: PromoCodeView) => {
    const res = await fetch('/api/admin/promo-codes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: c.code, active: !c.active }),
    });
    if (res.ok) setItems((list) => list?.map((x) => (x.code === c.code ? { ...x, active: !c.active } : x)) ?? null);
  };

  const fmt = new Intl.DateTimeFormat(tag, { timeZone: 'Asia/Ho_Chi_Minh', day: 'numeric', month: 'short', year: 'numeric' });
  const input = 'h-9 rounded-lg border border-line-strong bg-canvas px-2.5 text-sm text-fg outline-none focus:border-ink';

  return (
    <div className="space-y-4">
      <form onSubmit={create} className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.2fr)_6rem_7rem_10rem_minmax(0,1.5fr)_auto]">
        <input className={`${input} font-mono uppercase`} placeholder={t('Code, e.g. GIAM30')} aria-label={t('Code')} value={form.code} maxLength={24} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
        <label className="relative">
          <input className={`${input} w-full pr-7 tabular-nums`} type="number" min={1} max={95} aria-label={t('Percent off')} value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} required />
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-fg-3">%</span>
        </label>
        <input className={`${input} tabular-nums`} type="number" min={1} placeholder={t('Uses (any)')} aria-label={t('Maximum paid uses')} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} />
        <input className={input} type="date" aria-label={t('Last day')} value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
        <input className={`${input} col-span-2 sm:col-span-1`} placeholder={t('Note (only you see it)')} aria-label={t('Note')} value={form.note} maxLength={200} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <button type="submit" disabled={busy} className="col-span-2 h-9 rounded-lg bg-ink px-4 text-sm font-semibold text-on-ink disabled:opacity-50 sm:col-span-1">
          {t('Create code')}
        </button>
      </form>
      {error && <p className="text-xs text-loss" role="alert">{error}</p>}

      {items === null ? null : items.length === 0 ? (
        <p className="text-xs text-fg-3">{t('No discount codes yet.')}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead className="bg-sunken/50 text-left text-xs text-fg-3">
              <tr>
                <th className="px-3 py-2 font-medium">{t('Code')}</th>
                <th className="px-3 py-2 text-right font-medium">{t('Discount')}</th>
                <th className="px-3 py-2 text-right font-medium">{t('Paid uses')}</th>
                <th className="px-3 py-2 font-medium">{t('Last day')}</th>
                <th className="px-3 py-2 font-medium">{t('Note')}</th>
                <th className="px-3 py-2 text-right font-medium">{t('Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((c) => {
                const expired = c.expiresAt !== null && Date.parse(c.expiresAt) <= Date.now();
                return (
                  <tr key={c.code} className={c.active && !expired ? '' : 'text-fg-3'}>
                    <td className="px-3 py-2 font-mono font-semibold tracking-wide">{c.code}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{c.percent}%</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {c.uses}
                      {c.maxUses !== null && <span className="text-fg-3"> / {c.maxUses}</span>}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{c.expiresAt ? fmt.format(new Date(c.expiresAt)) : '—'}</td>
                    <td className="max-w-[16rem] truncate px-3 py-2 text-fg-2">{c.note ?? ''}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggle(c)}
                        className={`rounded-md border px-2 py-1 text-xs font-semibold ${c.active ? 'border-win/40 text-win hover:bg-win/10' : 'border-line-strong text-fg-3 hover:text-fg'}`}
                      >
                        {expired ? t('Expired') : c.active ? t('Active') : t('Switched off')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
