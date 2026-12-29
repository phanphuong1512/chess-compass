'use client';

import React from 'react';
import { BellRing } from 'lucide-react';
import CornerNotice from './CornerNotice';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { FEEDBACK_PROMPT_KEY, SESSION_COMPLETE_EVENT, parsePromptState } from '@/lib/feedback/prompt';
import { fetchReminders, saveReminders } from './reminderSetting';

const ASKED_KEY = 'cc_reminders_asked';

/** After a finished session, asks once per device whether to send reminder emails: they are off until someone says yes. */
export default function ReminderInvite() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [state, setState] = React.useState<'hidden' | 'ask' | 'on' | 'failed'>('hidden');

  React.useEffect(() => {
    if (!user) return;
    const onDone = async () => {
      try {
        if (localStorage.getItem(ASKED_KEY)) return;
        // One question at a time: FeedbackPrompt, mounted first, has just asked its own.
        const feedbackAt = parsePromptState(localStorage.getItem(FEEDBACK_PROMPT_KEY)).lastShownAt;
        if (feedbackAt && Date.now() - feedbackAt < 60_000) return;
      } catch {
        return; // storage blocked: it would ask after every session
      }
      if ((await fetchReminders()) === false) setState('ask');
    };
    window.addEventListener(SESSION_COMPLETE_EVENT, onDone);
    return () => window.removeEventListener(SESSION_COMPLETE_EVENT, onDone);
  }, [user]);

  if (state === 'hidden') return null;
  const close = () => {
    setState('hidden');
    try {
      localStorage.setItem(ASKED_KEY, '1');
    } catch {
      // storage blocked
    }
  };
  if (state === 'on') {
    return <CornerNotice icon={BellRing} tone="success" title={t('Reminder emails are on')} body={t('You can turn them off in Settings.')} onClose={close} autoCloseMs={5000} />;
  }
  return (
    <CornerNotice
      icon={BellRing}
      title={t('Remind you to review by email?')}
      body={state === 'failed' ? t('Could not save. Try again.') : t('At most once a week when moves are due and you are away. Also if you leave a payment unfinished.')}
      action={{ label: t('Turn on'), onClick: async () => setState((await saveReminders(true)) ? 'on' : 'failed') }}
      secondaryAction={{ label: t('Not now'), onClick: close }}
      onClose={close}
    />
  );
}
