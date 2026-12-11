import { tk } from '@/lib/i18n';

/**
 * The single source of truth for Premium plans and free-plan limits. The server prices orders
 * from PLANS only (a client never sends an amount); the pricing page reads them through
 * GET /api/payments/plans. Amounts are whole VND. Strings are i18n keys, translated where shown.
 */

export type PlanId = 'premium_1m' | 'premium_6m' | 'premium_12m' | 'premium_lifetime';

export interface Plan {
  id: PlanId;
  name: string;
  /** Whole VND for the whole plan: the launch price, charged while launch slots are left. */
  amount: number;
  /**
   * Whole VND list price. 1 month: 59k, set by the owner. The others follow the market (Chessbook
   * Pro, the closest repertoire trainer: $79.99 a year at about 26,000 VND per USD).
   * Shown struck through during the launch and charged once LAUNCH_SLOTS buyers have paid.
   */
  listAmount: number;
  /** Days of Premium added per purchase; null = lifetime (never expires). */
  durationDays: number | null;
  /** Months the plan covers, used to show a per-month price and the saving; null for lifetime. */
  months: number | null;
}

/** premium_expires_at stored for a lifetime plan: far enough to never pass. */
export const LIFETIME_EXPIRES_AT = Date.UTC(9999, 11, 31);

/**
 * Owner's pricing (2026-12-11): 6 months cost 5 and 12 months cost 10 at 20k a month; lifetime 300k.
 * The 1-month plan itself is 19k (list 59k), set by the owner on 2026-12-12.
 * Owner (2026-12-12): every price 1k lower (18k, 99k, 199k, 299k) so each reads as a step cheaper.
 */
export const MONTHLY_PRICE = 20_000;

export const PLANS: Readonly<Record<PlanId, Plan>> = {
  premium_1m: { id: 'premium_1m', name: tk('Premium · 1 month'), amount: 18_000, listAmount: 59_000, durationDays: 30, months: 1 },
  premium_6m: { id: 'premium_6m', name: tk('Premium · 6 months'), amount: MONTHLY_PRICE * 5 - 1_000, listAmount: 999_000, durationDays: 180, months: 6 },
  premium_12m: { id: 'premium_12m', name: tk('Premium · 12 months'), amount: MONTHLY_PRICE * 10 - 1_000, listAmount: 1_999_000, durationDays: 365, months: 12 },
  premium_lifetime: { id: 'premium_lifetime', name: tk('Premium · Lifetime'), amount: 299_000, listAmount: 4_990_000, durationDays: null, months: null },
};

/** Owner (2026-12-11): the launch price holds for the first 50 paying users, then the list price applies. */
export const LAUNCH_SLOTS = 50;

/** Price charged now: the launch price while slots are left, else the list price. */
export function priceFor(plan: Pick<Plan, 'amount' | 'listAmount'>, slotsLeft: number): number {
  return slotsLeft > 0 ? plan.amount : plan.listAmount;
}

/** Whole-percent cut of the launch price against the list price. */
export function launchDiscountPercent(plan: Pick<Plan, 'amount' | 'listAmount'>): number {
  if (plan.listAmount <= 0 || plan.amount >= plan.listAmount) return 0;
  return Math.floor(((plan.listAmount - plan.amount) / plan.listAmount) * 100);
}

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/**
 * New premium_expires_at after buying `plan`: added on top of time still left (never reset), and
 * a lifetime plan, or any purchase by a lifetime member, stays lifetime.
 */
export function extendPremium(currentExpiresAt: number | null, plan: Pick<Plan, 'durationDays'>, now: number): number {
  if (plan.durationDays === null) return LIFETIME_EXPIRES_AT;
  if (currentExpiresAt !== null && currentExpiresAt >= LIFETIME_EXPIRES_AT) return LIFETIME_EXPIRES_AT;
  const base = currentExpiresAt !== null && currentExpiresAt > now ? currentExpiresAt : now;
  return Math.min(base + plan.durationDays * 86_400_000, LIFETIME_EXPIRES_AT);
}

/** Premium now? Computed at call time from the stored expiry; no cron needed. */
export function isPremiumAt(premiumExpiresAt: number | null | undefined, now: number): boolean {
  return typeof premiumExpiresAt === 'number' && premiumExpiresAt > now;
}

export function isLifetime(premiumExpiresAt: number | null | undefined): boolean {
  return typeof premiumExpiresAt === 'number' && premiumExpiresAt >= LIFETIME_EXPIRES_AT;
}

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PLANS, value);
}

/** Price per month, rounded to the nearest 100 VND (shown as "≈"). */
export function perMonth(plan: Pick<Plan, 'amount' | 'months'>): number | null {
  if (!plan.months) return null;
  return Math.round(plan.amount / plan.months / 100) * 100;
}

/** Whole-percent saving against paying the monthly price for the same months (0 when none). */
export function savingPercent(plan: Pick<Plan, 'amount' | 'months'>, monthly = MONTHLY_PRICE): number {
  if (!plan.months || plan.months <= 1) return 0;
  const full = monthly * plan.months;
  if (full <= 0 || plan.amount >= full) return 0;
  return Math.floor(((full - plan.amount) / full) * 100);
}

/** Months given free: 6 months cost 5, so 1 is free. */
export function freeMonths(plan: Pick<Plan, 'amount' | 'months'>, monthly = MONTHLY_PRICE): number {
  if (!plan.months) return 0;
  return Math.max(0, plan.months - Math.round(plan.amount / monthly));
}

export interface Limits {
  /** Repertoire lines (leaf positions) across all repertoires; null = no limit. */
  lines: number | null;
  linkedAccounts: number;
  scoutPerMonth: number | null;
  gameReviewPerMonth: number | null;
}

export const FREE_LIMITS: Limits = { lines: 500, linkedAccounts: 2, scoutPerMonth: 5, gameReviewPerMonth: 10 };
/** linkedAccounts matches MAX_ACCOUNTS in lib/chess/playerAccounts.ts. */
export const PREMIUM_LIMITS: Limits = { lines: null, linkedAccounts: 10, scoutPerMonth: null, gameReviewPerMonth: null };

export function limitsFor(premium: boolean): Limits {
  return premium ? PREMIUM_LIMITS : FREE_LIMITS;
}

/** One row of the Free vs Premium comparison: a value, or true/false for a tick or a cross. */
export interface FeatureRow {
  id: string;
  label: string;
  free: string | boolean;
  premium: string | boolean;
}

export const FEATURES: readonly FeatureRow[] = [
  { id: 'lines', label: tk('Repertoire lines'), free: tk('500 lines'), premium: tk('Unlimited') },
  { id: 'reviews', label: tk('Spaced-repetition reviews'), free: tk('Unlimited'), premium: tk('Unlimited') },
  { id: 'accounts', label: tk('Linked game accounts'), free: tk('2 accounts'), premium: tk('10 accounts') },
  { id: 'scout', label: tk('Player scouting'), free: tk('5 players a month'), premium: tk('Unlimited') },
  { id: 'game-review', label: tk('Stockfish game review'), free: tk('10 games a month'), premium: tk('Unlimited') },
  { id: 'deviations', label: tk('Where you left your prep'), free: true, premium: true },
  { id: 'library', label: tk('Opening courses'), free: tk('First 3 chapters'), premium: tk('Every chapter') },
  { id: 'puzzles', label: tk('Puzzles and endgames'), free: true, premium: true },
];

/** Short list for the Settings card and the pricing page's side panel. */
export const PREMIUM_HIGHLIGHTS: readonly string[] = [
  tk('No cap on repertoire lines'),
  tk('Up to 10 linked game accounts'),
  tk('Scout as many opponents as you like'),
  tk('Stockfish review for every game you play'),
  tk('Every chapter of every library course'),
];
