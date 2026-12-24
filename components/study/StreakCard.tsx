'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check } from 'lucide-react';
import CornerNotice from './CornerNotice';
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
    fetch('/api/leaderboard?me=1', { cache: 'no-store' })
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
    <CornerNotice
      icon={<Flame3DIcon className="h-9 w-9 shrink-0" />}
      title={extended ? tp(displayStreak, 'Streak of {n} day', 'Streak of {n} days') : tp(displayStreak, 'Keep your {n}-day streak', 'Keep your {n}-day streak')}
      body={
        extended
          ? displayBest > displayStreak
            ? t('Best: {n} days. Come back tomorrow to keep it going.', { n: displayBest })
            : t('Your best yet. Come back tomorrow to keep it going.')
          : t('Review one position today, or it starts again from zero.')
      }
      onClose={close}
      autoCloseMs={SHOW_MS}
    >
      <ol className="mt-2.5 grid grid-cols-7 gap-1" aria-label={t('Last 7 days')}>
        {state.week.map((d, idx) => {
          const active = d.active || (idx >= serverBackfillStart && idx <= endIdx);
          return (
            <li key={d.day} className="flex flex-col items-center gap-1">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full ${
                  active ? 'bg-warn text-on-mark' : d.isToday ? 'border-2 border-dashed border-warn/60' : 'bg-fg/[0.08]'
                }`}
                aria-label={active ? t('Reviewed') : t('No review')}
              >
                {active && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className={`text-2xs leading-none ${d.isToday ? 'font-bold text-warn' : 'text-fg-3'}`}>{dayLabel(d.day)}</span>
            </li>
          );
        })}
      </ol>
    </CornerNotice>
  );
}
