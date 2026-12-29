import { isPlanId, type PlanId } from './plans';

/** The plan whose checkout was opened on this device and not paid; kept in localStorage. */
export const UNPAID_KEY = 'cc_unpaid_order';
const MIN_AGE = 10 * 60_000;
const MAX_AGE = 7 * 86_400_000;

export function unpaidOrderValue(userId: string, plan: PlanId, now: number): string {
  return JSON.stringify({ userId, plan, at: now });
}

/** The plan to remind this user of: not while they may still be paying, and not after a week. */
export function unpaidPlan(stored: string | null, userId: string, now: number): PlanId | null {
  try {
    const v = JSON.parse(stored ?? 'null') as { userId?: unknown; plan?: unknown; at?: unknown } | null;
    if (!v || v.userId !== userId || !isPlanId(v.plan) || typeof v.at !== 'number') return null;
    const age = now - v.at;
    return age >= MIN_AGE && age <= MAX_AGE ? v.plan : null;
  } catch {
    return null;
  }
}
