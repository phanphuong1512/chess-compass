'use client';

import { useSyncExternalStore } from 'react';
import { getLearnedLines, subscribeLearnedLines, type LearnedLines } from '@/lib/billing/learnCap';

/** Lines learned so far, as the study workspace last counted them (null before the first count). */
export function useLearnedLines(): LearnedLines | null {
  return useSyncExternalStore(subscribeLearnedLines, getLearnedLines, () => null);
}
