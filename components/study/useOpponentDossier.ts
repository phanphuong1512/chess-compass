'use client';

import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { buildDossier, type OpponentDossier } from '@/lib/chess/dossier';
import { evalsFromPositions, planEngineScan } from '@/lib/chess/dossier/engineScan';
import type {
  IndexedOpponentSample,
  OpponentGameSummary,
  OpponentPlatform,
  PlyEval,
} from '@/lib/chess/opponentScout';

const SCAN_GAMES = 10;
const SCAN_PLIES = 50;
const MY_NAMES_KEY = 'cc_dossier_my_names_v1';

export function loadMyName(platform: OpponentPlatform): string {
  if (typeof window === 'undefined') return '';
  try {
    const saved = JSON.parse(localStorage.getItem(MY_NAMES_KEY) || '{}') as Record<string, unknown>;
    if (typeof saved[platform] === 'string') return saved[platform] as string;
    const accounts = JSON.parse(localStorage.getItem('cc_connected_accounts') || '[]') as unknown;
    if (Array.isArray(accounts)) {
      for (const a of accounts as unknown[]) {
        if (!a || typeof a !== 'object') continue;
        const acc = a as { platform?: unknown; username?: unknown };
        if (acc.platform === platform && typeof acc.username === 'string') return acc.username;
      }
    }
  } catch {}
  return '';
}

function saveMyName(platform: OpponentPlatform, name: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(MY_NAMES_KEY) || '{}') as Record<string, string>;
    saved[platform] = name;
    localStorage.setItem(MY_NAMES_KEY, JSON.stringify(saved));
  } catch {}
}

export interface OpponentDossierState {
  dossier: OpponentDossier | null;
  /** The sample's games with any engine-scan evaluations merged in. */
  games: OpponentGameSummary[];
  myName: string;
  setMyName: (name: string) => void;
  runEngineScan: () => Promise<void>;
  scanProgress: { done: number; total: number } | null;
  scanError: string | null;
}

/** Builds the dossier for a scouted sample, with optional engine scan and head-to-head name. */
export function useOpponentDossier(sample: IndexedOpponentSample | null): OpponentDossierState {
  const { t } = useI18n();
  const [evalOverrides, setEvalOverrides] = useState<Map<string, Array<PlyEval | null>>>(new Map());
  const [myName, setMyNameState] = useState('');
  const [scanProgress, setScanProgress] = useState<{ done: number; total: number } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const sampleKey = sample ? `${sample.opponent.platform}:${sample.opponent.username}:${sample.fetchedAt}` : '';
  useEffect(() => {
    setEvalOverrides(new Map());
    setScanError(null);
  }, [sampleKey]);

  const platform = sample?.opponent.platform;
  useEffect(() => {
    if (platform) setMyNameState(loadMyName(platform));
  }, [platform]);

  const games = useMemo((): OpponentGameSummary[] => {
    if (!sample) return [];
    if (evalOverrides.size === 0) return sample.games;
    return sample.games.map((g) => (evalOverrides.has(g.id) ? { ...g, evals: evalOverrides.get(g.id) } : g));
  }, [sample, evalOverrides]);

  const dossier = useMemo(() => {
    if (!sample || games.length === 0) return null;
    return buildDossier(
      games,
      { username: sample.opponent.username, platform: sample.opponent.platform, latestRating: sample.opponent.rating },
      { userName: myName },
      t
    );
  }, [sample, games, myName, t]);

  const setMyName = (name: string) => {
    setMyNameState(name);
    if (platform) saveMyName(platform, name);
  };

  const runEngineScan = async () => {
    if (!sample || scanProgress) return;
    setScanError(null);
    const plan = planEngineScan(games, SCAN_GAMES, SCAN_PLIES);
    if (plan.fens.length === 0) return;
    setScanProgress({ done: 0, total: plan.fens.length });
    try {
      const { evaluateBatchWithStockfish } = await import('@/lib/chess/stockfish');
      const results = await evaluateBatchWithStockfish(plan.fens, (done, total) => setScanProgress({ done, total }));
      setEvalOverrides((prev) => {
        const next = new Map(prev);
        for (const id of plan.gameIds) {
          const game = sample.games.find((g) => g.id === id);
          if (game) next.set(id, evalsFromPositions(game, (fen) => results.get(fen), SCAN_PLIES));
        }
        return next;
      });
    } catch {
      setScanError(t('Engine scan failed. Try again in a moment.'));
    } finally {
      setScanProgress(null);
    }
  };

  return { dossier, games, myName, setMyName, runEngineScan, scanProgress, scanError };
}
