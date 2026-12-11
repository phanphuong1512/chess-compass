export const SMALL_SAMPLE_THRESHOLD = 10;
export const STALE_DAYS_THRESHOLD = 180;

export type SampleWarningKind = 'small-and-stale' | 'small' | 'stale' | null;

export interface SampleReliability {
  kind: SampleWarningKind;
  isSmall: boolean;
  isStale: boolean;
  daysSinceLast: number | null;
}

const MS_PER_DAY = 86_400_000;

/**
 * Evaluates whether an opening sample is too small (< 10 games) or too old
 * (>= 180 days since last played) to treat as a reliable expectation.
 */
export function assessSampleReliability(
  games: number,
  lastIso: string | null,
  now = Date.now(),
): SampleReliability {
  const isSmall = games > 0 && games < SMALL_SAMPLE_THRESHOLD;
  let daysSinceLast: number | null = null;

  if (lastIso) {
    const ts = Date.parse(lastIso);
    if (Number.isFinite(ts)) {
      daysSinceLast = Math.max(0, Math.floor((now - ts) / MS_PER_DAY));
    }
  }

  const isStale = daysSinceLast !== null && daysSinceLast >= STALE_DAYS_THRESHOLD;
  const kind: SampleWarningKind =
    isSmall && isStale
      ? 'small-and-stale'
      : isSmall
        ? 'small'
        : isStale
          ? 'stale'
          : null;

  return { kind, isSmall, isStale, daysSinceLast };
}
