'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { MagnifyingGlass, CaretUp, CaretDown, PencilSimple, X } from '@phosphor-icons/react';
import type { AdminDirectoryUser, AdminUserStatus } from '@/lib/admin/metrics';
import type { AdminCustomer } from '@/lib/admin/customers';
import { PLAN_META, USAGE_META } from '@/lib/admin/status';
import { formatActiveDuration, type AdminPlanStatus } from '@/lib/admin/presence';
import { STATUS_META, STATUS_ORDER } from '@/lib/admin/status';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk, type Translator } from '@/lib/i18n';

const DAY_MS = 86_400_000;


type Row = AdminDirectoryUser & {
  plan: AdminPlanStatus;
  premiumExpiresAt: number | null;
  paidTotal: number;
  lastSeen: number;
  online: boolean;
  visitDays14: number;
  activeMinutes30: number;
  totalActiveSeconds: number;
  totalActiveMinutes: number;
  totalVisitDays: number;
  usage: AdminCustomer['usage'];
};

type SortKey = 'lastSeen' | 'createdAt' | 'paidTotal' | 'visitDays14' | 'activeMinutes30' | 'totalActiveSeconds' | 'repertoires' | 'moves' | 'reviews';

const COLUMNS: Array<{ key: SortKey; label: string; numeric: boolean }> = [
  { key: 'createdAt', label: tk('Joined'), numeric: false },
  { key: 'lastSeen', label: tk('Last seen'), numeric: false },
  { key: 'visitDays14', label: tk('Days (14d)'), numeric: true },
  { key: 'activeMinutes30', label: tk('Minutes (30d)'), numeric: true },
  { key: 'totalActiveSeconds', label: tk('Total time'), numeric: true },
  { key: 'paidTotal', label: tk('Paid'), numeric: true },
  { key: 'repertoires', label: tk('Reps'), numeric: true },
  { key: 'moves', label: tk('Moves'), numeric: true },
  { key: 'reviews', label: tk('Reviews'), numeric: true },
];

const vnd = new Intl.NumberFormat('vi-VN');

function seenLabel(ms: number, now: number, t: Translator, dateFmt: Intl.DateTimeFormat): string {
  if (!ms || ms <= 0) return '—';
  const min = Math.floor((now - ms) / 60_000);
  if (min < 1) return t('just now');
  if (min < 60) return t('{n} min ago', { n: min });
  const h = Math.floor(min / 60);
  if (h < 24) return t('{n} h ago', { n: h });
  return relative(ms, now, t, dateFmt);
}

function relative(ms: number, now: number, t: Translator, dateFmt: Intl.DateTimeFormat): string {
  if (!ms || ms <= 0) return '—';
  const days = Math.floor((now - ms) / DAY_MS);
  if (days <= 0) return t('today');
  if (days === 1) return t('yesterday');
  if (days < 30) return t('{n}d ago', { n: days });
  return dateFmt.format(new Date(ms));
}

export default function UserDirectory({
  users: base,
  customers,
  now,
}: {
  users: AdminDirectoryUser[];
  customers?: Record<string, AdminCustomer>;
  now: number;
}) {
  const router = useRouter();
  const { t, tag } = useI18n();
  const dateFmt = React.useMemo(
    () => new Intl.DateTimeFormat(tag, { timeZone: 'Asia/Ho_Chi_Minh', day: 'numeric', month: 'short', year: 'numeric' }),
    [tag]
  );
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState<AdminUserStatus | 'all' | 'inactive'>('all');
  const [plan, setPlan] = React.useState<'all' | 'paying' | AdminPlanStatus>('all');
  const [sort, setSort] = React.useState<{ key: SortKey; desc: boolean }>({ key: 'lastSeen', desc: true });
  const [planOverrides, setPlanOverrides] = React.useState<Record<string, { plan: AdminPlanStatus; premiumExpiresAt: number | null }>>({});
  const [editingUser, setEditingUser] = React.useState<Row | null>(null);

  const users: Row[] = React.useMemo(
    () =>
      base.map((u) => {
        const c = customers?.[u.id];
        const ov = planOverrides[u.id];
        return {
          ...u,
          plan: ov ? ov.plan : (c?.plan ?? 'free'),
          premiumExpiresAt: ov ? ov.premiumExpiresAt : (c?.premiumExpiresAt ?? null),
          paidTotal: c?.paidTotal ?? 0,
          lastSeen: Math.max(u.lastActive, c?.lastSeenAt ?? 0),
          online: c?.online ?? false,
          visitDays14: c?.visitDays14 ?? 0,
          activeMinutes30: c?.activeMinutes30 ?? 0,
          totalActiveSeconds: c?.totalActiveSeconds ?? 0,
          totalActiveMinutes: c?.totalActiveMinutes ?? 0,
          totalVisitDays: c?.totalVisitDays ?? 0,
          usage: c?.usage ?? 'idle',
        };
      }),
    [base, customers, planOverrides]
  );

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => {
        if (status === 'inactive') return !u.activated;
        if (status !== 'all' && u.status !== status) return false;
        return true;
      })
      .filter((u) => plan === 'all' || (plan === 'paying' ? u.plan === 'premium' || u.plan === 'lifetime' : u.plan === plan))
      .filter((u) => !q || u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q))
      .sort((a, b) => (sort.desc ? b[sort.key] - a[sort.key] : a[sort.key] - b[sort.key]));
  }, [users, query, status, plan, sort]);

  const maxReviews = Math.max(1, ...users.map((u) => u.reviews));
  const notActivated = users.filter((u) => !u.activated).length;

  const filters: Array<{ id: typeof status; label: string; count: number }> = [
    { id: 'all', label: t('All'), count: users.length },
    ...STATUS_ORDER.map((s) => ({
      id: s,
      label: t(STATUS_META[s].label),
      count: users.filter((u) => u.status === s).length,
    })),
    { id: 'inactive', label: t('No repertoire'), count: notActivated },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-w-[200px] flex-1 items-center sm:max-w-xs">
          <MagnifyingGlass size={14} className="pointer-events-none absolute left-2.5 text-fg-3" aria-hidden="true" />
          <span className="sr-only">{t('Search users')}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search name or email')}
            className="h-8 w-full rounded-lg border border-line-strong bg-canvas pl-8 pr-2.5 text-xs text-fg placeholder:text-fg-3 focus:border-ink focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-1" role="group" aria-label={t('Filter by status')}>
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={status === f.id}
              onClick={() => setStatus(f.id)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                status === f.id
                  ? 'border-ink bg-ink/10 text-ink'
                  : 'border-line-strong text-fg-2 hover:border-fg-3 hover:text-fg'
              }`}
            >
              {f.id in STATUS_META && (
                <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${STATUS_META[f.id as AdminUserStatus].dot}`} />
              )}
              {f.label}
              <span className="tabular-nums text-fg-3">{f.count}</span>
            </button>
          ))}
        </div>
        <label className="ml-auto inline-flex items-center gap-2 text-xs text-fg-2">
          {t('Subscription')}
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value as typeof plan)}
            className="h-8 rounded-lg border border-line-strong bg-canvas px-2 text-xs text-fg focus:border-ink focus:outline-none"
          >
            <option value="all">{t('All')}</option>
            <option value="paying">{t('Paying')}</option>
            {(['premium', 'lifetime', 'expired', 'free'] as const).map((p) => (
              <option key={p} value={p}>
                {t(PLAN_META[p].label)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="max-h-[640px] overflow-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-left text-xs tabular-nums">
          <thead className="sticky top-0 z-10 bg-sunken">
            <tr className="border-b border-line-strong text-fg-2">
              <th className="py-2 pl-3 pr-3 font-semibold">{t('User')}</th>
              <th className="py-2 px-3 font-semibold">{t('Subscription')}</th>
              <th className="py-2 px-3 font-semibold">{t('Activity level')}</th>
              {COLUMNS.map((c) => {
                const active = sort.key === c.key;
                return (
                  <th key={c.key} className={`py-2 px-3 font-semibold ${c.numeric ? 'text-right' : ''}`} aria-sort={active ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
                    <button
                      type="button"
                      onClick={() => setSort((s) => ({ key: c.key, desc: s.key === c.key ? !s.desc : true }))}
                      className={`inline-flex items-center gap-0.5 whitespace-nowrap hover:text-fg ${active ? 'text-fg' : ''}`}
                    >
                      {t(c.label)}
                      {active && (sort.desc ? <CaretDown size={10} weight="bold" /> : <CaretUp size={10} weight="bold" />)}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length + 3} className="p-6 text-center text-fg-3">
                  {t('No users match this filter.')}
                </td>
              </tr>
            ) : (
              rows.map((u) => {
                const meta = STATUS_META[u.status];
                const pm = PLAN_META[u.plan];
                const um = USAGE_META[u.usage];
                return (
                  <tr key={u.id} className="hover:bg-sunken/60">
                    <td className="max-w-[240px] py-2 pl-3 pr-3">
                      <p className="flex items-center gap-1.5 truncate font-semibold text-fg">
                        <span className="truncate">{u.name || t('Unnamed')}</span>
                      </p>
                      <p className="truncate text-2xs text-fg-3">{u.email}</p>
                    </td>
                    <td className="whitespace-nowrap py-2 px-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`inline-flex rounded-md px-1.5 py-0.5 text-2xs font-semibold ${pm.chip}`}>{t(pm.label)}</span>
                        <button
                          type="button"
                          onClick={() => setEditingUser(u)}
                          title={t('Edit plan')}
                          aria-label={t('Edit plan for {user}', { user: u.name || u.email })}
                          className="inline-flex h-5 w-5 items-center justify-center rounded border border-transparent text-fg-3 transition-colors hover:border-line-strong hover:bg-sunken hover:text-fg"
                        >
                          <PencilSimple size={12} aria-hidden="true" />
                        </button>
                      </div>
                      {u.plan === 'premium' && u.premiumExpiresAt && (
                        <p className="mt-0.5 text-2xs text-fg-3">{t('until {date}', { date: dateFmt.format(new Date(u.premiumExpiresAt)) })}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap py-2 px-3" title={t(meta.hint)}>
                      <span className="inline-flex items-center gap-1.5 text-fg-2">
                        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${um.dot}`} />
                        {t(um.label)}
                      </span>
                      <p className="mt-0.5 text-2xs text-fg-3">{t(meta.label)}</p>
                    </td>
                    <td className="whitespace-nowrap py-2 px-3 text-fg-2">{u.createdAt > 0 ? dateFmt.format(new Date(u.createdAt)) : '—'}</td>
                    <td className="whitespace-nowrap py-2 px-3 text-fg-2">{seenLabel(u.lastSeen, now, t, dateFmt)}</td>
                    <td className="py-2 px-3 text-right text-fg">{u.visitDays14}</td>
                    <td className="py-2 px-3 text-right text-fg">{u.activeMinutes30}</td>
                    <td
                      className="whitespace-nowrap py-2 px-3 text-right font-medium text-fg"
                      title={
                        u.totalVisitDays > 0
                          ? t('{minutes} min across {days} days', {
                              minutes: u.totalActiveMinutes,
                              days: u.totalVisitDays,
                            })
                          : undefined
                      }
                    >
                      {formatActiveDuration(u.totalActiveSeconds, t)}
                    </td>
                    <td className="whitespace-nowrap py-2 px-3 text-right text-fg">{u.paidTotal > 0 ? `${vnd.format(u.paidTotal)}đ` : '—'}</td>
                    <td className="py-2 px-3 text-right text-fg">{u.repertoires}</td>
                    <td className="py-2 px-3 text-right text-fg">{u.moves}</td>
                    <td className="py-2 pl-3 pr-3 text-right">
                      <span className="inline-flex items-center justify-end gap-2">
                        <span className="hidden h-1 w-12 overflow-hidden rounded-full bg-fg/8 md:block" aria-hidden="true">
                          <span className="block h-full rounded-full bg-ink" style={{ width: `${(u.reviews / maxReviews) * 100}%` }} />
                        </span>
                        <span className="font-semibold text-fg">{u.reviews}</span>
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <p className="text-2xs text-fg-3 tabular-nums">
        {t('Showing {n} of {total} users. Click a column header to sort.', { n: rows.length, total: users.length })}
      </p>
      {editingUser && (
        <EditPlanModal
          user={editingUser}
          dateFmt={dateFmt}
          onClose={() => setEditingUser(null)}
          onSaved={(nextPlan, nextExpiresAt) => {
            setPlanOverrides((prev) => ({
              ...prev,
              [editingUser.id]: { plan: nextPlan, premiumExpiresAt: nextExpiresAt },
            }));
            setEditingUser(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function toDateInputValue(ms: number | null): string {
  const target = ms && ms > Date.now() ? ms : Date.now() + 30 * DAY_MS;
  return new Date(target).toISOString().slice(0, 10);
}

function EditPlanModal({
  user,
  dateFmt,
  onClose,
  onSaved,
}: {
  user: Row;
  dateFmt: Intl.DateTimeFormat;
  onClose: () => void;
  onSaved: (plan: AdminPlanStatus, premiumExpiresAt: number | null) => void;
}) {
  const { t } = useI18n();
  const initialMode = user.plan === 'lifetime' ? 'lifetime' : user.plan === 'premium' ? 'days' : 'free';
  const [mode, setMode] = React.useState<'free' | 'days' | 'date' | 'lifetime'>(initialMode);
  const [days, setDays] = React.useState<string>('30');
  const [dateStr, setDateStr] = React.useState<string>(() => toDateInputValue(user.premiumExpiresAt));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const pm = PLAN_META[user.plan];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    let payload: Record<string, unknown> = { userId: user.id, mode };
    if (mode === 'days') {
      const n = Number(days);
      if (!Number.isFinite(n) || n <= 0 || n > 36_500) {
        setError(t('Enter a valid number of days (1–36500).'));
        return;
      }
      payload = { userId: user.id, mode: 'days', days: n };
    } else if (mode === 'date') {
      const parsed = Date.parse(`${dateStr}T23:59:59+07:00`);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setError(t('Choose a valid expiry date.'));
        return;
      }
      payload = { userId: user.id, mode: 'date', expiresAt: parsed };
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/users/plan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
        data?: { isPremium: boolean; isLifetime: boolean; premiumExpiresAt: number | null };
      } | null;

      if (!res.ok || !json?.success || !json.data) {
        setError(t('Failed to update plan.'));
        setSaving(false);
        return;
      }

      const d = json.data;
      const nextPlan: AdminPlanStatus = d.isLifetime
        ? 'lifetime'
        : d.isPremium
          ? 'premium'
          : d.premiumExpiresAt !== null
            ? 'expired'
            : 'free';
      onSaved(nextPlan, d.premiumExpiresAt);
    } catch {
      setError(t('Network error. Please try again.'));
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-plan-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-xl border border-line-strong bg-surface p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="edit-plan-title" className="text-sm font-bold text-fg">
              {t('Edit user plan')}
            </h2>
            <p className="mt-0.5 truncate text-xs font-medium text-fg-2">{user.name || t('Unnamed')}</p>
            <p className="truncate text-2xs text-fg-3">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={t('Close')}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-fg-3 hover:bg-sunken hover:text-fg"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-line bg-sunken px-3 py-2 text-xs">
          <span className="text-fg-2">{t('Current plan')}</span>
          <div className="text-right">
            <span className={`inline-flex rounded-md px-1.5 py-0.5 text-2xs font-semibold ${pm.chip}`}>{t(pm.label)}</span>
            {user.plan === 'premium' && user.premiumExpiresAt && (
              <p className="mt-0.5 text-2xs text-fg-3">{t('until {date}', { date: dateFmt.format(new Date(user.premiumExpiresAt)) })}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-fg-2">{t('Set plan to')}</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'free', label: t('Free') },
                { id: 'days', label: t('Premium (days)') },
                { id: 'date', label: t('Premium (until date)') },
                { id: 'lifetime', label: t('Lifetime') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`h-9 rounded-lg border px-3 text-left text-xs font-semibold transition-colors ${
                  mode === opt.id
                    ? 'border-ink bg-ink/12 text-fg'
                    : 'border-line-strong text-fg-2 hover:border-fg-3 hover:text-fg'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {mode === 'days' && (
          <div className="space-y-2 rounded-lg border border-line bg-sunken p-3">
            <div className="flex flex-wrap gap-1.5">
              {[7, 30, 90, 180, 365].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDays(String(preset))}
                  className={`rounded-md border px-2 py-1 text-2xs font-semibold tabular-nums transition-colors ${
                    days === String(preset)
                      ? 'border-ink bg-ink/15 text-ink'
                      : 'border-line-strong text-fg-2 hover:text-fg'
                  }`}
                >
                  {t('{n}d', { n: preset })}
                </button>
              ))}
            </div>
            <label className="block space-y-1 text-xs">
              <span className="text-fg-2">{t('Duration from today (days)')}</span>
              <input
                type="number"
                min={1}
                max={36500}
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 text-xs text-fg tabular-nums focus:border-ink focus:outline-none"
              />
            </label>
          </div>
        )}

        {mode === 'date' && (
          <div className="space-y-2 rounded-lg border border-line bg-sunken p-3">
            <label className="block space-y-1 text-xs">
              <span className="text-fg-2">{t('Expiry date (UTC+7 end of day)')}</span>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 text-xs text-fg tabular-nums focus:border-ink focus:outline-none"
              />
            </label>
          </div>
        )}

        {error && <p className="text-xs text-loss">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-9 rounded-lg border border-line-strong px-3.5 text-xs font-semibold text-fg-2 hover:text-fg"
          >
            {t('Cancel')}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-9 rounded-lg bg-ink px-4 text-xs font-semibold text-on-ink hover:opacity-90 disabled:opacity-50"
          >
            {saving ? t('Saving…') : t('Save plan')}
          </button>
        </div>
      </form>
    </div>
  );
}
