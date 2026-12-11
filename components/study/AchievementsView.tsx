'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Lock } from 'lucide-react';
import { db } from '@/lib/db';
import { computeAchievements, type Achievement } from '@/lib/progress/achievements';
import { drillCards, drillTargets } from '@/lib/fsrs/dashboard';

/** Milestones from the user's own repertoires, reviews, games and deviations; nothing invented. */
export function useAchievements(): Achievement[] {
  const repertoires = useLiveQuery(() => db.repertoires.toArray()) ?? [];
  const cards = useLiveQuery(() => db.cards.toArray()) ?? [];
  const reviewLogs = useLiveQuery(() => db.reviewLogs.toArray()) ?? [];
  const deviations = useLiveQuery(() => db.deviations.toArray()) ?? [];
  const edges = useLiveQuery(() => db.edges.toArray()) ?? [];
  const gameCount = useLiveQuery(() => db.games.count()) ?? 0;

  const drilled = useMemo(() => drillCards(cards, drillTargets(repertoires, edges)), [cards, repertoires, edges]);

  const achievements = useMemo(
    () =>
      computeAchievements({
        repertoireCreatedAt: repertoires.map((r) => r.createdAt).filter((t) => Number.isFinite(t)),
        reviewedAt: reviewLogs.map((l) => l.reviewedAt).filter((t) => Number.isFinite(t)),
        deviationCreatedAt: deviations.map((d) => d.createdAt).filter((t) => Number.isFinite(t)),
        // Only positions the user is drilled on (their own moves) count as drill positions.
        cards: drilled.length,
        cardStability: drilled.map((c) => c.stability),
        repertoireMoves: edges.length,
        games: gameCount,
      }),
    [repertoires, reviewLogs, deviations, drilled, edges.length, gameCount]
  );
  return achievements;
}

/** Milestone cards with progress; shared by the Achievements and Profile pages. */
export function AchievementGrid({ achievements }: { achievements: Achievement[] }) {
  const { t, tag, num } = useI18n();
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }), [tag]);
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {achievements.map((a) => {
        const pct = Math.min(100, Math.round((a.current / a.target) * 100));
        return (
          <li key={a.id} className={`rounded-xl border p-4 ${a.unlocked ? 'border-line bg-surface' : 'border-line bg-sunken'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-fg">{t(a.title)}</h2>
                <p className="mt-0.5 text-xs text-fg-2">{t(a.rule, a.ruleParams)}</p>
              </div>
              {a.unlocked ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-2xs font-semibold text-win">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {a.unlockedAt ? dateFmt.format(a.unlockedAt) : t('Unlocked')}
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-2xs font-medium text-fg-3">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Locked')}
                </span>
              )}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-fg/10"
                role="progressbar"
                aria-label={t(a.title)}
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className={`h-full rounded-full ${a.unlocked ? 'bg-ink' : 'bg-fg-3'}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="text-2xs tabular-nums text-fg-2">
                {num(Math.min(a.current, a.target))} / {num(a.target)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function AchievementsView() {
  const { t } = useI18n();
  const achievements = useAchievements();
  const unlocked = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="w-full min-h-[calc(100dvh-3.5rem)] bg-canvas p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-narrow text-2xl font-bold text-fg">{t('Achievements')}</h1>
            <p className="mt-1 text-xs text-fg-2">{t('Milestones read from your repertoires, drill reviews, games and deviations on this device.')}</p>
          </div>
          <div className="text-right">
            <span className="block text-2xs text-fg-3">{t('Unlocked')}</span>
            <span className="text-lg font-bold tabular-nums text-fg">
              {unlocked} / {achievements.length}
            </span>
          </div>
        </div>

        <AchievementGrid achievements={achievements} />
      </div>
    </div>
  );
}
