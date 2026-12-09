import React from 'react';
import {
  ColumnChart,
  LegendDot,
  Meter,
  StackedBar,
  type Segment,
} from '@/components/study/charts';
import type { AdminDashboardData } from '@/lib/admin/metrics';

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
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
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
    <div className="min-h-screen bg-canvas text-fg">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-baseline gap-2.5">
            <span className="font-narrow text-base font-bold tracking-tight text-fg">
              Chess Compass
            </span>
            <span className="text-xs text-fg-3">Admin</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-fg-2">
            <span className="hidden sm:inline">Signed in as {adminEmail}</span>
            <span className="tabular-nums text-fg-3">Generated {generatedLabel}</span>
            <a
              href="/repertoire"
              className="rounded-lg border border-line-strong px-2.5 py-1 text-xs font-medium text-fg hover:border-ink hover:text-ink"
            >
              Back to app
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6">
        {error || !data ? (
          <section className="rounded-xl border border-line bg-surface p-6">
            <h1 className="font-narrow text-2xl font-bold text-fg">Product overview</h1>
            <p className="mt-2 text-sm text-loss">{error ?? 'Metrics unavailable.'}</p>
          </section>
        ) : (
          <>
            <div className="space-y-1">
              <h1 className="font-narrow text-2xl font-bold tracking-tight text-fg">
                Product overview
              </h1>
              <p className="text-sm text-fg-2 tabular-nums">{data.headline}</p>
            </div>

            {/* Primary User KPIs */}
            {(() => {
              const delta = data.kpis.newUsers7d - data.kpis.newUsersPrev7d;
              const deltaClass =
                delta > 0 ? 'text-win' : delta < 0 ? 'text-loss' : 'text-fg-3';
              const deltaText = `${delta >= 0 ? '+' : ''}${delta} vs prev 7d (${data.kpis.newUsersPrev7d})`;

              const primaryCells = [
                {
                  label: 'Total users',
                  value: String(data.kpis.totalUsers),
                  sub: 'Google accounts',
                  subClass: 'text-fg-3',
                },
                {
                  label: 'New users (7d)',
                  value: String(data.kpis.newUsers7d),
                  sub: deltaText,
                  subClass: deltaClass,
                },
                {
                  label: 'Active today (DAU)',
                  value: String(data.kpis.dau),
                  sub: 'Since midnight UTC+7',
                  subClass: 'text-fg-3',
                },
                {
                  label: 'Active 7d (WAU)',
                  value: String(data.kpis.wau),
                  sub: `MAU ${data.kpis.mau}`,
                  subClass: 'text-fg-3',
                },
                {
                  label: 'Stickiness',
                  value: `${data.kpis.stickinessPct}%`,
                  sub: 'DAU / MAU',
                  subClass: 'text-fg-3',
                },
                {
                  label: 'Activation',
                  value: `${data.kpis.activationPct}%`,
                  sub: 'Users with a repertoire',
                  subClass: 'text-fg-3',
                },
              ];

              const productCells = [
                { label: 'Repertoires', value: data.kpis.totalRepertoires },
                { label: 'Positions added (moves)', value: data.kpis.totalMoves },
                { label: 'SRS cards', value: data.kpis.totalCards },
                { label: 'Reviews (30d)', value: data.kpis.reviews30d },
                { label: 'Deviations logged', value: data.kpis.totalDeviations },
              ];

              return (
                <>
                  <section
                    aria-label="Key user metrics"
                    className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3 xl:grid-cols-6"
                  >
                    {primaryCells.map((cell) => (
                      <div key={cell.label} className="bg-surface p-4">
                        <p className="text-xs text-fg-2">{cell.label}</p>
                        <p className="mt-1 font-narrow text-3xl font-bold leading-none text-fg tabular-nums">
                          {cell.value}
                        </p>
                        <p className={`mt-2 text-2xs tabular-nums ${cell.subClass}`}>{cell.sub}</p>
                      </div>
                    ))}
                  </section>

                  <section
                    aria-label="Study volume metrics"
                    className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-5"
                  >
                    {productCells.map((cell) => (
                      <div key={cell.label} className="bg-surface p-4">
                        <p className="text-xs text-fg-2">{cell.label}</p>
                        <p className="mt-1 font-narrow text-2xl font-bold leading-none text-fg tabular-nums">
                          {cell.value}
                        </p>
                      </div>
                    ))}
                  </section>
                </>
              );
            })()}

            {/* Daily Trends & Funnel */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className="rounded-xl border border-line bg-surface p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-fg">Signups per day</h2>
                  <p className="text-xs text-fg-2">
                    New Google accounts created per day over the last 30 days (UTC+7).
                  </p>
                </div>
                <ColumnChart
                  data={data.signupsDaily}
                  height={120}
                  label="Signups per day, last 30 days"
                  emptyText="No signups in the last 30 days."
                />
              </section>

              <section className="rounded-xl border border-line bg-surface p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-fg">Active users per day</h2>
                  <p className="text-xs text-fg-2">
                    Active = signed in or studied that day. Browsing alone is not recorded.
                  </p>
                </div>
                <ColumnChart
                  data={data.activeDaily}
                  height={120}
                  label="Active users per day, last 30 days"
                  emptyText="No recorded user activity in the last 30 days."
                />
              </section>

              <section className="rounded-xl border border-line bg-surface p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-fg">Reviews per day</h2>
                  <p className="text-xs text-fg-2">
                    FSRS review logs submitted across all signed-in accounts over 30 days.
                  </p>
                </div>
                <ColumnChart
                  data={data.reviewsDaily}
                  height={120}
                  label="Reviews per day, last 30 days"
                  emptyText="No reviews logged in the last 30 days."
                />
              </section>

              <section className="rounded-xl border border-line bg-surface p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-fg">Activation funnel</h2>
                  <p className="text-xs text-fg-2">
                    Share of signed-up accounts reaching each preparation milestone.
                  </p>
                </div>
                {data.kpis.totalUsers === 0 ? (
                  <div className="rounded-lg border border-dashed border-line p-5 text-xs text-fg-3">
                    Funnel milestones will populate once the first user signs up.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.funnel.map((step) => (
                      <div key={step.label} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-medium text-fg">{step.label}</span>
                          <span className="text-fg-2 tabular-nums">
                            <span className="font-semibold text-fg">{step.count}</span> ({step.pct}%)
                          </span>
                        </div>
                        <Meter
                          value={step.pct}
                          max={100}
                          label={`${step.label}: ${step.count} users (${step.pct}%)`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Weekly Retention Cohorts */}
            <section className="rounded-xl border border-line bg-surface p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-fg">Weekly retention</h2>
                <p className="text-xs text-fg-2">
                  Percentage of each weekly signup cohort active in week 0 through week 7 (Monday start, UTC+7).
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-line text-fg-2">
                      <th className="py-2 pr-4 font-medium">Cohort</th>
                      <th className="py-2 px-3 text-right font-medium">Users</th>
                      {Array.from({ length: 8 }, (_, i) => (
                        <th key={i} className="py-2 px-2 text-center font-medium">
                          W{i}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.retention.map((row) => (
                      <tr key={row.key}>
                        <td className="whitespace-nowrap py-2 pr-4 font-medium text-fg">
                          {row.label}
                        </td>
                        <td className="py-2 px-3 text-right text-fg-2">{row.size}</td>
                        {row.weeks.map((pct, idx) => (
                          <td key={idx} className="p-1 text-center">
                            <span
                              className={`block rounded-md px-2 py-1 ${cohortCellClass(
                                row.size === 0 ? null : pct
                              )}`}
                            >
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

            {/* Mixes */}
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

            {/* User Activity & Recent Signups */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <section className="rounded-xl border border-line bg-surface p-5 space-y-3 xl:col-span-2">
                <div>
                  <h2 className="text-sm font-semibold text-fg">Most active users</h2>
                  <p className="text-xs text-fg-2">
                    Top accounts ordered by logged reviews, repertoire moves, and latest activity.
                  </p>
                </div>
                {data.topUsers.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-line p-4 text-xs text-fg-3">
                    No user accounts recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs tabular-nums">
                      <thead>
                        <tr className="border-b border-line text-fg-2">
                          <th className="py-2 pr-3 font-medium">User</th>
                          <th className="py-2 px-3 font-medium">Joined</th>
                          <th className="py-2 px-3 font-medium">Last active</th>
                          <th className="py-2 px-3 text-right font-medium">Active days (30d)</th>
                          <th className="py-2 px-3 text-right font-medium">Repertoires</th>
                          <th className="py-2 px-3 text-right font-medium">Moves</th>
                          <th className="py-2 pl-3 text-right font-medium">Reviews</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {data.topUsers.map((u) => (
                          <tr key={u.id}>
                            <td className="py-2.5 pr-3">
                              <p className="font-medium text-fg">{u.name || 'Unnamed'}</p>
                              <p className="text-2xs text-fg-3">{u.email}</p>
                            </td>
                            <td className="whitespace-nowrap py-2.5 px-3 text-fg-2">
                              {formatDate(u.createdAt)}
                            </td>
                            <td className="whitespace-nowrap py-2.5 px-3 text-fg-2">
                              {formatDate(u.lastActive)}
                            </td>
                            <td className="py-2.5 px-3 text-right text-fg">{u.activeDays30}</td>
                            <td className="py-2.5 px-3 text-right text-fg">{u.repertoires}</td>
                            <td className="py-2.5 px-3 text-right text-fg">{u.moves}</td>
                            <td className="py-2.5 pl-3 text-right font-semibold text-fg">
                              {u.reviews}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-line bg-surface p-5 space-y-3">
                <div>
                  <h2 className="text-sm font-semibold text-fg">Latest signups</h2>
                  <p className="text-xs text-fg-2">Newest Google accounts by registration date.</p>
                </div>
                {data.recentSignups.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-line p-4 text-xs text-fg-3">
                    No signups recorded yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-line text-xs">
                    {data.recentSignups.map((u) => (
                      <li key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-fg">{u.name || 'Unnamed'}</p>
                          <p className="truncate text-2xs text-fg-3">{u.email}</p>
                        </div>
                        <span className="shrink-0 text-fg-2 tabular-nums">
                          {formatDate(u.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <footer className="text-2xs text-fg-3">
              Figures come from D1 at request time and exclude pre-sign-in legacy data. Game sync and page views are not stored on the server.
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
