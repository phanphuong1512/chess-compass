'use client';

import { GoogleSignInButton } from '@/components/study/AuthGate';
import PlayerAvatar from './PlayerAvatar';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight, Loader2, Trophy } from 'lucide-react';
import { Flame3DIcon, Trophy3DIcon } from '@/components/icons/Tactile3DIcons';
import LeagueStrip from './LeagueStrip';
import { TOP_LEAGUE } from '@/lib/progress/leagues';
import { useAuth } from '@/lib/auth/useAuth';
import { tk } from '@/lib/i18n';
import { MAX_COUNTED_PER_CARD_DAY, XP_PER_LEVEL, XP_PER_REVIEW, type LeaderboardPeriod } from '@/lib/progress/xp';
import type { LeaderboardData, LeaderboardEntry } from '@/lib/db/leaderboardRepository';

const PERIODS: Array<{ id: LeaderboardPeriod; label: string; rankLabel: string }> = [
  { id: 'week', label: tk('Week'), rankLabel: tk('Your rank · this week') },
  { id: 'month', label: tk('Month'), rankLabel: tk('Your rank · this month') },
  { id: 'all', label: tk('All-time'), rankLabel: tk('Your rank · all time') },
];

const PAGE_SIZE = 30;
const MEDAL: Record<number, string> = {
  1: 'bg-warn text-on-mark',
  2: 'bg-fg/30 text-fg',
  3: 'bg-warn/45 text-fg',
};

/** Rank number; in the week view the top three get a medal disc. */
function RankMark({ rank, medal }: { rank: number; medal: boolean }) {
  if (medal && MEDAL[rank]) {
    return <span className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums ${MEDAL[rank]}`}>{rank}</span>;
  }
  return <span className="text-center text-sm font-bold tabular-nums text-fg-2">{rank}</span>;
}

function Streak({ n }: { n: number }) {
  const { t, num } = useI18n();
  if (n <= 0) return null;
  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-bold tabular-nums text-warn" title={t('{n} day streak', { n: num(n) })}>
      <Flame3DIcon className="h-4 w-4" />
      {num(n)}
    </span>
  );
}

const PODIUM_STYLE: Record<number, { block: string; height: string; avatar: number }> = {
  1: { block: 'bg-warn text-on-mark', height: 'h-24', avatar: 76 },
  2: { block: 'bg-fg/30 text-fg', height: 'h-16', avatar: 56 },
  3: { block: 'bg-warn/45 text-fg', height: 'h-12', avatar: 56 },
};

function Podium({ entries }: { entries: LeaderboardEntry[] }) {
  const { t, num } = useI18n();
  // Second, first, third, like a real podium.
  const order = [entries[1], entries[0], entries[2]].filter(Boolean) as LeaderboardEntry[];
  return (
    <div className="flex items-end justify-center gap-2 px-4 pt-8 sm:gap-4">
      {order.map((e) => {
        const s = PODIUM_STYLE[e.rank];
        return (
          <div key={e.rank} className="flex w-28 min-w-0 flex-col items-center sm:w-36">
            <div className={`rounded-full ${e.isMe ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}>
              <PlayerAvatar avatar={e.avatar} name={e.name} size={s.avatar} />
            </div>
            <p className="mt-2 w-full truncate text-center text-sm font-bold text-fg" title={e.name}>
              {e.name}
            </p>
            <p className="text-2xs text-fg-2">{t('Lv. {n}', { n: e.level })}</p>
            <p className="mt-0.5 flex items-center gap-2 text-xs font-semibold tabular-nums text-fg">
              {t('{xp} XP', { xp: num(e.xp) })}
              <Streak n={e.streak} />
            </p>
            <div className={`mt-2 flex w-full items-start justify-center rounded-t-xl pt-2 font-narrow text-2xl font-bold ${s.block} ${s.height}`}>{e.rank}</div>
          </div>
        );
      })}
    </div>
  );
}

function LevelRing({ totalXp, level }: { totalXp: number; level: number }) {
  const { t } = useI18n();
  const r = 34;
  const c = 2 * Math.PI * r;
  const frac = (totalXp % XP_PER_LEVEL) / XP_PER_LEVEL;
  return (
    <div className="relative h-20 w-20 shrink-0" role="img" aria-label={t('Lv. {n}', { n: level })}>
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="6" className="stroke-fg/10" />
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-warn" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none" aria-hidden="true">
        <span className="text-[9px] font-bold uppercase tracking-wider text-fg-3">{t('Level')}</span>
        <span className="mt-0.5 font-narrow text-2xl font-bold tabular-nums text-fg">{level}</span>
      </span>
    </div>
  );
}

/** How XP is earned, from the constants the server counts with (lib/progress/xp.ts). */
function XpRules() {
  const { t, num } = useI18n();
  const rows: Array<[string, string]> = [
    [t('Drill review'), t('{n} XP', { n: XP_PER_REVIEW })],
    [t('Same position a day'), t('at most {n} reviews count', { n: MAX_COUNTED_PER_CARD_DAY })],
    [t('Next level'), t('every {n} XP', { n: num(XP_PER_LEVEL) })],
    [t('Day streak'), t('a review that day')],
    [t('New week'), t('Monday, 0:00 UTC')],
  ];
  return (
    <section aria-labelledby="xp-rules-h" className="rounded-2xl border border-line bg-surface p-5">
      <h2 id="xp-rules-h" className="text-sm font-bold text-fg">{t('How XP is earned')}</h2>
      <dl className="mt-2 divide-y divide-line">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-3 py-2.5 text-xs">
            <dt className="text-fg-2">{k}</dt>
            <dd className="text-right font-bold tabular-nums text-fg">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-fg-3">{t('Puzzles, endgames and game reviews do not earn XP yet.')}</p>
    </section>
  );
}

/**
 * Leaderboard of real users for the week, the month or all time. Everything comes from
 * /api/leaderboard, which counts the review logs stored on the server; every signed-in user is
 * listed under their public name (random at sign-in, editable in Settings).
 */
export default function LeaderboardView() {
  const { user, isLoading: authLoading, loginWithGoogle } = useAuth();
  const { t, num } = useI18n();
  const [period, setPeriod] = useState<LeaderboardPeriod>('week');
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [period]);
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leaderboard?period=${period}`, { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.error || `HTTP ${res.status}`);
      setData(body.data as LeaderboardData);
    } catch (err) {
      setError(err instanceof Error && err.message !== 'unauthorized' ? t('Could not load the leaderboard. Try again.') : null);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);
  useEffect(() => {
    const onRename = () => load();
    window.addEventListener('cc:leaderboard-name', onRename);
    return () => window.removeEventListener('cc:leaderboard-name', onRename);
  }, [load]);

  const shell = (children: React.ReactNode) => (
    <div className="w-full bg-canvas">
      <div className="space-y-6">{children}</div>
    </div>
  );

  if (authLoading) return shell(<Loader2 className="mx-auto h-5 w-5 animate-spin text-fg-3" aria-label={t('Loading')} />);

  if (!user) {
    return shell(
      <div className="mx-auto max-w-3xl rounded-xl border border-line bg-surface p-6 text-center">
        <Trophy className="mx-auto h-6 w-6 text-fg-3" aria-hidden="true" />
        <h1 className="mt-3 font-narrow text-2xl font-bold text-fg">{t('Leaderboard')}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-2">
          {t('Sign in to see the weekly standings. XP comes from your drill reviews, which are stored with your account.')}
        </p>
        <GoogleSignInButton onClick={loginWithGoogle} className="mt-4" />
      </div>
    );
  }

  const current = data?.period === period ? data : null;
  const me = current?.me ?? null;
  const entries = current?.entries ?? [];
  const topXp = Math.max(1, ...entries.map((e) => e.xp));
  // Only players with XP stand on the podium; a podium of zeros says nothing.
  const podium = entries.filter((e) => e.rank <= 3 && e.xp > 0);
  // Show podium for top 3 with XP on page 0 across all periods (week, month, all time).
  const isWeek = period === 'week';
  const listed = page === 0 ? entries.filter((e) => !podium.includes(e)) : entries;
  const pages = Math.max(1, Math.ceil(listed.length / PAGE_SIZE));
  const pageRows = listed.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const zone = pageRows.filter((e) => e.promotes);
  const others = pageRows.filter((e) => !e.promotes);
  const myIndex = listed.findIndex((e) => e.isMe);
  const myPage = myIndex >= 0 ? Math.floor(myIndex / PAGE_SIZE) : null;
  const row = (e: LeaderboardEntry) => (
    <li
      key={e.rank}
      className={`grid grid-cols-[2rem_2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2.5 sm:grid-cols-[2.5rem_2.25rem_minmax(0,1fr)_3.5rem_5rem] sm:px-3 ${
        e.isMe ? 'bg-ink/10' : ''
      }`}
    >
      <RankMark rank={e.rank} medal={isWeek} />
      <PlayerAvatar avatar={e.avatar} name={e.name} size={36} />
      <div className="min-w-0">
        <p className="flex items-baseline gap-2">
          <span className="truncate text-sm font-bold text-fg">{e.name}</span>
          <span className="shrink-0 text-2xs text-fg-3">{t('Lv. {n}', { n: e.level })}</span>
          {e.isMe && <span className="shrink-0 text-2xs font-bold text-ink">{t('YOU')}</span>}
        </p>
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-fg/10" aria-hidden="true">
          <span className="block h-full rounded-full bg-warn" style={{ width: `${(e.xp / topXp) * 100}%` }} />
        </span>
      </div>
      <span className="hidden justify-end sm:flex">
        <Streak n={e.streak} />
      </span>
      <span className="text-right text-sm font-bold tabular-nums text-fg">{num(e.xp)}</span>
    </li>
  );
  const periodInfo = PERIODS.find((p) => p.id === period)!;

  return shell(
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-3 font-narrow text-3xl font-bold text-fg">
          <Trophy3DIcon className="h-8 w-8" />
          {t('Leaderboard')}
        </h1>
        <div role="radiogroup" aria-label={t('Period')} className="inline-flex rounded-xl border border-line bg-sunken p-1">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={period === p.id}
              onClick={() => setPeriod(p.id)}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
                period === p.id ? 'bg-surface text-fg' : 'text-fg-2 hover:text-fg'
              }`}
            >
              {t(p.label)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-loss">
          {error}
        </p>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {loading && !current ? (
            <div className="flex justify-center p-10">
              <Loader2 className="h-5 w-5 animate-spin text-fg-3" aria-label={t('Loading')} />
            </div>
          ) : entries.length === 0 ? (
            <p className="p-8 text-center text-sm text-fg-2">{t('No players yet.')}</p>
          ) : (
            <>
              {isWeek && current && (
                <div className="border-b border-line p-3 sm:p-4">
                  <LeagueStrip league={current.league} promoteCount={current.promoteCount} weekEndsAt={current.weekEndsAt} isTop={current.league >= TOP_LEAGUE} />
                </div>
              )}
              {page === 0 && podium.length > 0 && (
                <div className="border-b border-line">
                  <Podium entries={podium} />
                </div>
              )}
              <div className="p-2 sm:p-3">
                {zone.length > 0 && (
                  <div className="relative mb-2 mt-3 rounded-xl border border-win/40 bg-win/[0.06]">
                    <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-win/40 bg-surface px-3 py-0.5 text-2xs font-bold text-win">
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                      {t('Promotion zone')}
                    </span>
                    <ol className="divide-y divide-win/15 pt-1">{zone.map(row)}</ol>
                  </div>
                )}
                {others.length > 0 && <ol className="divide-y divide-line">{others.map(row)}</ol>}
              </div>
              {pages > 1 && (
                <nav aria-label={t('Pages')} className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs">
                  <span className="tabular-nums text-fg-2">
                    {t('{from}-{to} of {n} players', { from: num(page * PAGE_SIZE + 1), to: num(Math.min(listed.length, (page + 1) * PAGE_SIZE)), n: num(listed.length) })}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {myPage !== null && myPage !== page && (
                      <button type="button" onClick={() => setPage(myPage)} className="mr-1 font-semibold text-ink hover:text-ink-strong">
                        {t('My position')}
                      </button>
                    )}
                    <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-tactile flex h-8 w-8 items-center justify-center disabled:opacity-40" aria-label={t('Previous')}>
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[3.5rem] text-center font-semibold tabular-nums text-fg">{t('{n}/{total}', { n: page + 1, total: pages })}</span>
                    <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="btn-tactile flex h-8 w-8 items-center justify-center disabled:opacity-40" aria-label={t('Next')}>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </span>
                </nav>
              )}
            </>
          )}
        </div>

        <div className="space-y-5">
        {me && (
          <aside className="rounded-2xl border border-warn/40 bg-surface p-5">
            <p className="text-2xs font-bold uppercase tracking-widest text-fg-3">{t(periodInfo.rankLabel)}</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="font-narrow text-xl font-bold leading-tight text-fg xl:text-2xl">{me.xp > 0 && me.rank ? `#${num(me.rank)}` : t('Not ranked yet')}</p>
              <LevelRing totalXp={me.totalXp} level={me.level} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
              <div>
                <dt className="text-2xs text-fg-3">XP</dt>
                <dd className="text-sm font-bold tabular-nums text-fg">{num(me.xp)}</dd>
              </div>
              <div>
                <dt className="text-2xs text-fg-3">{t('Day streak')}</dt>
                <dd className="text-sm font-bold tabular-nums text-fg">{t('{n}d', { n: me.streak })}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-fg-2">
              {me.xp > 0 ? t('You appear as {name}. Change it in Settings.', { name: me.name }) : t('Earn XP by reviewing your drills to get a rank.')}
            </p>
            <p className="mt-1 text-xs tabular-nums text-fg-2">
              {t('{xp} XP to level {n}', { xp: num(XP_PER_LEVEL - (me.totalXp % XP_PER_LEVEL)), n: me.level + 1 })}
            </p>
          </aside>
        )}
        <XpRules />
        </div>
      </div>
    </>
  );
}
