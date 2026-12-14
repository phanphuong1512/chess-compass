import BrandMark from '@/components/icons/BrandMark';
import React from 'react';
import {
  ColumnChart,
  LegendDot,
  Meter,
  StackedBar,
  type Segment,
} from '@/components/study/charts';
import type { AdminDashboardData, DailySeriesPoint } from '@/lib/admin/metrics';
import UserDirectory from './UserDirectory';
import FeedbackInbox from './FeedbackInbox';
import PromoCodesPanel from './PromoCodesPanel';
import type { AdminFeedbackItem } from '@/lib/db/feedbackRepository';
import { PLAN_META, PLAN_ORDER, STATUS_META, STATUS_ORDER } from '@/lib/admin/status';
import type { CustomerMetrics } from '@/lib/admin/customers';
import { formatActiveDuration, type AdminPlanStatus } from '@/lib/admin/presence';
import { ADMIN_TABS, type AdminTab } from '@/lib/admin/tabs';
import { PLANS, isPlanId } from '@/lib/billing/plans';
import { Activity, ArrowLeft, LayoutDashboard, MessageSquare, RefreshCw, Users, Wallet, type LucideIcon } from 'lucide-react';
import { tk, type Translator } from '@/lib/i18n';

const TAB_ICON: Record<AdminTab, LucideIcon> = {
  overview: LayoutDashboard,
  customers: Users,
  revenue: Wallet,
  engagement: Activity,
  feedback: MessageSquare,
};

const WEEKDAYS = [tk('Mon'), tk('Tue'), tk('Wed'), tk('Thu'), tk('Fri'), tk('Sat'), tk('Sun')];

function Delta({ now, prev, suffix, format = String }: { now: number; prev: number; suffix?: string; format?: (n: number) => string }) {
  const d = now - prev;
  const cls = d > 0 ? 'text-win' : d < 0 ? 'text-loss' : 'text-fg-3';
  const pct = prev > 0 ? ` (${d >= 0 ? '+' : ''}${Math.round((d / prev) * 100)}%)` : '';
  return (
    <span className={cls}>
      {d > 0 ? '▲' : d < 0 ? '▼' : '•'} {d >= 0 ? '+' : '-'}
      {format(Math.abs(d))}
      {pct} {suffix && <span className="text-fg-3">{suffix}</span>}
    </span>
  );
}

function SeriesStats({ data, t }: { data: DailySeriesPoint[]; t: Translator }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const peak = data.reduce((best, d) => (d.value > best.value ? d : best), data[0] ?? { key: '', value: 0 });
  const last7 = data.slice(-7).reduce((s, d) => s + d.value, 0);
  const prev7 = data.slice(-14, -7).reduce((s, d) => s + d.value, 0);
  return (
    <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line text-xs tabular-nums">
      <div className="bg-sunken px-3 py-2">
        <dt className="text-fg-3">{t('30-day total')}</dt>
        <dd className="font-narrow text-lg font-bold text-fg">{total}</dd>
      </div>
      <div className="bg-sunken px-3 py-2">
        <dt className="text-fg-3">{t('Last 7 days')}</dt>
        <dd className="flex items-baseline gap-1.5">
          <span className="font-narrow text-lg font-bold text-fg">{last7}</span>
          <span className="text-2xs">
            <Delta now={last7} prev={prev7} />
          </span>
        </dd>
      </div>
      <div className="bg-sunken px-3 py-2">
        <dt className="text-fg-3">{t('Peak day')}</dt>
        <dd className="font-narrow text-lg font-bold text-fg">
          {peak.value}
          {peak.value > 0 && <span className="ml-1.5 text-2xs font-normal text-fg-3">{peak.key.slice(5)}</span>}
        </dd>
      </div>
    </dl>
  );
}

function ReviewHeatmap({ grid, t }: { grid: number[][]; t: Translator }) {
  const day = (d: number) => t(WEEKDAYS[d]);
  const max = Math.max(1, ...grid.flat());
  const total = grid.flat().reduce((a, b) => a + b, 0);
  if (total === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line p-5 text-center text-xs text-fg-3">
        {t('No reviews in the last 30 days.')}
      </div>
    );
  }
  let best = { d: 0, h: 0, v: -1 };
  grid.forEach((row, d) => row.forEach((v, h) => { if (v > best.v) best = { d, h, v }; }));
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <div role="img" aria-label={t('Review heatmap, busiest slot {slot} with {n} reviews', { slot: `${day(best.d)} ${best.h}:00`, n: best.v })} className="inline-grid min-w-full gap-[3px]" style={{ gridTemplateColumns: '32px repeat(24, minmax(14px, 1fr))' }}>
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="text-center text-2xs tabular-nums text-fg-3">{h % 3 === 0 ? h : ''}</span>
          ))}
          {grid.map((row, d) => (
            <React.Fragment key={d}>
              <span className="text-2xs font-medium text-fg-2">{day(d)}</span>
              {row.map((v, h) => {
                const a = v === 0 ? 0 : 0.15 + (v / max) * 0.85;
                return (
                  <span
                    key={h}
                    title={t('{slot}: {n} reviews', { slot: `${day(d)} ${String(h).padStart(2, '0')}:00`, n: v })}
                    className={`h-4 rounded-[3px] ${v === 0 ? 'bg-fg/6' : ''}`}
                    style={v > 0 ? { backgroundColor: `color-mix(in oklab, var(--ink) ${Math.round(a * 100)}%, transparent)` } : undefined}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
      <p className="text-2xs text-fg-3 tabular-nums">
        {t('Busiest slot: {slot} ({n} reviews). Hours in UTC+7.', { slot: `${day(best.d)} ${String(best.h).padStart(2, '0')}:00`, n: best.v })}
      </p>
    </div>
  );
}

function SectionHead({ title, desc, aside }: { title: string; desc?: string; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-sm font-bold text-fg">{title}</h2>
        {desc && <p className="text-xs text-fg-2">{desc}</p>}
      </div>
      {aside}
    </div>
  );
}

interface AdminDashboardProps {
  data: AdminDashboardData | null;
  /** null when plans and payments could not be loaded. */
  customers: CustomerMetrics | null;
  tab: AdminTab;
  adminEmail: string;
  /** A translation key. */
  error?: string;
  /** null when feedback could not be loaded; see feedbackError. */
  feedback: AdminFeedbackItem[] | null;
  /** A translation key. */
  feedbackError?: string;
  t: Translator;
  /** BCP 47 tag for dates. */
  tag: string;
}

const dateFmt = (tag: string) =>
  new Intl.DateTimeFormat(tag, { timeZone: 'Asia/Ho_Chi_Minh', day: 'numeric', month: 'short', year: 'numeric' });

const dateTimeFmt = (tag: string) =>
  new Intl.DateTimeFormat(tag, {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

function cohortCellClass(pct: number | null): string {
  if (pct === null) return 'text-fg-3';
  if (pct >= 60) return 'bg-ink/60 text-on-ink font-semibold';
  if (pct >= 30) return 'bg-ink/35 text-fg font-medium';
  if (pct >= 10) return 'bg-ink/15 text-fg';
  return 'bg-sunken text-fg-2';
}

function BreakdownCard({
  title,
  emptyText,
  segments,
  items,
  t,
}: {
  t: Translator;
  title: string;
  emptyText: string;
  segments: Segment[];
  items: Array<{ label: string; count: number; dotClass: string }>;
}) {
  const total = items.reduce((s, item) => s + item.count, 0);
  return (
    <section className="rounded-xl border border-line bg-surface p-4 space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold text-fg">{title}</h2>
        <span className="text-xs text-fg-3 tabular-nums">{t('{n} total', { n: total })}</span>
      </div>
      {total === 0 ? (
        <div className="rounded-lg border border-dashed border-line p-4 text-xs text-fg-3">
          {emptyText}
        </div>
      ) : (
        <>
          <StackedBar segments={segments} height={10} label={title} />
          <div className="flex flex-wrap gap-x-3 gap-y-1.5">
            {items.map((item) => (
              <LegendDot key={item.label} className={item.dotClass}>
                <span>
                  {item.label}{' '}
                  <span className="font-semibold text-fg tabular-nums">{item.count}</span>
                </span>
              </LegendDot>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default function AdminDashboard({
  data,
  customers,
  tab,
  adminEmail,
  error,
  feedback,
  feedbackError,
  t,
  tag,
}: AdminDashboardProps) {
  const fmtDate = dateFmt(tag);
  const formatDate = (ms: number) => (!ms || ms <= 0 ? '—' : fmtDate.format(new Date(ms)));
  const generatedLabel = `${dateTimeFmt(tag).format(new Date(data ? data.generatedAt : Date.now()))} (UTC+7)`;
  const vsPrev = t('vs prev');

  const c = customers;
  const userById = new Map((data?.userDirectory ?? []).map((u) => [u.id, u]));
  const vnd = (n: number) => `${new Intl.NumberFormat('vi-VN').format(Math.round(n))}đ`;
  const ago = (ms: number) => {
    const min = Math.max(0, Math.floor(((data?.generatedAt ?? Date.now()) - ms) / 60_000));
    return min < 1 ? t('just now') : t('{n} min ago', { n: min });
  };
  const regulars = c
    ? Object.values(c.customers)
        .filter((x) => x.visitDays14 > 0 || x.totalActiveSeconds > 0)
        .sort(
          (a, b) =>
            b.visitDays14 - a.visitDays14 ||
            b.totalActiveSeconds - a.totalActiveSeconds ||
            b.activeMinutes30 - a.activeMinutes30
        )
        .slice(0, 8)
    : [];
  const tabMeta = ADMIN_TABS.find((x) => x.id === tab) ?? ADMIN_TABS[0];

  return (
    <div className="flex h-dvh bg-canvas text-fg">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface md:flex">
        <div className="flex h-14 items-center gap-2.5 px-5">
          <BrandMark size={24} className="shrink-0 text-fg" />
          <span className="whitespace-nowrap font-narrow text-sm font-bold tracking-tight text-fg">Chess Compass</span>
          <span className="rounded-md bg-ink/12 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-ink">Admin</span>
        </div>
        <nav aria-label={t('Dashboard sections')} className="flex-1 space-y-4 overflow-y-auto px-3 py-3">
          {(
            [
              { heading: t('Pulse'), ids: ['overview'] },
              { heading: t('Operations'), ids: ['customers', 'revenue', 'feedback'] },
              { heading: t('Analytics'), ids: ['engagement'] },
            ] as const
          ).map((group) => (
            <div key={group.heading} className="space-y-0.5">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-fg-3">{group.heading}</p>
              {group.ids.map((id) => {
                const x = ADMIN_TABS.find((item) => item.id === id);
                if (!x) return null;
                const Icon = TAB_ICON[x.id];
                const active = x.id === tab;
                const count = x.id === 'feedback' ? feedback?.filter((f) => f.resolvedAt === null).length ?? 0 : 0;
                return (
                  <a
                    key={x.id}
                    href={x.id === 'overview' ? '/admin' : `/admin?tab=${x.id}`}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                      active ? 'bg-ink/12 text-fg' : 'text-fg-2 hover:bg-sunken hover:text-fg'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1">{t(x.label)}</span>
                    {count > 0 && (
                      <span className="rounded-full bg-ink/15 px-1.5 text-2xs font-bold tabular-nums text-ink">
                        {count}
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="space-y-2 border-t border-line p-4 text-xs text-fg-3">
          <p className="truncate" title={adminEmail}>{adminEmail}</p>
          <a href="/repertoire" className="inline-flex items-center gap-1.5 font-semibold text-fg-2 hover:text-fg">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Back to app')}
          </a>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="font-narrow text-xl font-bold tracking-tight text-fg">{t(tabMeta.label)}</h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-fg-3">
            <span className="hidden tabular-nums sm:inline">{t('Generated {time}', { time: generatedLabel })}</span>
            <a href={tab === 'overview' ? '/admin' : `/admin?tab=${tab}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-2.5 py-1 font-semibold text-fg hover:border-ink">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Refresh')}
            </a>
          </div>
        </header>
        <nav aria-label={t('Dashboard sections')} className="flex gap-1 overflow-x-auto border-b border-line bg-surface px-3 py-2 md:hidden">
          {ADMIN_TABS.map((x) => (
            <a key={x.id} href={x.id === 'overview' ? '/admin' : `/admin?tab=${x.id}`} className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold ${x.id === tab ? 'bg-ink/12 text-fg' : 'text-fg-2'}`}>
              {t(x.label)}
            </a>
          ))}
        </nav>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 sm:px-6">
        {error || !data ? (
          <section className="rounded-xl border border-line bg-surface p-6">
            <p className="text-sm text-loss">{t(error ?? 'Metrics unavailable.')}</p>
          </section>
        ) : (
          <>
            {tab === 'overview' && (
              <>
                {c && !c.presenceTracked && (
                  <p className="rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-xs text-fg-2">
                    {t('Online and visit figures need migration 0006_user_presence.sql. Apply it with wrangler d1 migrations apply chess-compass-db.')}
                  </p>
                )}
                {!c && <p className="text-xs text-loss">{t('Could not load plans and payments.')}</p>}
                {c && (
                  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3 xl:grid-cols-5">
                    {[
                      { label: t('Visitors today'), value: String(c.visitorsToday), sub: <span className="text-fg-3">{t('{n} in the last 7 days', { n: c.visitors7d })}</span> },
                      { label: t('Regular users'), value: String(c.regularUsers), sub: <span className="text-fg-3">{t('~{n} min per visitor (30d)', { n: c.avgMinutesPerVisitor30d })}</span> },
                      { label: t('Paying now'), value: String(c.payingNow), sub: <span className="text-fg-3">{t('of {n} users', { n: data.kpis.totalUsers })}</span> },
                      { label: t('Revenue (30d)'), value: vnd(c.revenue30d), sub: <Delta now={c.revenue30d} prev={c.revenuePrev30d} suffix={t('vs prev 30d')} format={vnd} /> },
                      { label: t('MRR (est.)'), value: vnd(c.mrr), sub: <span className="text-fg-3">{t('Conversion {n}%', { n: c.conversionPct })}</span> },
                    ].map((cell) => (
                      <div key={cell.label} className="bg-surface p-4">
                        <p className="text-xs font-medium text-fg-2">{cell.label}</p>
                        <p className="mt-1.5 font-narrow text-3xl font-bold leading-none text-fg tabular-nums">{cell.value}</p>
                        <p className="mt-2 text-2xs tabular-nums">{cell.sub}</p>
                      </div>
                    ))}
                  </div>
                )}

                {c && (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
                      <SectionHead title={t('Visitors per day')} desc={t('People with the app open that day, last 30 days (UTC+7).')} />
                      <SeriesStats data={c.visitorsDaily} t={t} />
                      <ColumnChart data={c.visitorsDaily} height={140} label={t('Visitors per day')} emptyText={t('No visits recorded yet.')} />
                    </div>
                    <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
                      <SectionHead title={t('Signups per day')} desc={t('New Google accounts per day, last 30 days (UTC+7).')} />
                      <SeriesStats data={data.signupsDaily} t={t} />
                      <ColumnChart data={data.signupsDaily} height={140} label={t('Signups per day')} emptyText={t('No signups in the last 30 days.')} />
                    </div>
                  </div>
                )}

                {c && (
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <div className="space-y-3 rounded-xl border border-line bg-surface p-5 xl:col-span-2">
                      <SectionHead
                        title={t('Most engaged users')}
                        desc={t('Days with the app open in the last 14 days, then minutes in the last 30. Regular = 4+ days.')}
                        aside={
                          <a href="/admin?tab=customers" className="text-xs font-semibold text-ink hover:underline">
                            {t('Manage all')}
                          </a>
                        }
                      />
                      {regulars.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-line p-4 text-xs text-fg-3">{t('No visits recorded yet.')}</p>
                      ) : (
                        <table className="w-full text-left text-xs tabular-nums">
                          <thead className="text-fg-3">
                            <tr className="border-b border-line">
                              <th className="py-2 pr-3 font-semibold">{t('User')}</th>
                              <th className="py-2 px-3 font-semibold">{t('Subscription')}</th>
                              <th className="py-2 px-3 font-semibold">{t('Last 14 days')}</th>
                              <th className="py-2 px-3 text-right font-semibold">{t('Minutes (30d)')}</th>
                              <th className="py-2 px-3 text-right font-semibold">{t('Total time')}</th>
                              <th className="py-2 pl-3 text-right font-semibold">{t('Reviews')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {regulars.map((r) => {
                              const u = userById.get(r.id);
                              return (
                                <tr key={r.id}>
                                  <td className="max-w-[220px] py-2 pr-3">
                                    <p className="flex items-center gap-1.5 truncate font-semibold text-fg">
                                      <span className="truncate">{u?.name || t('Unnamed')}</span>
                                    </p>
                                    <p className="truncate text-2xs text-fg-3">{u?.email}</p>
                                  </td>
                                  <td className="py-2 px-3"><PlanChip plan={r.plan} t={t} /></td>
                                  <td className="py-2 px-3">
                                    <span className="flex items-center gap-2">
                                      <span className="flex gap-[2px]" aria-hidden="true">
                                        {Array.from({ length: 14 }, (_, i) => (
                                          <span key={i} className={`h-3 w-1.5 rounded-sm ${i < r.visitDays14 ? (r.usage === 'regular' ? 'bg-win' : 'bg-warn') : 'bg-fg/10'}`} />
                                        ))}
                                      </span>
                                      <span className="text-fg">{t('{n}/14 days', { n: r.visitDays14 })}</span>
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-right text-fg">{r.activeMinutes30}</td>
                                  <td
                                    className="whitespace-nowrap py-2 px-3 text-right font-medium text-fg"
                                    title={
                                      r.totalVisitDays > 0
                                        ? t('{minutes} min across {days} days', {
                                            minutes: r.totalActiveMinutes,
                                            days: r.totalVisitDays,
                                          })
                                        : undefined
                                    }
                                  >
                                    {formatActiveDuration(r.totalActiveSeconds, t)}
                                  </td>
                                  <td className="py-2 pl-3 text-right text-fg">{u?.reviews ?? 0}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                    <BreakdownCard
                      t={t}
                      title={t('Users by plan')}
                      emptyText={t('No users yet.')}
                      segments={PLAN_ORDER.map((p) => ({ value: c.planCounts[p], className: PLAN_META[p].dot, label: t(PLAN_META[p].label) }))}
                      items={PLAN_ORDER.map((p) => ({ label: t(PLAN_META[p].label), count: c.planCounts[p], dotClass: PLAN_META[p].dot }))}
                    />
                  </div>
                )}
              </>
            )}

            {tab === 'customers' && (
              <>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line xl:grid-cols-4">
                  {[
                    { label: t('Total users'), value: String(data.kpis.totalUsers), sub: <span className="text-fg-3">{t('+{n} in last 7d', { n: data.kpis.newUsers7d })}</span> },
                    { label: t('Paying now'), value: String(c?.payingNow ?? 0), sub: <span className="text-fg-3">{t('Conversion {n}%', { n: c?.conversionPct ?? 0 })}</span> },
                    { label: t('Active 7d'), value: String(data.kpis.wau), sub: <Delta now={data.kpis.wau} prev={data.kpis.wauPrev} suffix={vsPrev} /> },
                    { label: t('At risk & Dormant'), value: String(data.statusCounts['at-risk'] + data.statusCounts.dormant), sub: <span className="text-fg-3">{t('{r} at risk · {d} dormant', { r: data.statusCounts['at-risk'], d: data.statusCounts.dormant })}</span> },
                  ].map((cell) => (
                    <div key={cell.label} className="bg-surface p-4">
                      <p className="text-xs font-medium text-fg-2">{cell.label}</p>
                      <p className="mt-1.5 font-narrow text-3xl font-bold leading-none text-fg tabular-nums">{cell.value}</p>
                      <p className="mt-2 text-2xs tabular-nums">{cell.sub}</p>
                    </div>
                  ))}
                </div>
                <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
                  <SectionHead
                    title={t('All customers')}
                    desc={t('Plan, payments, last seen and usage for every account. Click the edit icon next to a plan to update it.')}
                  />
                  <UserDirectory users={data.userDirectory} customers={c?.customers} now={data.generatedAt} />
                </section>
              </>
            )}

            {tab === 'revenue' && (
              <>
                {c && (
                  <>
                    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line xl:grid-cols-4">
                      {[
                        { label: t('Revenue (all time)'), value: vnd(c.revenueTotal), sub: t('{n} paying users ever', { n: c.everPaid }) },
                        { label: t('Revenue (30d)'), value: vnd(c.revenue30d), sub: t('{n} paid orders', { n: c.orders30d }) },
                        { label: t('MRR (est.)'), value: vnd(c.mrr), sub: t('Running plans spread per month; lifetime left out') },
                        { label: t('Paying now'), value: String(c.payingNow), sub: t('{p} subscriptions · {l} lifetime · {e} expired', { p: c.planCounts.premium, l: c.planCounts.lifetime, e: c.planCounts.expired }) },
                      ].map((cell) => (
                        <div key={cell.label} className="bg-surface p-4">
                          <p className="text-xs font-medium text-fg-2">{cell.label}</p>
                          <p className="mt-1.5 font-narrow text-3xl font-bold leading-none text-fg tabular-nums">{cell.value}</p>
                          <p className="mt-2 text-2xs text-fg-3 tabular-nums">{cell.sub}</p>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                      <div className="space-y-3 rounded-xl border border-line bg-surface p-5 xl:col-span-2">
                        <SectionHead title={t('Revenue per day')} desc={t('Paid orders, last 30 days (UTC+7).')} />
                        <ColumnChart data={c.revenueDaily} height={140} label={t('Revenue per day')} valueFormat="compact" emptyText={t('No payments in the last 30 days.')} />
                      </div>
                      <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
                        <SectionHead title={t('Revenue by plan')} desc={t('All paid orders.')} />
                        {c.revenueByPlan.length === 0 ? (
                          <p className="rounded-lg border border-dashed border-line p-4 text-xs text-fg-3">{t('No paid orders yet.')}</p>
                        ) : (
                          <ul className="divide-y divide-line text-xs tabular-nums">
                            {c.revenueByPlan.map((r) => (
                              <li key={r.plan} className="flex items-center justify-between gap-3 py-2">
                                <span className="font-semibold text-fg">{isPlanId(r.plan) ? t(PLANS[r.plan].name) : r.plan}</span>
                                <span className="text-fg-2">
                                  {t('{n} orders', { n: r.orders })} · <span className="font-semibold text-fg">{vnd(r.amount)}</span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </>
                )}
            <section className="rounded-xl border border-line bg-surface p-5 space-y-3">
              <SectionHead title={t('Discount codes')} desc={t('Percent off at checkout. The price is worked out on the server; a user can use each code once.')} />
              <PromoCodesPanel />
            </section>
              </>
            )}

            {tab === 'engagement' && (
              <>
            <section className="space-y-4">
              <div className="space-y-1 border-b border-line pb-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink">{t('Activity & Retention')}</p>
                <h1 className="text-sm font-bold text-fg">{t('Product metrics')}</h1>
                <p className="text-sm text-fg-2 tabular-nums">{t(data.headline, data.headlineParams)}</p>
              </div>

              <div
                aria-label={t('Key user metrics')}
                className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3 xl:grid-cols-6"
              >
                {[
                  { label: t('Total users'), value: String(data.kpis.totalUsers), sub: <span className="text-fg-3">{t('Google accounts')}</span> },
                  { label: t('New users (7d)'), value: String(data.kpis.newUsers7d), sub: <Delta now={data.kpis.newUsers7d} prev={data.kpis.newUsersPrev7d} suffix={vsPrev} /> },
                  { label: t('Active today'), value: String(data.kpis.dau), sub: <span className="text-fg-3">{t('DAU · since 00:00 UTC+7')}</span> },
                  { label: t('Active 7d'), value: String(data.kpis.wau), sub: <Delta now={data.kpis.wau} prev={data.kpis.wauPrev} suffix={vsPrev} /> },
                  { label: t('Active 30d'), value: String(data.kpis.mau), sub: <span className="text-fg-3">{t('Stickiness {n}% (DAU/MAU)', { n: data.kpis.stickinessPct })}</span> },
                  { label: t('Activation'), value: `${data.kpis.activationPct}%`, sub: <span className="text-fg-3">{t('Users with a repertoire')}</span> },
                ].map((cell) => (
                  <div key={cell.label} className="bg-surface p-4">
                    <p className="text-xs font-medium text-fg-2">{cell.label}</p>
                    <p className="mt-1.5 font-narrow text-3xl font-bold leading-none text-fg tabular-nums">{cell.value}</p>
                    <p className="mt-2 text-2xs tabular-nums">{cell.sub}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
                <SectionHead
                  title={t('User health')}
                  desc={t('Every account by its latest activity. Status rules: New = joined ≤7d, Active = active ≤7d, At risk = 7–30d, Dormant = 30d+.')}
                />
                <StackedBar
                  height={12}
                  label={t('User status mix')}
                  segments={STATUS_ORDER.map((k) => ({
                    value: data.statusCounts[k],
                    className: STATUS_META[k].dot,
                    label: t(STATUS_META[k].label),
                  }))}
                />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {STATUS_ORDER.map((k) => {
                    const n = data.statusCounts[k];
                    const pct = data.kpis.totalUsers > 0 ? Math.round((n / data.kpis.totalUsers) * 100) : 0;
                    return (
                      <div key={k} className="rounded-lg border border-line bg-sunken px-3 py-2">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-fg-2">
                          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${STATUS_META[k].dot}`} />
                          {t(STATUS_META[k].label)}
                        </p>
                        <p className="mt-0.5 tabular-nums">
                          <span className="font-narrow text-xl font-bold text-fg">{n}</span>
                          <span className="ml-1.5 text-xs text-fg-3">{pct}%</span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {[
                { title: t('Signups per day'), desc: t('New Google accounts per day, last 30 days (UTC+7).'), series: data.signupsDaily, empty: t('No signups in the last 30 days.') },
                { title: t('Active users per day'), desc: t('Opened the app, signed in or studied that day.'), series: data.activeDaily, empty: t('No recorded user activity in the last 30 days.') },
                { title: t('Reviews per day'), desc: t('FSRS review logs across all accounts, last 30 days.'), series: data.reviewsDaily, empty: t('No reviews logged in the last 30 days.') },
              ].map((c) => (
                <div key={c.title} className="rounded-xl border border-line bg-surface p-5 space-y-4">
                  <SectionHead title={c.title} desc={c.desc} />
                  <SeriesStats data={c.series} t={t} />
                  <ColumnChart data={c.series} height={120} label={t('{title}, last 30 days', { title: c.title })} emptyText={c.empty} />
                </div>
              ))}

              <div className="rounded-xl border border-line bg-surface p-5 space-y-4">
                <SectionHead title={t('Activation funnel')} desc={t('Share of signed-up accounts reaching each milestone, with drop-off from the step before.')} />
                {data.kpis.totalUsers === 0 ? (
                  <div className="rounded-lg border border-dashed border-line p-5 text-xs text-fg-3">
                    {t('Funnel milestones will populate once the first user signs up.')}
                  </div>
                ) : (
                  <ol className="space-y-3">
                    {data.funnel.map((step, i) => {
                      const prev = i > 0 ? data.funnel[i - 1].count : step.count;
                      const drop = prev > 0 ? Math.round(((prev - step.count) / prev) * 100) : 0;
                      return (
                        <li key={step.label} className="space-y-1">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="font-semibold text-fg">
                              <span className="mr-1.5 tabular-nums text-fg-3">{i + 1}.</span>
                              {t(step.label)}
                            </span>
                            <span className="text-fg-2 tabular-nums">
                              {i > 0 && drop > 0 && <span className="mr-2 text-loss">−{drop}%</span>}
                              <span className="font-semibold text-fg">{step.count}</span> ({step.pct}%)
                            </span>
                          </div>
                          <Meter value={step.pct} max={100} label={t('{step}: {n} users ({pct}%)', { step: t(step.label), n: step.count, pct: step.pct })} />
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </section>
            <section className="rounded-xl border border-line bg-surface p-5 space-y-3">
              <SectionHead
                title={t('Weekly retention')}
                desc={t('Share of each weekly signup cohort active in week 0 through week 7 (Monday start, UTC+7).')}
                aside={<span className="text-xs text-fg-2 tabular-nums">{t('Return rate (2+ days):')} <span className="font-bold text-fg">{data.kpis.returnRatePct}%</span></span>}
              />
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-line-strong text-fg-2">
                      <th className="py-2 pr-4 font-semibold">{t('Cohort')}</th>
                      <th className="py-2 px-3 text-right font-semibold">{t('Users')}</th>
                      {Array.from({ length: 8 }, (_, i) => (
                        <th key={i} className="py-2 px-2 text-center font-semibold">{t('W{n}', { n: i })}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.retention.map((row) => (
                      <tr key={row.key}>
                        <td className="whitespace-nowrap py-2 pr-4 font-medium text-fg">{t('Week of {date}', { date: row.key })}</td>
                        <td className="py-2 px-3 text-right text-fg-2">{row.size}</td>
                        {row.weeks.map((pct, idx) => (
                          <td key={idx} className="p-1 text-center">
                            <span className={`block rounded-md px-2 py-1 ${cohortCellClass(row.size === 0 ? null : pct)}`}>
                              {row.size === 0 || pct === null ? '—' : `${pct}%`}
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="space-y-4">
              <div className="space-y-1 border-b border-line pb-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink">{t('Study & SRS Volume')}</p>
                <h2 className="text-sm font-bold text-fg">{t('Learning activity')}</h2>
              </div>
              <div
                aria-label={t('Study volume metrics')}
                className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-6"
              >
                {[
                  { label: t('Repertoires'), value: data.kpis.totalRepertoires, sub: t('{w} white · {b} black', { w: data.repertoireColors.white, b: data.repertoireColors.black }) },
                  { label: t('Moves added'), value: data.kpis.totalMoves, sub: t('~{n} per activated user', { n: data.kpis.avgMovesPerActivated }) },
                  { label: t('SRS cards'), value: data.kpis.totalCards, sub: t('{n} in review', { n: data.cardStates.review }) },
                  { label: t('Reviews (30d)'), value: data.kpis.reviews30d, sub: <Delta now={data.kpis.reviews30d} prev={data.kpis.reviewsPrev30d} suffix={t('vs prev 30d')} /> },
                  { label: t('Lapse rate (30d)'), value: `${data.kpis.lapseRatePct}%`, sub: t('{n} reviews / active user', { n: data.kpis.reviewsPerActiveUser30d }) },
                  { label: t('Deviations logged'), value: data.kpis.totalDeviations, sub: t('{n} reviews all-time', { n: data.kpis.totalReviews }) },
                ].map((cell) => (
                  <div key={cell.label} className="bg-surface p-4">
                    <p className="text-xs font-medium text-fg-2">{cell.label}</p>
                    <p className="mt-1.5 font-narrow text-2xl font-bold leading-none text-fg tabular-nums">{cell.value}</p>
                    <p className="mt-2 text-2xs text-fg-3 tabular-nums">{cell.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                <div className="rounded-xl border border-line bg-surface p-5 space-y-3 xl:col-span-2">
                  <SectionHead title={t('When people review')} desc={t('Reviews in the last 30 days by weekday and hour. Darker = more reviews.')} />
                  <ReviewHeatmap grid={data.reviewHeatmap} t={t} />
                </div>
                <div className="rounded-xl border border-line bg-surface p-5 space-y-3">
                  <SectionHead title={t('Latest signups')} desc={t('Newest Google accounts.')} />
                  {data.recentSignups.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-4 text-xs text-fg-3">{t('No signups recorded yet.')}</p>
                  ) : (
                    <ul className="divide-y divide-line text-xs">
                      {data.recentSignups.map((u) => (
                        <li key={u.id} className="flex items-center justify-between gap-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-fg">{u.name || t('Unnamed')}</p>
                            <p className="truncate text-2xs text-fg-3">{u.email}</p>
                          </div>
                          <span className="shrink-0 text-fg-2 tabular-nums">{formatDate(u.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                <BreakdownCard
                  t={t}
                  title={t('Repertoire colours')}
                  emptyText={t('No user repertoires created yet.')}
                  segments={[
                    { value: data.repertoireColors.white, className: 'bg-side-w border border-line-strong', label: t('White') },
                    { value: data.repertoireColors.black, className: 'bg-side-b', label: t('Black') },
                  ]}
                  items={[
                    { label: t('White'), count: data.repertoireColors.white, dotClass: 'bg-side-w border border-line-strong' },
                    { label: t('Black'), count: data.repertoireColors.black, dotClass: 'bg-side-b' },
                  ]}
                />
                <BreakdownCard
                  t={t}
                  title={t('Card states')}
                  emptyText={t('No FSRS cards stored yet.')}
                  segments={[
                    { value: data.cardStates.new, className: 'bg-fg/20', label: t('New') },
                    { value: data.cardStates.learning, className: 'bg-warn', label: t('Learning') },
                    { value: data.cardStates.review, className: 'bg-win', label: t('Review') },
                    { value: data.cardStates.relearning, className: 'bg-loss', label: t('Relearning') },
                  ]}
                  items={[
                    { label: t('New'), count: data.cardStates.new, dotClass: 'bg-fg/20' },
                    { label: t('Learning'), count: data.cardStates.learning, dotClass: 'bg-warn' },
                    { label: t('Review'), count: data.cardStates.review, dotClass: 'bg-win' },
                    { label: t('Relearning'), count: data.cardStates.relearning, dotClass: 'bg-loss' },
                  ]}
                />
                <BreakdownCard
                  t={t}
                  title={t('Review ratings (30d)')}
                  emptyText={t('No review ratings in the last 30 days.')}
                  segments={[
                    { value: data.ratingMix.again, className: 'bg-loss', label: t('Again') },
                    { value: data.ratingMix.hard, className: 'bg-warn', label: t('Hard') },
                    { value: data.ratingMix.good, className: 'bg-win', label: t('Good') },
                    { value: data.ratingMix.easy, className: 'bg-ink', label: t('Easy') },
                  ]}
                  items={[
                    { label: t('Again'), count: data.ratingMix.again, dotClass: 'bg-loss' },
                    { label: t('Hard'), count: data.ratingMix.hard, dotClass: 'bg-warn' },
                    { label: t('Good'), count: data.ratingMix.good, dotClass: 'bg-win' },
                    { label: t('Easy'), count: data.ratingMix.easy, dotClass: 'bg-ink' },
                  ]}
                />
                <BreakdownCard
                  t={t}
                  title={t('Deviations by platform')}
                  emptyText={t('No deviations logged yet.')}
                  segments={[
                    { value: data.deviationPlatforms.lichess, className: 'bg-fg/60', label: 'Lichess' },
                    { value: data.deviationPlatforms.chesscom, className: 'bg-win', label: 'Chess.com' },
                  ]}
                  items={[
                    { label: 'Lichess', count: data.deviationPlatforms.lichess, dotClass: 'bg-fg/60' },
                    { label: 'Chess.com', count: data.deviationPlatforms.chesscom, dotClass: 'bg-win' },
                  ]}
                />
              </div>
            </section>
              </>
            )}

            {tab === 'feedback' && (
            <section className="rounded-xl border border-line bg-surface p-5 space-y-3">
              <SectionHead
                title={t('User feedback')}
                desc={t('Messages sent from the Feedback button in the app, newest first.')}
                aside={
                  feedback && (
                    <span className="text-xs text-fg-2 tabular-nums">
                      {t('{open} open · {total} total', {
                        open: feedback.filter((f) => f.resolvedAt === null).length,
                        total: feedback.length,
                      })}
                    </span>
                  )
                }
              />
              {feedback ? (
                <FeedbackInbox items={feedback} />
              ) : (
                <p className="text-xs text-loss">{t(feedbackError ?? 'Could not load feedback.')}</p>
              )}
            </section>
            )}

            <footer className="pb-6 text-2xs text-fg-3">
              {t('Figures come from D1 at request time. Visits count an open, visible tab once a minute; no page addresses are stored.')}
            </footer>
          </>
        )}
          </div>
        </main>
      </div>
    </div>
  );
}

function PlanChip({ plan, t }: { plan: AdminPlanStatus; t: Translator }) {
  const m = PLAN_META[plan];
  return <span className={`inline-flex shrink-0 rounded-md px-1.5 py-0.5 text-2xs font-semibold ${m.chip}`}>{t(m.label)}</span>;
}
