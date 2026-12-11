export const FEEDBACK_CATEGORIES = ['bug', 'idea', 'other'] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

/** Short enough for one sentence, long enough to say what happened. */
export const FEEDBACK_MIN_LENGTH = 10;
export const FEEDBACK_MAX_LENGTH = 2000;
export const FEEDBACK_PAGE_MAX_LENGTH = 200;

export interface FeedbackInput {
  category: FeedbackCategory;
  message: string;
  page: string | null;
}

export type FeedbackValidation = { ok: true; value: FeedbackInput } | { ok: false; error: string };

export function isFeedbackCategory(v: unknown): v is FeedbackCategory {
  return typeof v === 'string' && (FEEDBACK_CATEGORIES as readonly string[]).includes(v);
}

/** Keeps only a same-origin path such as `/repertoire?x=1`; anything else becomes null. */
export function normalizeFeedbackPage(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const page = v.trim();
  if (!page.startsWith('/') || page.startsWith('//')) return null;
  if (page.length > FEEDBACK_PAGE_MAX_LENGTH) return null;
  if (/[\u0000-\u001f\u007f]/.test(page)) return null;
  return page;
}

/** Validates a POST /api/feedback body. Error strings are i18n keys. */
export function validateFeedback(body: unknown): FeedbackValidation {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid feedback' };
  const b = body as Record<string, unknown>;
  if (!isFeedbackCategory(b.category)) return { ok: false, error: 'Invalid feedback category' };
  if (typeof b.message !== 'string') return { ok: false, error: 'Feedback message is required' };
  const message = b.message.trim();
  if (!message) return { ok: false, error: 'Feedback message is required' };
  if (message.length < FEEDBACK_MIN_LENGTH) return { ok: false, error: 'Feedback message is too short' };
  if (message.length > FEEDBACK_MAX_LENGTH) return { ok: false, error: 'Feedback message is too long' };
  return { ok: true, value: { category: b.category, message, page: normalizeFeedbackPage(b.page) } };
}
