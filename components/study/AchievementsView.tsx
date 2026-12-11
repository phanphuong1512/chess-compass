'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Brain, CalendarCheck, CheckCircle2, GitBranch, Medal, Repeat2, Split, Swords, Target } from 'lucide-react';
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

const ACHIEVEMENT_ICONS: Record<string, React.ElementType> = {
  'first-repertoire': BookOpen,
  'reviews-25': CalendarCheck,
  'reviews-250': Repeat2,
  'positions-15': Target,
  'moves-20': GitBranch,
  'games-5': Swords,
  'deviations-5': Split,
  'mastered-5': Brain,
};

/** Milestone cards with progress; shared by the Achievements and Profile pages. */
export function AchievementGrid({ achievements }: { achievements: Achievement[] }) {
  const { t, tag, num } = useI18n();
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }), [tag]);
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {achievements.map((a) => {
        const pct = Math.min(100, Math.round((a.current / a.target) * 100));
        const Icon = ACHIEVEMENT_ICONS[a.id] ?? Medal;
        return (
          <li key={a.id} className="flex min-h-[9.5rem] flex-col rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 ${
                  a.unlocked ? 'border-warn/60 bg-warn/15 text-warn' : 'border-line bg-fg/5 text-fg-3'
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className={`text-base font-bold ${a.unlocked ? 'text-fg' : 'text-fg-2'}`}>{t(a.title)}</h2>
                <p className="mt-0.5 text-xs text-fg-2">{t(a.rule, a.ruleParams)}</p>
              </div>
            </div>
            <div className="mt-auto pt-4">
              {a.unlocked ? (
                <p className="inline-flex items-center gap-1.5 text-xs text-fg-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-win" aria-hidden="true" />
                  {a.unlockedAt ? t('Earned {date}', { date: dateFmt.format(a.unlockedAt) }) : t('Unlocked')}
                </p>
              ) : (
                <div className="flex items-center gap-3">
                  <div
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-fg/10"
                    role="progressbar"
                    aria-label={t(a.title)}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="h-full rounded-full bg-warn" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-2xs tabular-nums text-fg-2">
                    {num(Math.min(a.current, a.target))} / {num(a.target)}
                  </span>
                </div>
              )}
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
    <div className="w-full bg-canvas">
      <div className="space-y-6">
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
