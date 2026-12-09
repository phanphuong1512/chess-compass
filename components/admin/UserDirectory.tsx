'use client';

import React from 'react';
import { MagnifyingGlass, CaretUp, CaretDown } from '@phosphor-icons/react';
import type { AdminDirectoryUser, AdminUserStatus } from '@/lib/admin/metrics';
import { STATUS_META, STATUS_ORDER } from '@/lib/admin/status';

const DATE_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const DAY_MS = 86_400_000;


type SortKey = 'lastActive' | 'createdAt' | 'activeDays30' | 'repertoires' | 'moves' | 'cards' | 'reviews' | 'deviations';

const COLUMNS: Array<{ key: SortKey; label: string; numeric: boolean }> = [
  { key: 'createdAt', label: 'Joined', numeric: false },
  { key: 'lastActive', label: 'Last active', numeric: false },
  { key: 'activeDays30', label: 'Days (30d)', numeric: true },
  { key: 'repertoires', label: 'Reps', numeric: true },
  { key: 'moves', label: 'Moves', numeric: true },
  { key: 'cards', label: 'Cards', numeric: true },
  { key: 'reviews', label: 'Reviews', numeric: true },
  { key: 'deviations', label: 'Devs', numeric: true },
];

function relative(ms: number, now: number): string {
  if (!ms || ms <= 0) return '—';
  const days = Math.floor((now - ms) / DAY_MS);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days}d ago`;
  return DATE_FMT.format(new Date(ms));
}

export default function UserDirectory({
  users,
  now,
}: {
  users: AdminDirectoryUser[];
  now: number;
}) {
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState<AdminUserStatus | 'all' | 'inactive'>('all');
  const [sort, setSort] = React.useState<{ key: SortKey; desc: boolean }>({ key: 'lastActive', desc: true });

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => {
        if (status === 'inactive') return !u.activated;
        if (status !== 'all' && u.status !== status) return false;
        return true;
      })
      .filter((u) => !q || u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q))
      .sort((a, b) => (sort.desc ? b[sort.key] - a[sort.key] : a[sort.key] - b[sort.key]));
  }, [users, query, status, sort]);

  const maxReviews = Math.max(1, ...users.map((u) => u.reviews));
  const notActivated = users.filter((u) => !u.activated).length;

  const filters: Array<{ id: typeof status; label: string; count: number }> = [
    { id: 'all', label: 'All', count: users.length },
    ...STATUS_ORDER.map((s) => ({
      id: s,
      label: STATUS_META[s].label,
      count: users.filter((u) => u.status === s).length,
    })),
    { id: 'inactive', label: 'No repertoire', count: notActivated },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-w-[200px] flex-1 items-center sm:max-w-xs">
          <MagnifyingGlass size={14} className="pointer-events-none absolute left-2.5 text-fg-3" aria-hidden="true" />
          <span className="sr-only">Search users</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or email"
            className="h-8 w-full rounded-lg border border-line-strong bg-canvas pl-8 pr-2.5 text-xs text-fg placeholder:text-fg-3 focus:border-ink focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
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
      </div>

      <div className="max-h-[560px] overflow-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-left text-xs tabular-nums">
          <thead className="sticky top-0 z-10 bg-sunken">
            <tr className="border-b border-line-strong text-fg-2">
              <th className="py-2 pl-3 pr-3 font-semibold">User</th>
              <th className="py-2 px-3 font-semibold">Status</th>
              {COLUMNS.map((c) => {
                const active = sort.key === c.key;
                return (
                  <th key={c.key} className={`py-2 px-3 font-semibold ${c.numeric ? 'text-right' : ''}`} aria-sort={active ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
                    <button
                      type="button"
                      onClick={() => setSort((s) => ({ key: c.key, desc: s.key === c.key ? !s.desc : true }))}
                      className={`inline-flex items-center gap-0.5 whitespace-nowrap hover:text-fg ${active ? 'text-fg' : ''}`}
                    >
                      {c.label}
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
                <td colSpan={COLUMNS.length + 2} className="p-6 text-center text-fg-3">
                  No users match this filter.
                </td>
              </tr>
            ) : (
              rows.map((u) => {
                const meta = STATUS_META[u.status];
                return (
                  <tr key={u.id} className="hover:bg-sunken/60">
                    <td className="max-w-[240px] py-2 pl-3 pr-3">
                      <p className="truncate font-semibold text-fg">{u.name || 'Unnamed'}</p>
                      <p className="truncate text-2xs text-fg-3">{u.email}</p>
                    </td>
                    <td className="whitespace-nowrap py-2 px-3" title={meta.hint}>
                      <span className="inline-flex items-center gap-1.5 text-fg-2">
                        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                        {!u.activated && <span className="rounded border border-line-strong px-1 text-2xs text-fg-3">no rep</span>}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-2 px-3 text-fg-2">{DATE_FMT.format(new Date(u.createdAt))}</td>
                    <td className="whitespace-nowrap py-2 px-3 text-fg-2">{relative(u.lastActive, now)}</td>
                    <td className="py-2 px-3 text-right text-fg">{u.activeDays30}</td>
                    <td className="py-2 px-3 text-right text-fg">{u.repertoires}</td>
                    <td className="py-2 px-3 text-right text-fg">{u.moves}</td>
                    <td className="py-2 px-3 text-right text-fg">{u.cards}</td>
                    <td className="py-2 px-3 text-right">
                      <span className="inline-flex items-center justify-end gap-2">
                        <span className="hidden h-1 w-12 overflow-hidden rounded-full bg-fg/8 md:block" aria-hidden="true">
                          <span className="block h-full rounded-full bg-ink" style={{ width: `${(u.reviews / maxReviews) * 100}%` }} />
                        </span>
                        <span className="font-semibold text-fg">{u.reviews}</span>
                      </span>
                    </td>
                    <td className="py-2 pl-3 pr-3 text-right text-fg">{u.deviations}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <p className="text-2xs text-fg-3 tabular-nums">
        Showing {rows.length} of {users.length} users. Click a column header to sort.
      </p>
    </div>
  );
}
