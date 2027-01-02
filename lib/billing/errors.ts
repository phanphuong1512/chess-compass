/** Thrown when a free-plan limit is reached; API routes answer 402 with code PREMIUM_REQUIRED. */
export class PremiumRequiredError extends Error {
  readonly limit: 'lines' | 'scout' | 'game_review' | 'linked_accounts' | 'scoresheet';
  readonly max: number;
  readonly used: number;
  constructor(limit: PremiumRequiredError['limit'], max: number, used: number) {
    super('PREMIUM_REQUIRED');
    this.limit = limit;
    this.max = max;
    this.used = used;
  }
}

export const PREMIUM_REQUIRED = 'PREMIUM_REQUIRED';

export function premiumRequiredBody(err: PremiumRequiredError) {
  return { error: PREMIUM_REQUIRED, code: PREMIUM_REQUIRED, limit: err.limit, max: err.max, used: err.used };
}
