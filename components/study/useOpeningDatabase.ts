'use client';

import { tk } from '@/lib/i18n';
import { useCallback, useEffect, useState } from 'react';
import type { ExplorerResult } from '@/types/chess';
import {
  getSavedLichessToken,
  LichessAuthError,
  queryExplorer,
  queryMastersExplorer,
  verifyLichessToken,
} from '@/lib/api/lichess';
import { enrichExplorerResultWithEcoBook, getMasterBookData, loadOpeningBook } from '@/lib/chess/openings';

export type DatabaseSource = 'masters' | 'lichess';

export interface OpeningDatabase {
  result: ExplorerResult | null;
  loading: boolean;
  /** Showing the built-in master book because Lichess could not be reached. */
  offline: boolean;
  /** Lichess asked for a token and no offline data covers the position. */
  needsToken: boolean;
  error: string | null;
  hasToken: boolean;
  saveToken: (token: string) => Promise<string | null>;
  retry: () => void;
}

/** Move statistics for a position from the Lichess masters or players database. */
export function useOpeningDatabase(fen: string, source: DatabaseSource): OpeningDatabase {
  const [result, setResult] = useState<ExplorerResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [needsToken, setNeedsToken] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    setHasToken(!!getSavedLichessToken());
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = source === 'masters' ? await queryMastersExplorer(fen) : await queryExplorer(fen, { ratings: [1600, 1800, 2000, 2200, 2500] });
        if (cancelled) return;
        setResult(enrichExplorerResultWithEcoBook(fen, data));
        setOffline(false);
        setNeedsToken(false);
      } catch (err) {
        if (cancelled) return;
        const book = (await loadOpeningBook(), getMasterBookData(fen));
        if (book) {
          setResult(book);
          setOffline(true);
          setNeedsToken(false);
        } else {
          setResult(null);
          setOffline(false);
          setNeedsToken(err instanceof LichessAuthError);
          if (!(err instanceof LichessAuthError)) setError(tk('Could not reach the Lichess database.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fen, source, nonce]);

  const retry = useCallback(() => setNonce((n) => n + 1), []);

  const saveToken = useCallback(
    async (token: string): Promise<string | null> => {
      const trimmed = token.trim();
      if (!trimmed) return tk('Paste a token first.');
      const check = await verifyLichessToken(trimmed);
      if (!check.valid) return check.error || tk('Lichess did not accept this token.');
      localStorage.setItem('cc_lichess_token', trimmed);
      localStorage.removeItem('hb_lichess_token');
      setHasToken(true);
      retry();
      return null;
    },
    [retry]
  );

  return { result, loading, offline, needsToken, error, hasToken, saveToken, retry };
}
