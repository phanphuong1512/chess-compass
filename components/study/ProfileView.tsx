'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { Flame, Hash, Medal, Sparkles, Trophy } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { db } from '@/lib/db';
import { bestStreakFor, utcDay, XP_PER_LEVEL } from '@/lib/progress/xp';
import { reviewHeatmap, type HeatmapCell } from '@/lib/progress/heatmap';
import { AchievementGrid, useAchievements } from './AchievementsView';
import { useMyProgress } from './useMyProgress';

const HEAT_CLASS: Record<HeatmapCell['level'], string> = {
  0: 'bg-fg/[0.07]',
  1: 'bg-ink/25',
  2: 'bg-ink/50',
  3: 'bg-ink/75',
  4: 'bg-ink',
};

function Chip({ Icon, children, title }: { Icon: React.ElementType; children: React.ReactNode; title: string }) {
  return (
    <span title={title} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-sunken px-2.5 py-1 text-xs font-semibold tabular-nums text-fg">
      <Icon className="h-3.5 w-3.5 text-fg-2" aria-hidden="true" />
      {children}
    </span>
  );
}

/** The signed-in user's level, streaks, review heatmap and milestones; all from real data. */
export default function ProfileView() {
  const { t, tag, num } = useI18n();
  const { user } = useAuth();
  const me = useMyProgress(user?.id ?? null);
  const reviewLogs = useLiveQuery(() => db.reviewLogs.toArray()) ?? [];
  const achievements = useAchievements();

  const reviewedAt = useMemo(() => reviewLogs.map((l) => l.reviewedAt).filter((x) => Number.isFinite(x)), [reviewLogs]);
  const heat = useMemo(() => reviewHeatmap(reviewedAt, Date.now()), [reviewedAt]);
  // Same UTC-day rule as the server streak, so the two streak chips agree.
  const bestStreak = useMemo(() => Math.max(bestStreakFor(reviewedAt.map(utcDay)), me?.streak ?? 0), [reviewedAt, me?.streak]);

  const dayFmt = useMemo(() => new Intl.DateTimeFormat(tag, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), [tag]);
  const monthFmt = useMemo(() => new Intl.DateTimeFormat(tag, { month: 'short' }), [tag]);
  const unlocked = achievements.filter((a) => a.unlocked).length;
  // On narrow screens the heatmap scrolls; start at the most recent weeks.
  const scrollRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [heat]);

  if (!user) return null;
  const name = me?.name || user.name || user.email;
  const xpInLevel = me ? me.totalXp % XP_PER_LEVEL : 0;

  // Month label above the first week column that starts in a new month.
  const monthLabels = heat.weeks.map((w, i) => {
    const m = new Date(w[0].date).getMonth();
    // No label in the last two columns: it would be cut off at the edge.
    if (i > heat.weeks.length - 3) return '';
    return i === 0 || m !== new Date(heat.weeks[i - 1][0].date).getMonth() ? monthFmt.format(w[0].date) : '';
  });

  return (
    <div className="w-full bg-canvas p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center">
          {user.picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.picture} alt="" width={72} height={72} referrerPolicy="no-referrer" className="h-[72px] w-[72px] shrink-0 rounded-full object-cover ring-2 ring-line" />
          ) : (
            <span aria-hidden="true" className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-fg text-2xl font-bold text-canvas">
              {name[0].toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-narrow text-2xl font-bold text-fg">{name}</h1>
            {me && (
              <div className="mt-1 flex items-center gap-3">
                <span className="text-sm font-semibold text-warn">{t('Lv. {n}', { n: me.level })}</span>
                <span
                  className="h-1.5 w-40 overflow-hidden rounded-full bg-fg/10"
                  role="progressbar"
                  aria-label={t('Progress to level {n}', { n: me.level + 1 })}
                  aria-valuemin={0}
                  aria-valuemax={XP_PER_LEVEL}
                  aria-valuenow={xpInLevel}
                >
                  <span className="block h-full rounded-full bg-warn" style={{ width: `${(xpInLevel / XP_PER_LEVEL) * 100}%` }} />
                </span>
                <span className="text-2xs tabular-nums text-fg-2">
                  {num(xpInLevel)} / {num(XP_PER_LEVEL)}
                </span>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {me?.rank != null && (
                <Chip Icon={Hash} title={t('Weekly rank')}>
                  {num(me.rank)}
                </Chip>
              )}
              {me && (
                <Chip Icon={Sparkles} title={t('Total XP')}>
                  {t('{xp} XP', { xp: num(me.totalXp) })}
                </Chip>
              )}
              <Chip Icon={Flame} title={t('Current streak')}>
                {t('{n} day streak', { n: num(me?.streak ?? 0) })}
              </Chip>
              <Chip Icon={Trophy} title={t('Best streak')}>
                {t('Best: {n} days', { n: num(bestStreak) })}
              </Chip>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-fg">{t('Reviews in the last year')}</h2>
            <span className="text-xs tabular-nums text-fg-2">
              {t('{n} reviews on {d} days', { n: num(heat.total), d: num(heat.activeDays) })}
            </span>
          </div>
          <div ref={scrollRef} className="mt-4 overflow-x-auto pb-1">
            <div className="grid min-w-[40rem] gap-[3px]" style={{ gridTemplateColumns: `repeat(${heat.weeks.length}, minmax(0, 1fr))` }}>
              {monthLabels.map((label, i) => (
                <span key={`m${i}`} className="h-4 overflow-visible whitespace-nowrap text-[10px] leading-4 text-fg-3">
                  {label}
                </span>
              ))}
              {heat.weeks.map((week, w) => (
                <div key={w} className="grid grid-rows-7 gap-[3px]" style={{ gridColumn: w + 1, gridRow: 2 }}>
                  {week.map((cell) =>
                    cell.future ? (
                      <span key={cell.date} className="aspect-square w-full" />
                    ) : (
                      <span
                        key={cell.date}
                        title={t('{n} reviews · {date}', { n: num(cell.count), date: dayFmt.format(cell.date) })}
                        className={`aspect-square w-full rounded-[2px] ${HEAT_CLASS[cell.level]}`}
                      />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-end gap-1.5 text-2xs text-fg-3">
            {t('Less')}
            {([0, 1, 2, 3, 4] as const).map((l) => (
              <span key={l} className={`h-[11px] w-[11px] rounded-[2px] ${HEAT_CLASS[l]}`} />
            ))}
            {t('More')}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-fg">
              <Medal className="h-4 w-4 text-fg-2" aria-hidden="true" />
              {t('Achievements')}
              <span className="text-xs font-semibold tabular-nums text-fg-2">
                {unlocked} / {achievements.length}
              </span>
            </h2>
            <Link href="/achievements" className="text-xs font-semibold text-ink hover:underline">
              {t('View all')}
            </Link>
          </div>
          <AchievementGrid achievements={achievements} />
        </section>
      </div>
    </div>
  );
}
