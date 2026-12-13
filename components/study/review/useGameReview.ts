'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { claimUsage } from '@/lib/billing/premiumEvents';
import type { RepertoireDAG } from '@/lib/chess/dag';
import {
  ANALYSIS_DEPTH_MAP,
  analyzeFullGameAsync,
  gameReviewMemoryCache,
  getCachedGameReview,
  getGameReviewKey,
  invalidateGameReview,
  type AnalysisDepthPreset,
  type GameReviewResult,
} from '@/lib/chess/gameReview';
import { errorText } from '@/lib/i18n';
import type { ImportedGame, Repertoire } from '@/types/chess';

/**
 * Loads any cached Stockfish review immediately without auto-running the engine on mount.
 * Calling `analyze(preset, force)` starts engine analysis at the chosen depth preset.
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState({
    pct: cached ? 100 : 0,
    text: cached ? t('Analysis ready') : t('Ready to analyze'),
  });

  // Only the latest run may write state, and nothing after unmount.
  const runRef = useRef(0);
  useEffect(() => () => void (runRef.current = -1), []);

  // Load persisted Dexie review on mount if available (without running Stockfish).
  useEffect(() => {
    if (cached) {
      setReview(cached);
      return;
    }
    let alive = true;
    getCachedGameReview(game)
      .then((saved) => {
        if (!alive || !saved) return;
        // Redo old buggy ~100% cached reviews only if user runs analysis; keep silent otherwise.
        if (saved.whiteAccuracy >= 99.8 && saved.blackAccuracy >= 99.8) return;
        setReview(saved);
        setProgress({ pct: 100, text: t('Analysis ready') });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [game, cached, t]);

  const analyze = useCallback(
    async (preset: AnalysisDepthPreset = 'balanced', force = false) => {
      const id = ++runRef.current;
      const live = () => runRef.current === id;
      setLoading(true);
      setError(null);
      setProgress({
        pct: 12,
        text: force ? t('Re-analysing with Stockfish 19…') : t('Starting Stockfish 19…'),
      });
      try {
        if (force) {
          await invalidateGameReview(game);
        }
        const saved = force ? null : await getCachedGameReview(game);
        const allowed = saved ? true : await claimUsage('game_review', key);
        if (!live()) return;
        if (!allowed) {
          setError(t('Monthly limit of Stockfish reviews reached on the free plan.'));
          setLoading(false);
          return;
        }
        const result = await analyzeFullGameAsync(
          game,
          userColor,
          dag,
          repertoire ?? undefined,
          (pct, msg, params) => live() && setProgress({ pct, text: t(msg, params) }),
          force,
          ANALYSIS_DEPTH_MAP[preset]
        );
        if (!live()) return;
        setReview(result);
        setProgress((p) => ({ ...p, pct: 100, text: t('Analysis ready') }));
      } catch (err) {
        console.error('Failed to analyze game with Stockfish:', err);
        if (live()) setError(errorText(err, t, 'Engine analysis failed.'));
      }
      if (live()) setLoading(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [game, userColor, dag, repertoire, key]
  );

  return { review, loading, error, progress, analyze };
}
