'use client';

import React from 'react';
import { Bug, Lightbulb, DotsThree, CheckCircle, ArrowCounterClockwise, MagnifyingGlass } from '@phosphor-icons/react';
import type { AdminFeedbackItem } from '@/lib/db/feedbackRepository';
import type { FeedbackCategory } from '@/lib/feedback/validate';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';

type StateFilter = 'open' | 'resolved' | 'all';

const CATEGORY_META: Record<FeedbackCategory, { label: string; Icon: React.ElementType; cls: string }> = {
  bug: { label: tk('Bug'), Icon: Bug, cls: 'text-loss' },
  idea: { label: tk('Idea'), Icon: Lightbulb, cls: 'text-ink' },
  other: { label: tk('Other'), Icon: DotsThree, cls: 'text-fg-2' },
};

function chip(active: boolean) {
  return `inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
    active ? 'border-ink bg-ink/10 text-ink' : 'border-line-strong text-fg-2 hover:border-fg-3 hover:text-fg'
  }`;
}

export default function FeedbackInbox({ items: initial }: { items: AdminFeedbackItem[] }) {
  const { t, tag } = useI18n();
  const [items, setItems] = React.useState(initial);
  const [state, setState] = React.useState<StateFilter>('open');
  const [category, setCategory] = React.useState<FeedbackCategory | 'all'>('all');
  const [query, setQuery] = React.useState('');
  const [busy, setBusy] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const fmt = React.useMemo(
    () =>
      new Intl.DateTimeFormat(tag, {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    [tag]
  );

  const openCount = items.filter((i) => i.resolvedAt == null).length;
  const byState = items.filter((i) => (state === 'all' ? true : state === 'open' ? i.resolvedAt == null : i.resolvedAt != null));
  const q = query.trim().toLowerCase();
  const rows = byState
    .filter((i) => category === 'all' || i.category === category)
    .filter((i) => !q || i.message.toLowerCase().includes(q) || i.email.toLowerCase().includes(q) || i.name.toLowerCase().includes(q));

  const toggle = async (item: AdminFeedbackItem) => {
    const resolved = item.resolvedAt == null;
    setBusy(item.id);
    setError(null);
    try {
      const res = await fetch('/api/admin/feedback', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, resolved }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, resolvedAt: resolved ? Date.now() : null } : i)));
    } catch {
      setError(t('Could not update feedback.'));
    } finally {
      setBusy(null);
    }
  };

  const stateFilters: Array<{ id: StateFilter; label: string; count: number }> = [
    { id: 'open', label: t('Open'), count: openCount },
    { id: 'resolved', label: t('Resolved'), count: items.length - openCount },
    { id: 'all', label: t('All'), count: items.length },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-w-[200px] flex-1 items-center sm:max-w-xs">
          <MagnifyingGlass size={14} className="pointer-events-none absolute left-2.5 text-fg-3" aria-hidden="true" />
          <span className="sr-only">{t('Search feedback')}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search text, name or email')}
            className="h-8 w-full rounded-lg border border-line-strong bg-canvas pl-8 pr-2.5 text-xs text-fg placeholder:text-fg-3 focus:border-ink focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-1" role="group" aria-label={t('Filter by state')}>
          {stateFilters.map((f) => (
            <button key={f.id} type="button" aria-pressed={state === f.id} onClick={() => setState(f.id)} className={chip(state === f.id)}>
              {f.label}
              <span className="tabular-nums text-fg-3">{f.count}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label={t('Filter by category')}>
          <button type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')} className={chip(category === 'all')}>
            {t('All types')}
          </button>
          {(Object.keys(CATEGORY_META) as FeedbackCategory[]).map((c) => {
            const { label, Icon, cls } = CATEGORY_META[c];
            return (
              <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>
                <Icon size={13} weight="bold" className={cls} aria-hidden="true" />
                {t(label)}
                <span className="tabular-nums text-fg-3">{byState.filter((i) => i.category === c).length}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="text-xs text-loss" role="alert">
          {error}
        </p>
      )}

      {rows.length === 0 ? (
        <p className="rounded-lg border border-line p-6 text-center text-xs text-fg-3">
          {items.length === 0 ? t('No feedback yet.') : t('No feedback matches this filter.')}
        </p>
      ) : (
        <ul className="max-h-[640px] divide-y divide-line overflow-auto rounded-lg border border-line">
          {rows.map((item) => {
            const { label, Icon, cls } = CATEGORY_META[item.category];
            const resolved = item.resolvedAt != null;
            return (
              <li key={item.id} className={`space-y-2 p-3 ${resolved ? 'opacity-60' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className={`inline-flex items-center gap-1 font-semibold ${cls}`}>
                      <Icon size={13} weight="bold" aria-hidden="true" />
                      {t(label)}
                    </span>
                    <span className="truncate font-semibold text-fg">{item.name || item.email || item.userId}</span>
                    {item.email && <span className="truncate text-fg-3">{item.email}</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-fg-3">
                    {item.page && <code className="rounded bg-sunken px-1.5 py-0.5 text-2xs text-fg-2">{item.page}</code>}
                    <time className="whitespace-nowrap tabular-nums" dateTime={new Date(item.createdAt).toISOString()}>
                      {fmt.format(new Date(item.createdAt))}
                    </time>
                    <button
                      type="button"
                      disabled={busy === item.id}
                      onClick={() => toggle(item)}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-line-strong px-2 py-1 font-semibold text-fg hover:border-ink hover:text-ink disabled:opacity-50"
                    >
                      {resolved ? (
                        <ArrowCounterClockwise size={13} weight="bold" aria-hidden="true" />
                      ) : (
                        <CheckCircle size={13} weight="bold" aria-hidden="true" />
                      )}
                      {resolved ? t('Reopen') : t('Resolve')}
                    </button>
                  </div>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm text-fg">{item.message}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
