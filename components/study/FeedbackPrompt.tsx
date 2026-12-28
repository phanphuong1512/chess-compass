'use client';

import React from 'react';
import { MessageSquareText } from 'lucide-react';
import CornerNotice from './CornerNotice';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { openFeedbackDialog } from '@/components/study/FeedbackMenu';
import { GIFT_DAYS } from '@/lib/billing/rewardRules';
import { fetchRewards } from './InviteCard';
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
  const [gift, setGift] = React.useState(false);

  React.useEffect(() => {
    if (!user) return;
    const onDone = () => {
      const now = Date.now();
      const s = { ...load() };
      s.sessions += 1;
      if (shouldPromptFeedback(s, now)) {
        s.lastShownAt = now;
        void fetchRewards().then((r) => {
          setGift(!!r?.feedbackGift);
          setOpen(true);
        });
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
    <CornerNotice
      icon={MessageSquareText}
      title={t('Nice work. How was that session?')}
      body={
        gift
          ? t('Tell us one thing to improve. Your first feedback earns {n} days of Premium.', { n: GIFT_DAYS })
          : t('Tell us one thing that would make Chess Compass better for you.')
      }
      action={{
        label: t('Share feedback'),
        onClick: () => {
          setOpen(false);
          openFeedbackDialog();
        },
      }}
      secondaryAction={{ label: t('Not now'), onClick: dismiss }}
      onClose={dismiss}
    />
  );
}
