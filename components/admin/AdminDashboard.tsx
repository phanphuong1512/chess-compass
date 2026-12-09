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
import { STATUS_META, STATUS_ORDER } from '@/lib/admin/status';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'trends', label: 'Trends' },
  { id: 'retention', label: 'Retention' },
  { id: 'study', label: 'Study' },
  { id: 'users', label: 'Users' },
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Delta({ now, prev, suffix = 'vs prev' }: { now: number; prev: number; suffix?: string }) {
  const d = now - prev;
  const cls = d > 0 ? 'text-win' : d < 0 ? 'text-loss' : 'text-fg-3';
  const pct = prev > 0 ? ` (${d >= 0 ? '+' : ''}${Math.round((d / prev) * 100)}%)` : '';
  return (
    <span className={cls}>
      {d > 0 ? '▲' : d < 0 ? '▼' : '•'} {d >= 0 ? '+' : ''}
      {d}
      {pct} <span className="text-fg-3">{suffix}</span>
    </span>
  );
}

function SeriesStats({ data }: { data: DailySeriesPoint[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const peak = data.reduce((best, d) => (d.value > best.value ? d : best), data[0] ?? { key: '', value: 0 });
  const last7 = data.slice(-7).reduce((s, d) => s + d.value, 0);
  const prev7 = data.slice(-14, -7).reduce((s, d) => s + d.value, 0);
  return (
    <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line text-xs tabular-nums">
      <div className="bg-sunken px-3 py-2">
        <dt className="text-fg-3">30-day total</dt>
        <dd className="font-narrow text-lg font-bold text-fg">{total}</dd>
      </div>
      <div className="bg-sunken px-3 py-2">
        <dt className="text-fg-3">Last 7 days</dt>
        <dd className="flex items-baseline gap-1.5">
          <span className="font-narrow text-lg font-bold text-fg">{last7}</span>
          <span className="text-2xs">
            <Delta now={last7} prev={prev7} suffix="" />
          </span>
        </dd>
      </div>
      <div className="bg-sunken px-3 py-2">
        <dt className="text-fg-3">Peak day</dt>
        <dd className="font-narrow text-lg font-bold text-fg">
          {peak.value}
          {peak.value > 0 && <span className="ml-1.5 text-2xs font-normal text-fg-3">{peak.key.slice(5)}</span>}
        </dd>
      </div>
    </dl>
  );
}

function ReviewHeatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat());
  const total = grid.flat().reduce((a, b) => a + b, 0);
  if (total === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line p-5 text-center text-xs text-fg-3">
        No reviews in the last 30 days.
      </div>
    );
  }
  let best = { d: 0, h: 0, v: -1 };
  grid.forEach((row, d) => row.forEach((v, h) => { if (v > best.v) best = { d, h, v }; }));
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <div role="img" aria-label={`Review heatmap, busiest slot ${WEEKDAYS[best.d]} ${best.h}:00 with ${best.v} reviews`} className="inline-grid min-w-full gap-[3px]" style={{ gridTemplateColumns: '32px repeat(24, minmax(14px, 1fr))' }}>
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="text-center text-2xs tabular-nums text-fg-3">{h % 3 === 0 ? h : ''}</span>
          ))}
          {grid.map((row, d) => (
            <React.Fragment key={d}>
              <span className="text-2xs font-medium text-fg-2">{WEEKDAYS[d]}</span>
              {row.map((v, h) => {
                const a = v === 0 ? 0 : 0.15 + (v / max) * 0.85;
                return (
                  <span
                    key={h}
                    title={`${WEEKDAYS[d]} ${String(h).padStart(2, '0')}:00 — ${v} reviews`}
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
        Busiest slot: <span className="font-semibold text-fg">{WEEKDAYS[best.d]} {String(best.h).padStart(2, '0')}:00</span> ({best.v} reviews). Hours in UTC+7.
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
  adminEmail: string;
  error?: string;
}

const DATE_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const DATETIME_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatDate(ms: number): string {
  if (!ms || ms <= 0) return '—';
  return DATE_FMT.format(new Date(ms));
}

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
}: {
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
        <span className="text-xs text-fg-3 tabular-nums">{total} total</span>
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
  adminEmail,
  error,
}: AdminDashboardProps) {
  const generatedLabel = data
    ? `${DATETIME_FMT.format(new Date(data.generatedAt))} (UTC+7)`
    : `${DATETIME_FMT.format(new Date())} (UTC+7)`;

  return (
    <div className="h-dvh overflow-y-auto bg-canvas text-fg">
      <header className="sticky top-0 z-20 border-b border-line-strong bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="font-narrow text-base font-bold tracking-tight text-fg">Chess Compass</span>
            <span className="rounded-md bg-ink/12 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-ink">Admin</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-fg-2">
            <span className="hidden lg:inline">Signed in as {adminEmail}</span>
            <span className="hidden tabular-nums text-fg-3 sm:inline">Generated {generatedLabel}</span>
            <a
              href="/admin"
              className="rounded-lg border border-line-strong px-2.5 py-1 text-xs font-semibold text-fg hover:border-ink hover:text-ink"
            >
              Refresh
            </a>
            <a
              href="/repertoire"
              className="rounded-lg border border-line-strong px-2.5 py-1 text-xs font-semibold text-fg hover:border-ink hover:text-ink"
            >
              Back to app
            </a>
          </div>
        </div>
        {data && !error && (
          <nav aria-label="Dashboard sections" className="mx-auto flex max-w-[1320px] gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold text-fg-2 hover:bg-sunken hover:text-fg">
                {s.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-[1320px] space-y-8 px-4 py-6 sm:px-6">
        {error || !data ? (
          <section className="rounded-xl border border-line bg-surface p-6">
            <h1 className="font-narrow text-2xl font-bold text-fg">Product overview</h1>
            <p className="mt-2 text-sm text-loss">{error ?? 'Metrics unavailable.'}</p>
          </section>
        ) : (
          <>
            {/* Overview */}
            <section id="overview" className="scroll-mt-28 space-y-4">
              <div className="space-y-1">
                <h1 className="font-narrow text-2xl font-bold tracking-tight text-fg">Product overview</h1>
                <p className="text-sm text-fg-2 tabular-nums">{data.headline}</p>
              </div>

              <div
                aria-label="Key user metrics"
                className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3 xl:grid-cols-6"
              >
                {[
                  { label: 'Total users', value: String(data.kpis.totalUsers), sub: <span className="text-fg-3">Google accounts</span> },
                  { label: 'New users (7d)', value: String(data.kpis.newUsers7d), sub: <Delta now={data.kpis.newUsers7d} prev={data.kpis.newUsersPrev7d} /> },
                  { label: 'Active today', value: String(data.kpis.dau), sub: <span className="text-fg-3">DAU · since 00:00 UTC+7</span> },
                  { label: 'Active 7d', value: String(data.kpis.wau), sub: <Delta now={data.kpis.wau} prev={data.kpis.wauPrev} /> },
                  { label: 'Active 30d', value: String(data.kpis.mau), sub: <span className="text-fg-3">Stickiness {data.kpis.stickinessPct}% (DAU/MAU)</span> },
                  { label: 'Activation', value: `${data.kpis.activationPct}%`, sub: <span className="text-fg-3">Users with a repertoire</span> },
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
                  title="User health"
                  desc="Every account by its latest activity. Status rules: New = joined ≤7d, Active = active ≤7d, At risk = 7–30d, Dormant = 30d+."
                />
                <StackedBar
                  height={12}
                  label="User status mix"
                  segments={STATUS_ORDER.map((k) => ({
                    value: data.statusCounts[k],
                    className: STATUS_META[k].dot,
                    label: STATUS_META[k].label,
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
                          {STATUS_META[k].label}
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

            {/* Trends */}
            <section id="trends" className="scroll-mt-28 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {[
                { title: 'Signups per day', desc: 'New Google accounts per day, last 30 days (UTC+7).', series: data.signupsDaily, empty: 'No signups in the last 30 days.' },
                { title: 'Active users per day', desc: 'Signed in or studied that day. Browsing alone is not recorded.', series: data.activeDaily, empty: 'No recorded user activity in the last 30 days.' },
                { title: 'Reviews per day', desc: 'FSRS review logs across all accounts, last 30 days.', series: data.reviewsDaily, empty: 'No reviews logged in the last 30 days.' },
              ].map((c) => (
                <div key={c.title} className="rounded-xl border border-line bg-surface p-5 space-y-4">
                  <SectionHead title={c.title} desc={c.desc} />
                  <SeriesStats data={c.series} />
                  <ColumnChart data={c.series} height={120} label={`${c.title}, last 30 days`} emptyText={c.empty} />
                </div>
              ))}

              <div className="rounded-xl border border-line bg-surface p-5 space-y-4">
                <SectionHead title="Activation funnel" desc="Share of signed-up accounts reaching each milestone, with drop-off from the step before." />
                {data.kpis.totalUsers === 0 ? (
                  <div className="rounded-lg border border-dashed border-line p-5 text-xs text-fg-3">
                    Funnel milestones will populate once the first user signs up.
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
                              {step.label}
                            </span>
                            <span className="text-fg-2 tabular-nums">
                              {i > 0 && drop > 0 && <span className="mr-2 text-loss">−{drop}%</span>}
                              <span className="font-semibold text-fg">{step.count}</span> ({step.pct}%)
                            </span>
                          </div>
                          <Meter value={step.pct} max={100} label={`${step.label}: ${step.count} users (${step.pct}%)`} />
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </section>

            {/* Retention */}
            <section id="retention" className="scroll-mt-28 rounded-xl border border-line bg-surface p-5 space-y-3">
              <SectionHead
                title="Weekly retention"
                desc="Share of each weekly signup cohort active in week 0 through week 7 (Monday start, UTC+7)."
                aside={<span className="text-xs text-fg-2 tabular-nums">Return rate (2+ days): <span className="font-bold text-fg">{data.kpis.returnRatePct}%</span></span>}
              />
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-line-strong text-fg-2">
                      <th className="py-2 pr-4 font-semibold">Cohort</th>
                      <th className="py-2 px-3 text-right font-semibold">Users</th>
                      {Array.from({ length: 8 }, (_, i) => (
                        <th key={i} className="py-2 px-2 text-center font-semibold">W{i}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.retention.map((row) => (
                      <tr key={row.key}>
                        <td className="whitespace-nowrap py-2 pr-4 font-medium text-fg">{row.label}</td>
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

            {/* Study */}
            <section id="study" className="scroll-mt-28 space-y-4">
              <div
                aria-label="Study volume metrics"
                className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-6"
              >
                {[
                  { label: 'Repertoires', value: data.kpis.totalRepertoires, sub: `${data.repertoireColors.white} white · ${data.repertoireColors.black} black` },
                  { label: 'Moves added', value: data.kpis.totalMoves, sub: `~${data.kpis.avgMovesPerActivated} per activated user` },
                  { label: 'SRS cards', value: data.kpis.totalCards, sub: `${data.cardStates.review} in review` },
                  { label: 'Reviews (30d)', value: data.kpis.reviews30d, sub: <Delta now={data.kpis.reviews30d} prev={data.kpis.reviewsPrev30d} suffix="vs prev 30d" /> },
                  { label: 'Lapse rate (30d)', value: `${data.kpis.lapseRatePct}%`, sub: `${data.kpis.reviewsPerActiveUser30d} reviews / active user` },
                  { label: 'Deviations logged', value: data.kpis.totalDeviations, sub: `${data.kpis.totalReviews} reviews all-time` },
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
                  <SectionHead title="When people review" desc="Reviews in the last 30 days by weekday and hour. Darker = more reviews." />
                  <ReviewHeatmap grid={data.reviewHeatmap} />
                </div>
                <div className="rounded-xl border border-line bg-surface p-5 space-y-3">
                  <SectionHead title="Latest signups" desc="Newest Google accounts." />
                  {data.recentSignups.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-4 text-xs text-fg-3">No signups recorded yet.</p>
                  ) : (
                    <ul className="divide-y divide-line text-xs">
                      {data.recentSignups.map((u) => (
                        <li key={u.id} className="flex items-center justify-between gap-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-fg">{u.name || 'Unnamed'}</p>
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
                  title="Repertoire colours"
                  emptyText="No user repertoires created yet."
                  segments={[
                    { value: data.repertoireColors.white, className: 'bg-side-w border border-line-strong', label: 'White' },
                    { value: data.repertoireColors.black, className: 'bg-side-b', label: 'Black' },
                  ]}
                  items={[
                    { label: 'White', count: data.repertoireColors.white, dotClass: 'bg-side-w border border-line-strong' },
                    { label: 'Black', count: data.repertoireColors.black, dotClass: 'bg-side-b' },
                  ]}
                />
                <BreakdownCard
                  title="Card states"
                  emptyText="No FSRS cards stored yet."
                  segments={[
                    { value: data.cardStates.new, className: 'bg-fg/20', label: 'New' },
                    { value: data.cardStates.learning, className: 'bg-warn', label: 'Learning' },
                    { value: data.cardStates.review, className: 'bg-win', label: 'Review' },
                    { value: data.cardStates.relearning, className: 'bg-loss', label: 'Relearning' },
                  ]}
                  items={[
                    { label: 'New', count: data.cardStates.new, dotClass: 'bg-fg/20' },
                    { label: 'Learning', count: data.cardStates.learning, dotClass: 'bg-warn' },
                    { label: 'Review', count: data.cardStates.review, dotClass: 'bg-win' },
                    { label: 'Relearning', count: data.cardStates.relearning, dotClass: 'bg-loss' },
                  ]}
                />
                <BreakdownCard
                  title="Review ratings (30d)"
                  emptyText="No review ratings in the last 30 days."
                  segments={[
                    { value: data.ratingMix.again, className: 'bg-loss', label: 'Again' },
                    { value: data.ratingMix.hard, className: 'bg-warn', label: 'Hard' },
                    { value: data.ratingMix.good, className: 'bg-win', label: 'Good' },
                    { value: data.ratingMix.easy, className: 'bg-ink', label: 'Easy' },
                  ]}
                  items={[
                    { label: 'Again', count: data.ratingMix.again, dotClass: 'bg-loss' },
                    { label: 'Hard', count: data.ratingMix.hard, dotClass: 'bg-warn' },
                    { label: 'Good', count: data.ratingMix.good, dotClass: 'bg-win' },
                    { label: 'Easy', count: data.ratingMix.easy, dotClass: 'bg-ink' },
                  ]}
                />
                <BreakdownCard
                  title="Deviations by platform"
                  emptyText="No deviations logged yet."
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

            {/* Users */}
            <section id="users" className="scroll-mt-28 rounded-xl border border-line bg-surface p-5 space-y-3">
              <SectionHead title="All users" desc="Every account with status, activity and study totals. Search, filter and sort." />
              <UserDirectory users={data.userDirectory} now={data.generatedAt} />
            </section>

            <footer className="pb-6 text-2xs text-fg-3">
              Figures come from D1 at request time and exclude pre-sign-in legacy data. Game sync and page views are not stored on the server.
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
