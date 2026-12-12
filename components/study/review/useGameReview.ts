'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { claimUsage } from '@/lib/billing/premiumEvents';
import type { RepertoireDAG } from '@/lib/chess/dag';
import {
  analyzeFullGameAsync,
  gameReviewMemoryCache,
  getCachedGameReview,
  getGameReviewKey,
  invalidateGameReview,
  type GameReviewResult,
} from '@/lib/chess/gameReview';
import { errorText } from '@/lib/i18n';
import type { ImportedGame, Repertoire } from '@/types/chess';

/**
 * Runs (or loads) the engine review of a game and reports its progress. A review already in
 * memory shows at once; one saved on this device costs nothing against the free plan's monthly
 * limit. `reanalyse` throws the saved review away and runs the engine again.
 */
export function useGameReview(
  game: ImportedGame,
  userColor: 'white' | 'black',
  dag?: RepertoireDAG,
  repertoire?: Repertoire | null
) {
  const { t } = useI18n();
  const key = getGameReviewKey(game);
  const cached = useMemo(() => gameReviewMemoryCache.get(key) ?? null, [key]);

  const [review, setReview] = useState<GameReviewResult | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState({ pct: cached ? 100 : 0, text: cached ? t('Analysis ready') : t('Starting Stockfish 19…') });

  // Only the latest run may write state, and nothing after unmount.
  const runRef = useRef(0);
  useEffect(() => () => void (runRef.current = -1), []);

  const run = useCallback(
    async (force: boolean) => {
      const id = ++runRef.current;
      const live = () => runRef.current === id;
      setLoading(true);
      setError(null);
      setProgress({ pct: 15, text: force ? t('Re-analysing with Stockfish 19…') : t('Loading the game analysis…') });
      try {
        const saved = force ? null : await getCachedGameReview(game);
        const allowed = saved ? true : await claimUsage('game_review', key);
        if (!live()) return;
        if (!allowed) {
          setError(t('Monthly limit of Stockfish reviews reached on the free plan.'));
          return setLoading(false);
        }
        const result = await analyzeFullGameAsync(
          game,
          userColor,
          dag,
          repertoire ?? undefined,
          (pct, msg, params) => live() && setProgress({ pct, text: t(msg, params) }),
          force
        );
        if (!live()) return;
        setReview(result);
        setProgress((p) => ({ ...p, pct: 100 }));
      } catch (err) {
        console.error('Failed to analyze game with Stockfish:', err);
        if (live()) setError(errorText(err, t, 'Engine analysis failed.'));
      }
      if (live()) setLoading(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [game, userColor, dag, repertoire, key]
  );

  const reanalyse = useCallback(async () => {
    await invalidateGameReview(game);
    await run(true);
  }, [game, run]);

  useEffect(() => {
    // A saved review where both sides scored ~100% came from an old grading bug: redo it.
    if (cached && cached.whiteAccuracy >= 99.8 && cached.blackAccuracy >= 99.8) void reanalyse();
    else if (!cached) void run(false);
  }, [cached, run, reanalyse]);

  return { review, loading, error, progress, reanalyse };
}
