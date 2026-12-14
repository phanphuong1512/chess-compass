'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, X } from 'lucide-react';
import { Flame3DIcon } from '@/components/icons/Tactile3DIcons';
import { db } from '@/lib/db';
import { useAuth } from '@/lib/auth/useAuth';
import { utcDay } from '@/lib/progress/xp';
import { streakCardFor, streakState, type StreakCardKind } from '@/lib/progress/streakWeek';

const SHOW_MS = 9000;

/**
 * Bottom-right streak card: appears once a day after the first review ("Streak of N days", the last
 * seven days with today last), and in the evening when the streak would be lost without a review today.
 * Built from the review log in this browser, with the leaderboard's UTC-day rule.
 */
export default function StreakCard() {
  const { t, tp, locale } = useI18n();
  const { user } = useAuth();
  const logs = useLiveQuery(() => (user ? db.reviewLogs.toArray() : []), [user?.id]);
  const [kind, setKind] = useState<StreakCardKind | null>(null);
  const [serverStreak, setServerStreak] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!user?.id) return;
    const cacheKey = `cc_streak_server:${user.id}`;
    try {
      const cached = Number(sessionStorage.getItem(cacheKey) || '0');
      if (Number.isFinite(cached) && cached > 0) setServerStreak(cached);
    } catch {}
    let alive = true;
    fetch('/api/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { data?: { streak?: number } } | null) => {
        const s = body?.data?.streak;
        if (alive && typeof s === 'number' && s >= 0) {
          setServerStreak(s);
          try {
            sessionStorage.setItem(cacheKey, String(s));
          } catch {}
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user?.id, kind]);

  // Re-check every few minutes, so the evening reminder can appear on a page left open.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5 * 60_000);
    return () => window.clearInterval(id);
  }, []);

  const state = useMemo(() => streakState((logs ?? []).map((l) => l.reviewedAt), logs ? Date.now() : now), [logs, now]);
  const key = user ? `cc_streak_card:${user.id}` : null;

  useEffect(() => {
    if (!key || !logs || kind) return;
    let shown: { extended?: number; atRisk?: number } = {};
    try {
      shown = JSON.parse(localStorage.getItem(key) || '{}') ?? {};
    } catch {}
    const today = utcDay(Date.now());
    const next = streakCardFor(state, shown, today, new Date().getHours());
    if (!next) return;
    setKind(next);
    try {
      localStorage.setItem(key, JSON.stringify({ ...shown, [next === 'extended' ? 'extended' : 'atRisk']: today }));
    } catch {}
  }, [key, logs, state, kind]);

  const dayLabel = useMemo(() => {
    const f = new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' });
    return (day: number) => f.format(new Date(day * 86_400_000));
  }, [locale]);

  if (!kind || !user) return null;
  const close = () => setKind(null);
  const extended = kind === 'extended';
  const displayStreak = Math.max(state.streak, serverStreak);
  const displayBest = Math.max(state.best, displayStreak);
  const endIdx = state.reviewedToday ? state.week.length - 1 : state.week.length - 2;
  const serverBackfillStart =
    displayStreak > state.streak ? Math.max(0, endIdx - displayStreak + 1) : state.week.length;

  return (
    <div
      role="status"
      aria-live="polite"
      className="group/streak fixed bottom-24 right-4 z-[105] w-[min(23rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line-strong bg-raised text-fg shadow-2xl sm:bottom-[6.5rem] sm:right-8"
    >
      <div className="flex items-center gap-3.5 p-3.5 pr-3">
        <div className="relative shrink-0">
          <Flame3DIcon className="h-14 w-14" />
          <span className="absolute -bottom-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-raised bg-warn px-1 text-2xs font-bold tabular-nums text-on-mark shadow-[0_2px_0_#925B05]">
            {displayStreak}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-fg">
                {extended ? tp(displayStreak, 'Streak of {n} day', 'Streak of {n} days') : tp(displayStreak, 'Keep your {n}-day streak', 'Keep your {n}-day streak')}
              </p>
              <p className="truncate text-2xs text-fg-2">
                {extended
                  ? displayBest > displayStreak
                    ? t('Best: {n} days. Come back tomorrow to keep it going.', { n: displayBest })
                    : t('Your best yet. Come back tomorrow to keep it going.')
                  : t('Review one position today, or it starts again from zero.')}
              </p>
            </div>
            <button type="button" onClick={close} aria-label={t('Close')} className="-mr-1 -mt-1 shrink-0 rounded-md p-1 text-fg-3 hover:bg-fg/5 hover:text-fg">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <ol className="mt-2 grid grid-cols-7 gap-1" aria-label={t('Last 7 days')}>
            {state.week.map((d, idx) => {
              const active = d.active || (idx >= serverBackfillStart && idx <= endIdx);
              return (
                <li key={d.day} className="flex flex-col items-center gap-1">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full ${
                      active
                        ? 'bg-warn text-on-mark shadow-[0_2.5px_0_#925B05,inset_0_1px_0_rgba(255,255,255,0.28)]'
                        : d.isToday
                        ? 'border-2 border-dashed border-warn/60 shadow-[0_2px_0_var(--line-strong)]'
                        : 'bg-fg/[0.08] shadow-[0_2px_0_var(--line-strong)]'
                    }`}
                    aria-label={active ? t('Reviewed') : t('No review')}
                  >
                    {active && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                  </span>
                  <span className={`text-2xs leading-none ${d.isToday ? 'font-bold text-warn' : 'text-fg-3'}`}>{dayLabel(d.day)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      {/* Time left before the card hides itself; hovering pauses it. */}
      <div className="h-1 bg-fg/[0.06]">
        <div
          className="h-full origin-left bg-warn group-hover/streak:[animation-play-state:paused] motion-reduce:hidden"
          style={{ animation: `cc-streak-timer ${SHOW_MS}ms linear forwards` }}
          onAnimationEnd={close}
        />
      </div>
      <style>{'@keyframes cc-streak-timer{from{transform:scaleX(1)}to{transform:scaleX(0)}}'}</style>
    </div>
  );
}
