import { createEmptyCard, fsrs, generatorParameters, State, type Card, type FSRS, type Grade } from 'ts-fsrs';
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

// Memory model: ts-fsrs (MIT, open-spaced-repetition), the reference FSRS-6 implementation.
// Short-term learning steps are off: the app has its own "again = retry now" rule.
const DEFAULT_RETENTION = 0.9;
const engines = new Map<string, FSRS>();

function engine(requestRetention = DEFAULT_RETENTION, maximumInterval = 365): FSRS {
  const key = `${requestRetention}|${maximumInterval}`;
  let f = engines.get(key);
  if (!f) {
    f = fsrs(
      generatorParameters({
        request_retention: requestRetention,
        maximum_interval: maximumInterval,
        enable_short_term: false,
        enable_fuzz: false,
      })
    );
    engines.set(key, f);
  }
  return f;
}

const TO_LIB_STATE: Record<FSRSState, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

const DAY_MS = 24 * 60 * 60 * 1000;

function toLibCard(card: FSRSCard): Card {
  const isNew = card.state === 'new' || card.reps === 0 || !(card.stability > 0);
  if (isNew) return createEmptyCard(new Date(card.dueDate || 0));
  return {
    due: new Date(card.dueDate),
    stability: card.stability,
    difficulty: Math.min(10, Math.max(1, card.difficulty || 5)),
    scheduled_days: card.scheduledDays,
    learning_steps: 0,
    reps: card.reps,
    lapses: card.lapses,
    state: TO_LIB_STATE[card.state],
    last_review: card.lastReview > 0 ? new Date(card.lastReview) : undefined,
  };
}

/** Probability of recall after `elapsedDays` for a memory of the given stability (FSRS forgetting curve). */
export function calculateRetrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  const now = 1_000 * DAY_MS;
  const card: Card = {
    ...createEmptyCard(new Date(now)),
    state: State.Review,
    stability,
    difficulty: 5,
    reps: 1,
    last_review: new Date(now - elapsedDays * DAY_MS),
  };
  return engine().retrievability(card, new Date(now));
}

/** FSRS's next memory state for a rating, with no app rules applied. */
function memoryAfter(card: FSRSCard, rating: FSRSRating, now: number, cfg: SrsSettings) {
  const f = engine(cfg.desiredRetention, cfg.maximumInterval);
  return f.next(toLibCard(card), new Date(now), rating as Grade).card;
}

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
      newDifficulty = memoryAfter(card, rating, now, cfg).difficulty;
    } else if (rating === 2) {
      // Hard: hold/repeat current step (or step 0 = 1d if new)
      const nextIdx = currIdx < 0 ? 0 : currIdx;
      scheduledDays = steps[nextIdx];
      newState = 'review';
      // Ensure stability is strictly ordered Again < Hard < Good < Easy on initial review
      newStability = Math.max(1.0, scheduledDays * 0.85);
      newDifficulty = memoryAfter(card, rating, now, cfg).difficulty;
    } else if (rating === 3) {
      // Good: strictly advance along [1, 3, 7, 14, 30] days
      const nextIdx = Math.min(currIdx + 1, steps.length - 1);
      scheduledDays = steps[nextIdx];
      newState = 'review';
      newStability = Math.max(scheduledDays * 1.5, currIdx < 0 ? 2.0 : scheduledDays);
      newDifficulty = memoryAfter(card, rating, now, cfg).difficulty;
    } else {
      // Easy: jump +2 steps along ladder (capped at max step = 30d)
      const nextIdx = Math.min(currIdx + 2, steps.length - 1);
      scheduledDays = steps[nextIdx];
      newState = 'review';
      newStability = Math.max(scheduledDays * 2.0, 4.0);
      newDifficulty = memoryAfter(card, rating, now, cfg).difficulty;
    }
  } else {
    // Adaptive FSRS-6 mode: memory state and interval from ts-fsrs; "again" is retried at once.
    const next = memoryAfter(card, rating, now, cfg);
    newStability = next.stability;
    newDifficulty = next.difficulty;
    if (rating === 1) {
      newState = card.state === 'new' ? 'learning' : 'relearning';
      newLapses += 1;
      scheduledDays = 0;
    } else {
      newState = 'review';
      scheduledDays = next.scheduled_days;
    }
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
  targetRetention: number = DEFAULT_RETENTION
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
export function getDueCards(cards: FSRSCard[], targetRetention: number = DEFAULT_RETENTION): FSRSCard[] {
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
