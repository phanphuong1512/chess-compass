import { tk } from '@/lib/i18n';

/**
 * The single source of truth for Premium plans and free-plan limits. The server prices orders
 * from PLANS only (a client never sends an amount); the pricing page reads them through
 * GET /api/payments/plans. Amounts are whole VND. Strings are i18n keys, translated where shown.
 */

export type PlanId = 'premium_1m' | 'premium_3m' | 'premium_6m' | 'premium_12m' | 'premium_lifetime';

export interface Plan {
  id: PlanId;
  name: string;
  /** Whole VND for the whole plan: the launch price, charged while launch slots are left. */
  amount: number;
  /** Launch price before the owner's extra 70% cut (2026-12-20); struck through in the offer popup. */
  wasAmount: number;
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
 * Owner (2026-12-12): launch prices 29k / 79k / 129k / 229k / 599k for the first LAUNCH_SLOTS buyers;
 * list prices 49k / 129k / 199k / 349k / 899k, charged after that. Lifetime is about 2.5 years of the
 * yearly plan.
 * Owner (2026-12-20): a further 70% off every launch price, anchored on 9k for one month; each plan is
 * 30% of its old launch price rounded to the nearest 1k: 9k / 24k / 39k / 69k / 179k. List prices stay.
 */
export const MONTHLY_PRICE = 9_000;

/** The extra cut announced in the offer popup, in percent. */
export const OFFER_PERCENT = 70;

export const PLANS: Readonly<Record<PlanId, Plan>> = {
  premium_1m: { id: 'premium_1m', name: tk('Premium · 1 month'), amount: 9_000, wasAmount: 29_000, listAmount: 49_000, durationDays: 30, months: 1 },
  premium_3m: { id: 'premium_3m', name: tk('Premium · 3 months'), amount: 24_000, wasAmount: 79_000, listAmount: 129_000, durationDays: 90, months: 3 },
  premium_6m: { id: 'premium_6m', name: tk('Premium · 6 months'), amount: 39_000, wasAmount: 129_000, listAmount: 199_000, durationDays: 180, months: 6 },
  premium_12m: { id: 'premium_12m', name: tk('Premium · 12 months'), amount: 69_000, wasAmount: 229_000, listAmount: 349_000, durationDays: 365, months: 12 },
  premium_lifetime: { id: 'premium_lifetime', name: tk('Premium · Lifetime'), amount: 179_000, wasAmount: 599_000, listAmount: 899_000, durationDays: null, months: null },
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

/** Months given free: the plan costs less than this many fewer months at the monthly price (39k < 5 × 9k, so 1). */
export function freeMonths(plan: Pick<Plan, 'amount' | 'months'>, monthly = MONTHLY_PRICE): number {
  if (!plan.months) return 0;
  return Math.max(0, plan.months - Math.ceil(plan.amount / monthly));
}

export interface Limits {
  /** Lines the user may learn, across all repertoires (lib/billing/learnCap.ts); null = no limit. Importing and reviewing are never capped. */
  lines: number | null;
  linkedAccounts: number;
  scoutPerMonth: number | null;
  gameReviewPerMonth: number | null;
}

export const FREE_LIMITS: Limits = { lines: 200, linkedAccounts: 2, scoutPerMonth: 5, gameReviewPerMonth: 10 };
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
  { id: 'lines', label: tk('Lines to learn'), free: tk('200 lines'), premium: tk('Unlimited') },
  { id: 'reviews', label: tk('Spaced-repetition reviews'), free: tk('Unlimited'), premium: tk('Unlimited') },
  { id: 'accounts', label: tk('Linked game accounts'), free: tk('2 accounts'), premium: tk('10 accounts') },
  { id: 'scout', label: tk('Player scouting'), free: tk('5 players a month'), premium: tk('Unlimited') },
  { id: 'game-review', label: tk('Stockfish game review'), free: tk('10 games a month'), premium: tk('Unlimited') },
  { id: 'deviations', label: tk('Where you left your prep'), free: true, premium: true },
  { id: 'library', label: tk('Opening courses'), free: true, premium: true },
  { id: 'puzzles', label: tk('Puzzles and endgames'), free: true, premium: true },
];

/** Short list for the Settings card and the pricing page's side panel. */
export const PREMIUM_HIGHLIGHTS: readonly string[] = [
  tk('No cap on lines to learn'),
  tk('Up to 10 linked game accounts'),
  tk('Scout as many opponents as you like'),
  tk('Stockfish review for every game you play'),
];
