'use client';

import { useEffect, useState } from 'react';
import { loadOpeningBook, onOpeningBookChange } from '@/lib/chess/openings';

/**
 * Loads the saved Lichess Masters book once and returns a version number that changes when it
 * arrives, so coverage and move tables computed from it can list it as a dependency.
 */
export function useOpeningBook(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const off = onOpeningBookChange(() => setVersion((v) => v + 1));
    loadOpeningBook().then((book) => {
      if (book) setVersion((v) => v + 1);
    });
    return off;
  }, []);
  return version;
}
