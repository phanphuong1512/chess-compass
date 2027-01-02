/** Browser events that connect API answers to the upgrade dialog and the plan state. */

export const PREMIUM_REQUIRED_EVENT = 'cc:premium-required';
export const PLAN_CHANGED_EVENT = 'cc:plan-changed';

/** Fired after the user's repertoire lines may have changed (moves added or removed). */
export const LINES_CHANGED_EVENT = 'cc:lines-changed';

export function notifyLinesChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(LINES_CHANGED_EVENT));
}

export interface PremiumRequiredDetail {
  limit: 'lines' | 'scout' | 'game_review' | 'linked_accounts' | 'scoresheet';
  max: number;
  used: number;
}

export function isPremiumRequiredBody(body: unknown): body is PremiumRequiredDetail & { error: string } {
  if (!body || typeof body !== 'object') return false;
  const b = body as Record<string, unknown>;
  return b.error === 'PREMIUM_REQUIRED' && typeof b.limit === 'string';
}

export function notifyPremiumRequired(detail: PremiumRequiredDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<PremiumRequiredDetail>(PREMIUM_REQUIRED_EVENT, { detail }));
}

export function notifyPlanChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(PLAN_CHANGED_EVENT));
}

/** If `res` is a 402 PREMIUM_REQUIRED answer, opens the upgrade dialog and returns true. */
export async function handlePremiumRequired(res: Response): Promise<boolean> {
  if (res.status !== 402) return false;
  const body = await res.clone().json().catch(() => null);
  if (!isPremiumRequiredBody(body)) return false;
  notifyPremiumRequired({ limit: body.limit, max: Number(body.max) || 0, used: Number(body.used) || 0 });
  return true;
}

/**
 * Counts one scout or game review on the server before it runs. Resolves false when a free user
 * is over this month's limit (the upgrade dialog is already open). Signed-out visitors and
 * network failures are let through: the count is a plan limit, not a security boundary.
 */
export async function claimUsage(kind: 'scout' | 'game_review', subject: string): Promise<boolean> {
  try {
    const res = await fetch('/api/usage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, subject }),
    });
    if (await handlePremiumRequired(res)) return false;
    return true;
  } catch {
    return true;
  }
}
