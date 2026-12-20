/**
 * When to ask for feedback after a finished session (components/study/FeedbackPrompt.tsx). Rate-limited
 * so it reads as a question, not a nag: not before the second finished session, at most once a week,
 * never again after three dismissals, and quiet for 60 days after the user sent feedback.
 */

export const FEEDBACK_PROMPT_KEY = 'cc_feedback_prompt';
export const SESSION_COMPLETE_EVENT = 'cc:session-complete';
/** Sent by the feedback dialog after a message went through, so the prompt rests. */
export const FEEDBACK_SENT_EVENT = 'cc:feedback-sent';
export const MIN_SESSIONS = 2;
export const PROMPT_GAP_MS = 7 * 86_400_000;
export const AFTER_SENT_MS = 60 * 86_400_000;
export const MAX_DISMISSALS = 3;

export interface PromptState {
  sessions: number;
  lastShownAt: number | null;
  sentAt: number | null;
  dismissals: number;
}

export const EMPTY_PROMPT_STATE: PromptState = { sessions: 0, lastShownAt: null, sentAt: null, dismissals: 0 };

export function shouldPromptFeedback(s: PromptState, now: number): boolean {
  if (s.sessions < MIN_SESSIONS || s.dismissals >= MAX_DISMISSALS) return false;
  if (s.sentAt !== null && now - s.sentAt < AFTER_SENT_MS) return false;
  return s.lastShownAt === null || now - s.lastShownAt >= PROMPT_GAP_MS;
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

/** Parses the stored JSON; anything malformed falls back to the empty state. */
export function parsePromptState(raw: string | null): PromptState {
  if (!raw) return { ...EMPTY_PROMPT_STATE };
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    return {
      sessions: num(v.sessions) ?? 0,
      lastShownAt: num(v.lastShownAt),
      sentAt: num(v.sentAt),
      dismissals: num(v.dismissals) ?? 0,
    };
  } catch {
    return { ...EMPTY_PROMPT_STATE };
  }
}

/** Called by a session when it finishes; FeedbackPrompt listens. Browser only. */
export function notifySessionComplete(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SESSION_COMPLETE_EVENT));
}
