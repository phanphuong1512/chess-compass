'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useState } from 'react';
import { Flame, Loader2, LogIn, Trophy } from 'lucide-react';
import { useAuth } from '@/lib/auth/useAuth';
import { MAX_COUNTED_PER_CARD_DAY, XP_PER_LEVEL, XP_PER_REVIEW } from '@/lib/progress/xp';
import type { LeaderboardData } from '@/lib/db/leaderboardRepository';

const weekLabel = (start: number, tag: string) =>
  new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(start);

/**
 * Weekly leaderboard of real users. Everything comes from /api/leaderboard, which counts the
 * review logs stored on the server; every signed-in user is listed under their public name
 * (random at sign-in, editable in the account menu).
 */
export default function LeaderboardView() {
  const { user, isLoading: authLoading, loginWithGoogle } = useAuth();
  const { t, num, tag } = useI18n();
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/leaderboard', { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.error || `HTTP ${res.status}`);
      setData(body.data as LeaderboardData);
    } catch (err) {
      setError(err instanceof Error && err.message !== 'unauthorized' ? t('Could not load the leaderboard. Try again.') : null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);
  useEffect(() => {
    const onRename = () => load();
    window.addEventListener('cc:leaderboard-name', onRename);
    return () => window.removeEventListener('cc:leaderboard-name', onRename);
  }, [load]);


  const shell = (children: React.ReactNode) => (
    <div className="w-full min-h-[calc(100dvh-3.5rem)] bg-canvas p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-5">{children}</div>
    </div>
  );

  const rules = (
    <p className="text-xs text-fg-3">
      {t('{xp} XP per drill review, at most {max} reviews of the same position a day. The week starts Monday 00:00 UTC. Level goes up every {level} XP earned in total. Streak counts consecutive days with a review.', { xp: XP_PER_REVIEW, max: MAX_COUNTED_PER_CARD_DAY, level: num(XP_PER_LEVEL) })}
    </p>
  );

  if (authLoading) return shell(<Loader2 className="mx-auto h-5 w-5 animate-spin text-fg-3" aria-label={t('Loading')} />);

  if (!user) {
    return shell(
      <div className="rounded-xl border border-line bg-surface p-6 text-center">
        <Trophy className="mx-auto h-6 w-6 text-fg-3" aria-hidden="true" />
        <h1 className="mt-3 font-narrow text-2xl font-bold text-fg">{t('Weekly leaderboard')}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-2">
          {t('Sign in to see the weekly standings. XP comes from your drill reviews, which are stored with your account.')}
        </p>
        <button
          type="button"
          onClick={loginWithGoogle}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink hover:bg-ink-strong"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          {t('Sign in with Google')}
        </button>
      </div>
    );
  }

  const me = data?.me;

  return shell(
    <>
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-narrow text-2xl font-bold text-fg">{t('Weekly leaderboard')}</h1>
          <p className="mt-1 text-xs text-fg-2">
            {data ? t('Week of {date} · you appear as {name} (change it in the account menu)', { date: weekLabel(data.weekStart, tag), name: data.me.name }) : ' '}
          </p>
        </div>
        {me && (
          <dl className="grid grid-cols-4 gap-4 text-right">
            {[
              [t('Rank'), me.rank ? `#${me.rank}` : '–'],
              [t('This week'), `${num(me.weeklyXp)} XP`],
              [t('Level'), String(me.level)],
              [t('Day streak'), t('{n}d', { n: me.streak })],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-2xs text-fg-3">{k}</dt>
                <dd className="text-sm font-bold tabular-nums text-fg">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>


      {error && (
        <p role="alert" className="text-sm text-loss">
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading && !data ? (
          <div className="flex justify-center p-8">
            <Loader2 className="h-5 w-5 animate-spin text-fg-3" aria-label={t('Loading')} />
          </div>
        ) : data && data.entries.length === 0 ? (
          <p className="p-6 text-center text-sm text-fg-2">{t('No players yet.')}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-2xs text-fg-3">
                <th className="w-14 px-4 py-2 font-medium">#</th>
                <th className="px-2 py-2 font-medium">{t('Player')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('Level')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('Day streak')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('XP this week')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.entries.map((e) => (
                <tr key={e.rank} className={e.isMe ? 'bg-ink/10' : undefined}>
                  <td className="px-4 py-2.5 tabular-nums text-fg-2">{e.rank}</td>
                  <td className="px-2 py-2.5 font-semibold text-fg">
                    {e.name}
                    {e.isMe && <span className="ml-2 text-2xs font-bold text-ink">{t('YOU')}</span>}
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-fg-2">{e.level}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-fg-2">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
                      {e.streak}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold tabular-nums text-fg">{num(e.weeklyXp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {rules}
    </>
  );
}
