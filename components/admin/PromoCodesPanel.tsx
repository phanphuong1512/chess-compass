'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { formatVnd } from '@/lib/billing/format';
import { summarizePromoCodes, type PromoCodeView } from '@/lib/billing/promoCodes';

/** Admin: create discount codes (percent off), switch them off, and see how often they were applied and paid with. */
export default function PromoCodesPanel() {
  const { t, tag, locale } = useI18n();
  const [items, setItems] = React.useState<PromoCodeView[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [editingCode, setEditingCode] = React.useState<string | null>(null);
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

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = {
        ...(editingCode ? { originalCode: editingCode } : {}),
        code: form.code,
        percent: Number(form.percent),
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        // End of the chosen day, Vietnam time.
        expiresAt: form.expiresAt ? `${form.expiresAt}T23:59:59+07:00` : null,
        note: form.note,
      };
      const res = await fetch('/api/admin/promo-codes', {
        method: editingCode ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setEditingCode(null);
        setForm({ code: '', percent: form.percent, maxUses: '', expiresAt: '', note: '' });
        await load();
      } else setError(errorText(json?.error));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (c: PromoCodeView) => {
    setError(null);
    setEditingCode(c.code);
    const dateStr = c.expiresAt
      ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(c.expiresAt))
      : '';
    setForm({
      code: c.code,
      percent: String(c.percent),
      maxUses: c.maxUses !== null ? String(c.maxUses) : '',
      expiresAt: dateStr,
      note: c.note ?? '',
    });
  };

  const cancelEdit = () => {
    setError(null);
    setEditingCode(null);
    setForm({ code: '', percent: '20', maxUses: '', expiresAt: '', note: '' });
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
  const summary = React.useMemo(() => (items ? summarizePromoCodes(items) : null), [items]);

  return (
    <div className="space-y-4">
      {summary && (
        <div className="space-y-4">
          <div
            aria-label={t('Discount code summary')}
            className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4"
          >
            <div className="bg-sunken px-3.5 py-2.5">
              <p className="text-xs font-medium text-fg-2">{t('Total codes')}</p>
              <p className="mt-1 font-narrow text-2xl font-bold leading-none text-fg tabular-nums">{summary.totalCodes}</p>
              <p className="mt-1.5 text-2xs text-fg-3 tabular-nums">{t('{n} active', { n: summary.activeCodes })}</p>
            </div>
            <div className="bg-sunken px-3.5 py-2.5">
              <p className="text-xs font-medium text-fg-2">{t('Times applied')}</p>
              <p className="mt-1 font-narrow text-2xl font-bold leading-none text-fg tabular-nums">{summary.totalApplied}</p>
              <p className="mt-1.5 text-2xs text-fg-3 tabular-nums">{t('Across {n} codes', { n: summary.breakdown.length })}</p>
            </div>
            <div className="bg-sunken px-3.5 py-2.5">
              <p className="text-xs font-medium text-fg-2">{t('Paid uses')}</p>
              <p className="mt-1 font-narrow text-2xl font-bold leading-none text-fg tabular-nums">{summary.totalPaid}</p>
              <p className="mt-1.5 text-2xs text-fg-3 tabular-nums">
                {summary.totalApplied > 0 ? t('{pct}% conversion', { pct: summary.conversionPct }) : t('No applications yet')}
              </p>
            </div>
            <div className="bg-sunken px-3.5 py-2.5">
              <p className="text-xs font-medium text-fg-2">{t('Promo revenue')}</p>
              <p className="mt-1 font-narrow text-2xl font-bold leading-none text-fg tabular-nums">{formatVnd(locale, summary.totalRevenue)}</p>
              <p className="mt-1.5 text-2xs text-fg-3 tabular-nums">
                {t('Discounted {amount}', { amount: formatVnd(locale, summary.totalDiscountGiven) })}
              </p>
            </div>
          </div>

          {summary.breakdown.length > 0 && (
            <div className="rounded-lg border border-line bg-sunken/40 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-fg">{t('Usage by code')}</p>
                <p className="text-2xs text-fg-3 tabular-nums">
                  {t('Share of {n} applications · green = paid', { n: summary.totalApplied })}
                </p>
              </div>
              <ul className="space-y-2">
                {summary.breakdown.map((row) => {
                  const barWidth = Math.max(4, row.sharePct);
                  const paidWithinApplied = row.applied > 0 ? Math.round((row.uses / row.applied) * 100) : 0;
                  return (
                    <li key={row.code} className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-semibold tracking-wide text-fg">{row.code}</span>
                          <span className="rounded bg-fg/8 px-1.5 py-0.5 text-2xs font-medium tabular-nums text-fg-2">
                            -{row.percent}%
                          </span>
                          {row.note && <span className="truncate text-2xs text-fg-3">{row.note}</span>}
                        </span>
                        <span className="text-fg-2 tabular-nums">
                          <span className="font-semibold text-fg">{t('{n} applied', { n: row.applied })}</span>{' '}
                          <span className="text-fg-3">({row.sharePct}%)</span>
                          {' · '}
                          <span className={row.uses > 0 ? 'font-medium text-win' : 'text-fg-3'}>
                            {t('{n} paid', { n: row.uses })}
                          </span>
                          {row.revenue > 0 && (
                            <span className="text-fg-3"> · {formatVnd(locale, row.revenue)}</span>
                          )}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-fg/8">
                        <div
                          className="h-full overflow-hidden rounded-full bg-ink/45"
                          style={{ width: `${barWidth}%` }}
                          aria-label={t('{code}: {applied} applied ({pct}%)', { code: row.code, applied: row.applied, pct: row.sharePct })}
                        >
                          {paidWithinApplied > 0 && (
                            <div className="h-full bg-win" style={{ width: `${paidWithinApplied}%` }} />
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      <form onSubmit={submitForm} className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.2fr)_6rem_7rem_10rem_minmax(0,1.5fr)_auto]">
        <input className={`${input} font-mono uppercase`} placeholder={t('Code, e.g. GIAM30')} aria-label={t('Code')} value={form.code} maxLength={24} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
        <label className="relative">
          <input className={`${input} w-full pr-7 tabular-nums`} type="number" min={1} max={95} aria-label={t('Percent off')} value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} required />
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-fg-3">%</span>
        </label>
        <input className={`${input} tabular-nums`} type="number" min={1} placeholder={t('Uses (any)')} aria-label={t('Maximum paid uses')} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} />
        <input className={input} type="date" aria-label={t('Last day')} value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
        <input className={`${input} col-span-2 sm:col-span-1`} placeholder={t('Note (only you see it)')} aria-label={t('Note')} value={form.note} maxLength={200} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <div className="col-span-2 flex items-center gap-1.5 sm:col-span-1">
          <button type="submit" disabled={busy} className="h-9 flex-1 rounded-lg bg-ink px-4 text-sm font-semibold text-on-ink disabled:opacity-50 sm:flex-initial">
            {editingCode ? t('Save') : t('Create code')}
          </button>
          {editingCode && (
            <button type="button" onClick={cancelEdit} disabled={busy} className="h-9 rounded-lg border border-line-strong px-3 text-sm font-semibold text-fg-2 hover:text-fg disabled:opacity-50">
              {t('Cancel')}
            </button>
          )}
        </div>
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
                <th className="px-3 py-2 text-right font-medium">{t('Applied')}</th>
                <th className="px-3 py-2 text-right font-medium">{t('Paid uses')}</th>
                <th className="px-3 py-2 text-right font-medium">{t('Revenue')}</th>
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
                    <td className="px-3 py-2 text-right tabular-nums" title={t('{n} unique users', { n: c.uniqueUsers })}>
                      {c.applied}
                      {c.uniqueUsers > 0 && c.uniqueUsers !== c.applied && (
                        <span className="ml-1 text-2xs text-fg-3">({c.uniqueUsers})</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {c.uses}
                      {c.maxUses !== null && <span className="text-fg-3"> / {c.maxUses}</span>}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {c.revenue > 0 ? formatVnd(locale, c.revenue) : '—'}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{c.expiresAt ? fmt.format(new Date(c.expiresAt)) : '—'}</td>
                    <td className="max-w-[16rem] truncate px-3 py-2 text-fg-2">{c.note ?? ''}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="rounded-md border border-line-strong px-2 py-1 text-xs font-semibold text-fg-2 hover:text-fg"
                        >
                          {t('Edit')}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggle(c)}
                          className={`rounded-md border px-2 py-1 text-xs font-semibold ${c.active ? 'border-win/40 text-win hover:bg-win/10' : 'border-line-strong text-fg-3 hover:text-fg'}`}
                        >
                          {expired ? t('Expired') : c.active ? t('Active') : t('Switched off')}
                        </button>
                      </div>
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
