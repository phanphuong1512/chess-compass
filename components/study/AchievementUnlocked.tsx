'use client';

import React from 'react';
import { X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import type { Achievement } from '@/lib/progress/achievements';
import { AchievementMedal, useAchievementState, useRuleParams } from './AchievementsView';

const seenKey = (userId: string) => `cc_achievements_seen:${userId}`;

function readSeen(userId: string): Set<string> | null {
  try {
    const raw = localStorage.getItem(seenKey(userId));
    if (raw === null) return null;
    const list = JSON.parse(raw);
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function writeSeen(userId: string, seen: Set<string>) {
  try {
    localStorage.setItem(seenKey(userId), JSON.stringify([...seen]));
  } catch {
    // storage blocked: the dialog may show again next visit
  }
}

/**
 * Shows "Achievement unlocked" when an achievement unlocks while the app is open. Achievements
 * already unlocked the first time this runs on a device are marked seen without a dialog, so an
 * existing user is not shown a pile of old ones.
 */
export default function AchievementUnlocked({ userId, onViewAll }: { userId: string | null; onViewAll: () => void }) {
  const { t } = useI18n();
  const ruleParams = useRuleParams();
  const { achievements, ready } = useAchievementState();
  const [queue, setQueue] = React.useState<Achievement[]>([]);
  const closeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!ready || !userId) return;
    const unlocked = achievements.filter((a) => a.unlocked);
    const seen = readSeen(userId);
    if (seen === null) {
      writeSeen(userId, new Set(unlocked.map((a) => a.id)));
      return;
    }
    const fresh = unlocked.filter((a) => !seen.has(a.id));
    if (fresh.length === 0) return;
    for (const a of fresh) seen.add(a.id);
    writeSeen(userId, seen);
    setQueue((q) => [...q, ...fresh.filter((a) => !q.some((x) => x.id === a.id))]);
  }, [achievements, ready, userId]);

  const current = queue[0] ?? null;
  const close = React.useCallback(() => setQueue((q) => q.slice(1)), []);

  React.useEffect(() => {
    if (!current) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, close]);

  if (!current) return null;
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-scrim p-4 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievement-title"
        className="relative w-full max-w-sm rounded-2xl border border-line bg-surface px-6 pb-6 pt-7 text-center text-fg shadow-2xl"
      >
        <button
          type="button"
          onClick={close}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
          aria-label={t('Close')}
        >
          <X size={18} aria-hidden="true" />
        </button>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-warn">{t('Achievement unlocked')}</p>
        <div className="mt-5 flex justify-center">
          <AchievementMedal achievement={current} size="lg" />
        </div>
        <h2 id="achievement-title" className="mt-5 font-narrow text-2xl font-bold text-fg">
          {t(current.title)}
        </h2>
        <p className="mt-1.5 text-sm text-fg-2">{t(current.rule, ruleParams(current.ruleParams))}</p>
        {queue.length > 1 && <p className="mt-3 text-xs text-fg-3 tabular-nums">{t('{n} more unlocked', { n: queue.length - 1 })}</p>}
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setQueue([]);
              onViewAll();
            }}
            className="h-10 rounded-xl border border-line-strong text-sm font-bold text-fg transition-colors hover:bg-fg/5"
          >
            {t('View all')}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="h-10 rounded-xl bg-ink text-sm font-bold text-on-ink transition-colors hover:bg-ink-strong"
          >
            {queue.length > 1 ? t('Next') : t('Close')}
          </button>
        </div>
      </div>
    </div>
  );
}
