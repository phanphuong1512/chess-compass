'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Award, BookOpen, Brain, CalendarCheck, CheckCircle2, Crown, Flag, Flame, GitBranch, GraduationCap, Medal, Repeat2, ShieldCheck, Split, Sparkles, Star, Swords, Target, Trophy, Zap } from 'lucide-react';
import { db } from '@/lib/db';
import { computeAchievements, prepGamesFrom, type Achievement, type AchievementTier } from '@/lib/progress/achievements';
import { drillCards, drillTargets } from '@/lib/fsrs/dashboard';

/** Milestones from the user's own repertoires, reviews, games and deviations; nothing invented. */
export function useAchievements(): Achievement[] {
  return useAchievementState().achievements;
}

const NONE: never[] = [];

/** Achievements plus `ready`: false until every table has been read once, so callers can tell "none yet" from "not loaded". */
export function useAchievementState(): { achievements: Achievement[]; ready: boolean } {
  const repertoiresQ = useLiveQuery(() => db.repertoires.toArray());
  const cardsQ = useLiveQuery(() => db.cards.toArray());
  const reviewLogsQ = useLiveQuery(() => db.reviewLogs.toArray());
  const deviationsQ = useLiveQuery(() => db.deviations.toArray());
  const edgesQ = useLiveQuery(() => db.edges.toArray());
  const gamesQ = useLiveQuery(() => db.games.toArray());
  const ready = [repertoiresQ, cardsQ, reviewLogsQ, deviationsQ, edgesQ, gamesQ].every((q) => q !== undefined);
  const repertoires = repertoiresQ ?? NONE;
  const cards = cardsQ ?? NONE;
  const reviewLogs = reviewLogsQ ?? NONE;
  const deviations = deviationsQ ?? NONE;
  const edges = edgesQ ?? NONE;
  const games = gamesQ ?? NONE;
  const gameCount = games.length;

  const drilled = useMemo(() => drillCards(cards, drillTargets(repertoires, edges)), [cards, repertoires, edges]);

  const achievements = useMemo(
    () =>
      computeAchievements({
        repertoireCreatedAt: repertoires.map((r) => r.createdAt).filter((t) => Number.isFinite(t)),
        reviewedAt: reviewLogs.map((l) => l.reviewedAt).filter((t) => Number.isFinite(t)),
        reviews: reviewLogs
          .filter((l) => Number.isFinite(l.reviewedAt))
          .map((l) => ({ cardId: l.cardId, reviewedAt: l.reviewedAt, rating: l.rating })),
        prepGames: prepGamesFrom(games, deviations),
        deviationCreatedAt: deviations.map((d) => d.createdAt).filter((t) => Number.isFinite(t)),
        // Only positions the user is drilled on (their own moves) count as drill positions.
        cards: drilled.length,
        cardStability: drilled.map((c) => c.stability),
        repertoireMoves: edges.length,
        games: gameCount,
      }),
    [repertoires, reviewLogs, deviations, drilled, edges.length, gameCount, games]
  );
  return { achievements, ready };
}

/** Rule parameters with numbers in the reader's digit grouping ("10.000" in Vietnamese). */
export function useRuleParams() {
  const { num } = useI18n();
  return (params: Achievement['ruleParams']) =>
    params ? Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === 'number' ? num(v) : v])) : undefined;
}

const ACHIEVEMENT_ICONS: Record<string, React.ElementType> = {
  'sessions-1': Flag,
  'sessions-10': GraduationCap,
  'sessions-100': Award,
  'streak-7': Flame,
  'streak-30': Flame,
  'streak-100': Flame,
  'xp-1000': Star,
  'xp-10000': Zap,
  'xp-50000': Sparkles,
  'xp-100000': Trophy,
  flawless: ShieldCheck,
  'prep-3': Crown,
  'prep-10': Crown,
  'prep-25': Crown,
  'giant-slayer': Swords,
  'first-repertoire': BookOpen,
  'reviews-25': CalendarCheck,
  'reviews-250': Repeat2,
  'positions-15': Target,
  'moves-20': GitBranch,
  'games-5': Swords,
  'deviations-5': Split,
  'mastered-5': Brain,
};

/** Medal ring and fill per tier, once unlocked; locked medals are grey. */
export const TIER_MEDAL: Record<AchievementTier, string> = {
  bronze: 'border-[#c07a45] bg-[#c07a45]/15 text-[#d9925a]',
  silver: 'border-[#a9b4c2] bg-[#a9b4c2]/15 text-[#c9d2dd]',
  gold: 'border-warn bg-warn/15 text-warn',
};

export function AchievementMedal({ achievement, size = 'md' }: { achievement: Achievement; size?: 'md' | 'lg' }) {
  const Icon = ACHIEVEMENT_ICONS[achievement.id] ?? Medal;
  const box = size === 'lg' ? 'h-24 w-24 border-4' : 'h-12 w-12 border-2';
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full ${box} ${
        achievement.unlocked ? TIER_MEDAL[achievement.tier] : 'border-line bg-fg/5 text-fg-3'
      }`}
    >
      <Icon className={size === 'lg' ? 'h-10 w-10' : 'h-5 w-5'} />
    </span>
  );
}

/** Milestone cards with progress; shared by the Achievements and Profile pages. */
export function AchievementGrid({ achievements }: { achievements: Achievement[] }) {
  const { t, tag, num } = useI18n();
  const ruleParams = useRuleParams();
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }), [tag]);
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {achievements.map((a) => {
        const pct = Math.min(100, Math.round((a.current / a.target) * 100));
        return (
          <li key={a.id} className={`flex min-h-[9.5rem] flex-col rounded-2xl border bg-surface p-5 ${a.unlocked ? 'border-warn/40' : 'border-line'}`}>
            <div className="flex items-start gap-4">
              <AchievementMedal achievement={a} />
              <div className="min-w-0">
                <h2 className={`text-base font-bold ${a.unlocked ? 'text-fg' : 'text-fg-2'}`}>{t(a.title)}</h2>
                <p className="mt-0.5 text-xs text-fg-2">{t(a.rule, ruleParams(a.ruleParams))}</p>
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
