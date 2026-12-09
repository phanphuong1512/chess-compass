import { englishT, type Translator } from '@/lib/i18n';
import type { FSRSCard, FSRSRating, FSRSState, ReviewLog, SrsSettings } from '@/types/chess';

// Fixed Step-Ladder SRS schedule requested by user: 1, 3, 7, 14, 30 days
export const SRS_STEP_DAYS = [1, 3, 7, 14, 30] as const;

export const DEFAULT_SRS_SETTINGS: SrsSettings = {
  mode: 'steps', // Default to 1, 3, 7, 14, 30 days step ladder
  stepsDays: [1, 3, 7, 14, 30],
  desiredRetention: 0.9,
  maximumInterval: 365,
  strictGrading: true,
  reviewsAtDayStart: true,
  dailyNewLimit: 25,
};

const SRS_STORAGE_KEY = 'cc_srs_settings';

export function loadSrsSettings(repertoireId?: string): SrsSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SRS_SETTINGS };
  try {
    const repRaw = repertoireId ? localStorage.getItem(`${SRS_STORAGE_KEY}_${repertoireId}`) : null;
    const globalRaw = localStorage.getItem(SRS_STORAGE_KEY);
    const raw = repRaw || globalRaw;
    if (!raw) return { ...DEFAULT_SRS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SrsSettings>;
    const validSteps =
      Array.isArray(parsed.stepsDays) && parsed.stepsDays.length > 0
        ? parsed.stepsDays.map((n) => Math.max(1, Math.round(Number(n)))).filter((n) => !Number.isNaN(n))
        : [...DEFAULT_SRS_SETTINGS.stepsDays];
    return {
      mode: parsed.mode === 'fsrs' ? 'fsrs' : 'steps',
      stepsDays: validSteps.length > 0 ? validSteps : [1, 3, 7, 14, 30],
      desiredRetention:
        typeof parsed.desiredRetention === 'number'
          ? Math.min(0.97, Math.max(0.75, parsed.desiredRetention))
          : DEFAULT_SRS_SETTINGS.desiredRetention,
      maximumInterval:
        typeof parsed.maximumInterval === 'number'
          ? Math.max(7, Math.round(parsed.maximumInterval))
          : DEFAULT_SRS_SETTINGS.maximumInterval,
      strictGrading: parsed.strictGrading ?? DEFAULT_SRS_SETTINGS.strictGrading,
      reviewsAtDayStart: parsed.reviewsAtDayStart ?? DEFAULT_SRS_SETTINGS.reviewsAtDayStart,
      dailyNewLimit:
        typeof parsed.dailyNewLimit === 'number'
          ? Math.max(1, Math.round(parsed.dailyNewLimit))
          : DEFAULT_SRS_SETTINGS.dailyNewLimit,
    };
  } catch {
    return { ...DEFAULT_SRS_SETTINGS };
  }
}

export function saveSrsSettings(settings: SrsSettings, repertoireId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const key = repertoireId ? `${SRS_STORAGE_KEY}_${repertoireId}` : SRS_STORAGE_KEY;
    localStorage.setItem(key, JSON.stringify(settings));
    if (!repertoireId) {
      localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    // Ignore storage quota errors
  }
}

// FSRS-6 Constants (used in Adaptive FSRS-6 mode & retrievability calculation)
const DECAY = -0.5;
const FACTOR = 19 / 81;

const PARAMS = {
  requestRetention: 0.9,
  maximumInterval: 365,
  w: [
    0.4072, 1.1829, 3.1262, 15.4722,
    7.2102, 0.5316, 1.0651, 0.0589,
    1.5330, 0.1418, 1.0266,
    1.9395, 0.1100, 0.2969,
    2.2272, 0.2272, 2.8755,
  ],
};

export function calculateRetrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  if (elapsedDays <= 0) return 1;
  return Math.pow(1 + FACTOR * (elapsedDays / stability), DECAY / FACTOR);
}

export function calculateInterval(
  stability: number,
  requestRetention: number = PARAMS.requestRetention,
  maximumInterval: number = PARAMS.maximumInterval
): number {
  const interval = (stability / FACTOR) * (Math.pow(requestRetention, 1 / DECAY) - 1);
  return Math.min(Math.max(Math.round(interval), 1), maximumInterval);
}

function initDifficulty(rating: FSRSRating): number {
  return Math.max(1, Math.min(10, PARAMS.w[4] - Math.exp(PARAMS.w[5] * (rating - 1)) + 1));
}

function nextDifficulty(currentDifficulty: number, rating: FSRSRating): number {
  const d0Rating3 = initDifficulty(3);
  const newD = PARAMS.w[7] * d0Rating3 + (1 - PARAMS.w[7]) * (currentDifficulty - PARAMS.w[6] * (rating - 3));
  return Math.max(1, Math.min(10, newD));
}

function initStability(rating: FSRSRating): number {
  return Math.max(0.1, PARAMS.w[rating - 1]);
}

function nextRecallStability(
  currentStability: number,
  difficulty: number,
  retrievability: number,
  rating: FSRSRating
): number {
  const hardPenalty = rating === 2 ? PARAMS.w[15] : 1;
  const easyBonus = rating === 4 ? PARAMS.w[16] : 1;

  const newS =
    currentStability *
    (1 +
      Math.exp(PARAMS.w[8]) *
        (11 - difficulty) *
        Math.pow(currentStability, -PARAMS.w[9]) *
        (Math.exp((1 - retrievability) * PARAMS.w[10]) - 1) *
        hardPenalty *
        easyBonus);

  return Math.max(0.1, newS);
}

function nextForgetStability(
  currentStability: number,
  difficulty: number,
  retrievability: number
): number {
  const newS =
    PARAMS.w[11] *
    Math.pow(difficulty, -PARAMS.w[12]) *
    (Math.pow(currentStability + 1, PARAMS.w[13]) - 1) *
    Math.exp((1 - retrievability) * PARAMS.w[14]);

  return Math.max(0.1, Math.min(newS, currentStability));
}

/** Deterministic card ID aligned across client Dexie & Cloudflare D1 */
export function makeCardId(nodeId: string, repertoireId?: string): string {
  return repertoireId ? `card_${nodeId}_${repertoireId}` : `card_${nodeId}`;
}

export function createCard(nodeId: string, repertoireId?: string): FSRSCard {
  const now = Date.now();
  return {
    id: makeCardId(nodeId, repertoireId),
    nodeId,
    ...(repertoireId ? { repertoireId } : {}),
    state: 'new',
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    reps: 0,
    lapses: 0,
    lastReview: 0,
    dueDate: now,
  };
}

/**
 * Computes current SRS step index (-1 = unlearned / relearning, 0..N-1 = step in [1,3,7,14,30])
 */
export function getCurrentStepIndex(
  card: FSRSCard,
  stepsDays: readonly number[] = SRS_STEP_DAYS
): number {
  if (card.state === 'new' || card.state === 'relearning' || card.state === 'learning' || card.scheduledDays < 1) {
    return -1;
  }
  const rounded = Math.round(card.scheduledDays);
  let matchedIdx = 0;
  for (let i = 0; i < stepsDays.length; i++) {
    if (rounded >= stepsDays[i]) {
      matchedIdx = i;
    }
  }
  return matchedIdx;
}

export function getStepLabel(card: FSRSCard, stepsDays: readonly number[] = SRS_STEP_DAYS): string {
  const idx = getCurrentStepIndex(card, stepsDays);
  if (idx < 0) return card.lapses > 0 ? 'Retry' : 'New';
  return `Step ${idx + 1}/${stepsDays.length} (${stepsDays[idx]}d)`;
}

function computeDueTimestamp(nowMs: number, scheduledDays: number, atDayStart: boolean): number {
  if (scheduledDays <= 0) return nowMs;
  if (!atDayStart) {
    return nowMs + scheduledDays * 24 * 60 * 60 * 1000;
  }
  const base = new Date(nowMs);
  const startOfDueDay = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + scheduledDays,
    0,
    0,
    0,
    0
  ).getTime();
  // Ensure at least 12h buffer if scheduled close to midnight
  return Math.max(nowMs + 12 * 3600 * 1000, startOfDueDay);
}

/**
 * Schedule next review:
 * - Default ('steps'): Exact 1 -> 3 -> 7 -> 14 -> 30 days spaced repetition ladder
 * - 'fsrs': Adaptive FSRS-6 power-law scheduling
 */
export function scheduleReview(
  card: FSRSCard,
  rating: FSRSRating,
  settings?: SrsSettings,
  nowTs?: number
): { card: FSRSCard; log: ReviewLog } {
  const cfg = settings ?? loadSrsSettings(card.repertoireId);
  const now = nowTs ?? Date.now();
  const daysSinceLastReview =
    card.lastReview > 0 ? Math.max(0, (now - card.lastReview) / (1000 * 60 * 60 * 24)) : 0;

  let newStability: number;
  let newDifficulty: number;
  let newState: FSRSState;
  let newLapses = card.lapses;
  let scheduledDays = 0;

  if (cfg.mode === 'steps') {
    const steps = cfg.stepsDays.length > 0 ? cfg.stepsDays : [...SRS_STEP_DAYS];
    const currIdx = getCurrentStepIndex(card, steps);

    if (rating === 1) {
      // Again: reset ladder step, mark learning/relearning, due immediately for retry
      scheduledDays = 0;
      newState = card.reps === 0 ? 'learning' : 'relearning';
      newLapses += 1;
      newStability = 0.4;
      newDifficulty =
        card.difficulty > 0 ? nextDifficulty(card.difficulty, rating) : initDifficulty(rating);
    } else if (rating === 2) {
      // Hard: hold/repeat current step (or step 0 = 1d if new)
      const nextIdx = currIdx < 0 ? 0 : currIdx;
      scheduledDays = steps[nextIdx];
      newState = 'review';
      // Ensure stability is strictly ordered Again < Hard < Good < Easy on initial review
      newStability = Math.max(1.0, scheduledDays * 0.85);
      newDifficulty =
        card.difficulty > 0 ? nextDifficulty(card.difficulty, rating) : initDifficulty(rating);
    } else if (rating === 3) {
      // Good: strictly advance along [1, 3, 7, 14, 30] days
      const nextIdx = Math.min(currIdx + 1, steps.length - 1);
      scheduledDays = steps[nextIdx];
      newState = 'review';
      newStability = Math.max(scheduledDays * 1.5, currIdx < 0 ? 2.0 : scheduledDays);
      newDifficulty =
        card.difficulty > 0 ? nextDifficulty(card.difficulty, rating) : initDifficulty(rating);
    } else {
      // Easy: jump +2 steps along ladder (capped at max step = 30d)
      const nextIdx = Math.min(currIdx + 2, steps.length - 1);
      scheduledDays = steps[nextIdx];
      newState = 'review';
      newStability = Math.max(scheduledDays * 2.0, 4.0);
      newDifficulty =
        card.difficulty > 0 ? nextDifficulty(card.difficulty, rating) : initDifficulty(rating);
    }
  } else {
    // Adaptive FSRS-6 Mode
    if (card.state === 'new') {
      newStability = initStability(rating);
      newDifficulty = initDifficulty(rating);
      newState = rating === 1 ? 'learning' : 'review';
      if (rating === 1) newLapses += 1;
    } else {
      const retrievability = calculateRetrievability(daysSinceLastReview, card.stability);
      newDifficulty = nextDifficulty(card.difficulty, rating);

      if (rating === 1) {
        newStability = nextForgetStability(card.stability, newDifficulty, retrievability);
        newState = 'relearning';
        newLapses += 1;
      } else {
        newStability = nextRecallStability(card.stability, newDifficulty, retrievability, rating);
        newState = 'review';
      }
    }

    scheduledDays =
      rating === 1 ? 0 : calculateInterval(newStability, cfg.desiredRetention, cfg.maximumInterval);
  }

  const dueDate = computeDueTimestamp(now, scheduledDays, cfg.reviewsAtDayStart);

  const updatedCard: FSRSCard = {
    ...card,
    stability: newStability,
    difficulty: newDifficulty,
    state: newState,
    elapsedDays: daysSinceLastReview,
    scheduledDays,
    reps: card.reps + 1,
    lapses: newLapses,
    lastReview: now,
    dueDate,
  };

  const log: ReviewLog = {
    cardId: card.id,
    rating,
    state: card.state,
    elapsedDays: daysSinceLastReview,
    scheduledDays,
    stability: newStability,
    difficulty: newDifficulty,
    reviewedAt: now,
  };

  return { card: updatedCard, log };
}

export function isCardDueForReview(
  card: FSRSCard,
  now: number = Date.now(),
  targetRetention: number = PARAMS.requestRetention
): boolean {
  if (card.state === 'learning' || card.state === 'relearning') return true;
  if (card.reps === 0 || card.state === 'new') return false;
  if (card.dueDate <= now) return true;
  if (card.stability > 0 && card.lastReview > 0 && card.scheduledDays <= 0) {
    const daysSinceReview = (now - card.lastReview) / (1000 * 60 * 60 * 24);
    return calculateRetrievability(daysSinceReview, card.stability) <= targetRetention;
  }
  return false;
}

export function getReviewDueCards(cards: FSRSCard[], now: number = Date.now()): FSRSCard[] {
  return cards.filter((c) => isCardDueForReview(c, now));
}

export function getNewCards(cards: FSRSCard[]): FSRSCard[] {
  return cards.filter((c) => c.reps === 0 && c.state === 'new');
}

// Get cards due for review (includes 'new' for backward compatibility with callers expecting initial queue)
export function getDueCards(cards: FSRSCard[], targetRetention: number = PARAMS.requestRetention): FSRSCard[] {
  const now = Date.now();
  return cards.filter((card) => {
    if (card.state === 'new') return true;
    return isCardDueForReview(card, now, targetRetention);
  });
}

export function formatInterval(days: number, t: Translator = englishT): string {
  if (days < 1) return t('Now');
  if (days < 30) return t('{n}d', { n: Math.round(days) });
  if (days < 365) return t('{n}mo', { n: Math.round(days / 30) });
  return t('{n}y', { n: (days / 365).toFixed(1) });
}

// Exact prediction of next intervals for all 4 ratings using active SRS mode
export function predictIntervals(card: FSRSCard, settings?: SrsSettings): Record<FSRSRating, number> {
  const cfg = settings ?? loadSrsSettings(card.repertoireId);
  const r1 = scheduleReview(card, 1, cfg).card.scheduledDays;
  const r2 = scheduleReview(card, 2, cfg).card.scheduledDays;
  const r3 = scheduleReview(card, 3, cfg).card.scheduledDays;
  const r4 = scheduleReview(card, 4, cfg).card.scheduledDays;
  return {
    1: r1,
    2: r2,
    3: r3,
    4: r4,
  };
}
