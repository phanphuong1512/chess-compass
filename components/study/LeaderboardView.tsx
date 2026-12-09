'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Flame, Loader2, LogIn, Trophy } from 'lucide-react';
import { useAuth } from '@/lib/auth/useAuth';
import { MAX_COUNTED_PER_CARD_DAY, XP_PER_LEVEL, XP_PER_REVIEW } from '@/lib/progress/xp';
import type { LeaderboardData } from '@/lib/db/leaderboardRepository';

const weekLabel = (start: number) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(start);

/**
 * Weekly leaderboard of real users. Everything comes from /api/leaderboard, which counts the
 * review logs stored on the server; users appear only after choosing a public name.
 */
export default function LeaderboardView() {
  const { user, isLoading: authLoading, loginWithGoogle } = useAuth();
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/leaderboard', { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.error || `HTTP ${res.status}`);
      setData(body.data as LeaderboardData);
    } catch (err) {
      setError(err instanceof Error && err.message !== 'unauthorized' ? 'Could not load the leaderboard. Try again.' : null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const saveName = async (name: string | null) => {
    setSaving(true);
    setNameError(null);
    try {
      const res = await fetch('/api/leaderboard', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const body = await res.json();
      if (!res.ok || !body.success) {
        setNameError(body.error || 'Could not save the name.');
        return;
      }
      setNameInput('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className="w-full min-h-[calc(100dvh-3.5rem)] bg-canvas p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-5">{children}</div>
    </div>
  );

  const rules = (
    <p className="text-xs text-fg-3">
      {XP_PER_REVIEW} XP per drill review, at most {MAX_COUNTED_PER_CARD_DAY} reviews of the same position a day. The week starts Monday
      00:00 UTC. Level goes up every {XP_PER_LEVEL.toLocaleString('en-US')} XP earned in total. Streak counts consecutive days with a review.
    </p>
  );

  if (authLoading) return shell(<Loader2 className="mx-auto h-5 w-5 animate-spin text-fg-3" aria-label="Loading" />);

  if (!user) {
    return shell(
      <div className="rounded-xl border border-line bg-surface p-6 text-center">
        <Trophy className="mx-auto h-6 w-6 text-fg-3" aria-hidden="true" />
        <h1 className="mt-3 font-narrow text-2xl font-bold text-fg">Weekly leaderboard</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-2">
          Sign in to see the weekly standings. XP comes from your drill reviews, which are stored with your account.
        </p>
        <button
          type="button"
          onClick={loginWithGoogle}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink hover:bg-ink-strong"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Sign in with Google
        </button>
      </div>
    );
  }

  const me = data?.me;

  return shell(
    <>
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-narrow text-2xl font-bold text-fg">Weekly leaderboard</h1>
          <p className="mt-1 text-xs text-fg-2">{data ? `Week of ${weekLabel(data.weekStart)}` : ' '}</p>
        </div>
        {me && (
          <dl className="grid grid-cols-4 gap-4 text-right">
            {[
              ['Rank', me.rank ? `#${me.rank}` : '–'],
              ['This week', `${me.weeklyXp.toLocaleString('en-US')} XP`],
              ['Level', String(me.level)],
              ['Streak', `${me.streak} d`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-2xs text-fg-3">{k}</dt>
                <dd className="text-sm font-bold tabular-nums text-fg">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {me && (
        <div className="rounded-xl border border-line bg-surface p-4">
          {me.name ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-fg-2">
                You appear as <span className="font-semibold text-fg">{me.name}</span>.
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveName(null)}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg-2 hover:text-fg disabled:opacity-60"
              >
                Leave the leaderboard
              </button>
            </div>
          ) : (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                saveName(nameInput);
              }}
            >
              <p className="text-sm text-fg-2">
                You are not on the leaderboard. Choose a public name to join: other signed-in users will see that name with your weekly XP,
                level and streak. Your Google name, email and picture are never shown.
              </p>
              <div className="flex gap-2">
                <input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Public name"
                  aria-label="Public name"
                  maxLength={20}
                  className="min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-3 focus:border-ink"
                />
                <button
                  type="submit"
                  disabled={saving || !nameInput.trim()}
                  className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink hover:bg-ink-strong disabled:opacity-60"
                >
                  Join
                </button>
              </div>
            </form>
          )}
          {nameError && (
            <p role="alert" className="mt-2 text-xs text-loss">
              {nameError}
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-loss">
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading && !data ? (
          <div className="flex justify-center p-8">
            <Loader2 className="h-5 w-5 animate-spin text-fg-3" aria-label="Loading" />
          </div>
        ) : data && data.entries.length === 0 ? (
          <p className="p-6 text-center text-sm text-fg-2">Nobody has joined the leaderboard yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-2xs text-fg-3">
                <th className="w-14 px-4 py-2 font-medium">#</th>
                <th className="px-2 py-2 font-medium">Player</th>
                <th className="px-2 py-2 text-right font-medium">Level</th>
                <th className="px-2 py-2 text-right font-medium">Streak</th>
                <th className="px-4 py-2 text-right font-medium">XP this week</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.entries.map((e) => (
                <tr key={e.name} className={e.isMe ? 'bg-ink/10' : undefined}>
                  <td className="px-4 py-2.5 tabular-nums text-fg-2">{e.rank}</td>
                  <td className="px-2 py-2.5 font-semibold text-fg">
                    {e.name}
                    {e.isMe && <span className="ml-2 text-2xs font-bold text-ink">YOU</span>}
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-fg-2">{e.level}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-fg-2">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
                      {e.streak}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold tabular-nums text-fg">{e.weeklyXp.toLocaleString('en-US')}</td>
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
