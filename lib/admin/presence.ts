/**
 * Presence rules shared by the heartbeat route and the admin dashboard. Pure, no D1.
 */

/** How often an open, visible tab sends a heartbeat. */
export const HEARTBEAT_MS = 60_000;
/** A user whose last heartbeat is newer than this counts as online now. */
export const ONLINE_WINDOW_MS = 3 * 60_000;
/** A gap longer than this between two heartbeats starts a new visit and adds no time. */
export const MAX_COUNTED_GAP_MS = 2.5 * 60_000;
/** Days with an open tab in the last 14 days that make a user "regular". */
export const REGULAR_MIN_DAYS_14 = 4;

/** Seconds of use to add for a heartbeat that follows the previous one after `gapMs`. */
export function secondsToAdd(gapMs: number): number {
  if (!Number.isFinite(gapMs) || gapMs <= 0 || gapMs > MAX_COUNTED_GAP_MS) return 0;
  return Math.round(gapMs / 1000);
}

export type UsageLevel = 'regular' | 'occasional' | 'idle';

/** Regular: an open tab on ≥4 of the last 14 days. Occasional: at least one. Idle: none. */
export function usageLevel(visitDays14: number): UsageLevel {
  if (visitDays14 >= REGULAR_MIN_DAYS_14) return 'regular';
  if (visitDays14 > 0) return 'occasional';
  return 'idle';
}

export type AdminPlanStatus = 'premium' | 'lifetime' | 'expired' | 'free';

/** Plan as the admin sees it, from the stored expiry. */
export function planStatus(
  premiumExpiresAt: number | null,
  now: number,
  lifetimeFrom: number
): AdminPlanStatus {
  if (typeof premiumExpiresAt !== 'number') return 'free';
  if (premiumExpiresAt >= lifetimeFrom) return 'lifetime';
  return premiumExpiresAt > now ? 'premium' : 'expired';
}
