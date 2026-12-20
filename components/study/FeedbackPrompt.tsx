'use client';

import React from 'react';
import { ChatCircleText, X } from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { openFeedbackDialog } from '@/components/study/FeedbackMenu';
import {
  FEEDBACK_PROMPT_KEY,
  FEEDBACK_SENT_EVENT,
  SESSION_COMPLETE_EVENT,
  parsePromptState,
  shouldPromptFeedback,
  type PromptState,
} from '@/lib/feedback/prompt';

function load(): PromptState {
  try {
    return parsePromptState(localStorage.getItem(FEEDBACK_PROMPT_KEY));
  } catch {
    return parsePromptState(null);
  }
}

function save(s: PromptState) {
  try {
    localStorage.setItem(FEEDBACK_PROMPT_KEY, JSON.stringify(s));
  } catch {
    // storage full or blocked: the prompt simply shows less predictably
  }
}

/**
 * A small card, not a modal, that asks for feedback after a finished session. It sits above the
 * feedback button and leaves the session summary usable. Rate-limited in lib/feedback/prompt.ts.
 */
export default function FeedbackPrompt() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!user) return;
    const onDone = () => {
      const now = Date.now();
      const s = { ...load() };
      s.sessions += 1;
      if (shouldPromptFeedback(s, now)) {
        s.lastShownAt = now;
        setOpen(true);
      }
      save(s);
    };
    const onSent = () => save({ ...load(), sentAt: Date.now() });
    window.addEventListener(SESSION_COMPLETE_EVENT, onDone);
    window.addEventListener(FEEDBACK_SENT_EVENT, onSent);
    return () => {
      window.removeEventListener(SESSION_COMPLETE_EVENT, onDone);
      window.removeEventListener(FEEDBACK_SENT_EVENT, onSent);
    };
  }, [user]);

  if (!open) return null;

  const dismiss = () => {
    const s = load();
    save({ ...s, dismissals: s.dismissals + 1 });
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="feedback-prompt-title"
      className="fixed bottom-24 right-4 z-[110] w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line-strong bg-raised p-4 shadow-[0_6px_20px_-6px_oklch(0_0_0/0.45)] sm:right-8 sm:bottom-28"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label={t('Close')}
        className="absolute right-2.5 top-2.5 rounded-lg p-1 text-fg-3 transition-colors hover:bg-fg/5 hover:text-fg"
      >
        <X size={16} aria-hidden="true" />
      </button>
      <div className="flex items-start gap-3 pr-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink/12 text-ink" aria-hidden="true">
          <ChatCircleText size={18} weight="bold" />
        </span>
        <div className="min-w-0">
          <h2 id="feedback-prompt-title" className="text-sm font-semibold text-fg">
            {t('Nice work. How was that session?')}
          </h2>
          <p className="mt-1 text-xs text-fg-2">{t('Tell us one thing that would make Chess Compass better for you.')}</p>
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={dismiss} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg">
          {t('Not now')}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            openFeedbackDialog();
          }}
          className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong"
        >
          {t('Share feedback')}
        </button>
      </div>
    </div>
  );
}
