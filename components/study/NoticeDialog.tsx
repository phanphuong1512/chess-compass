'use client';

import React from 'react';
import { Gift } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';
import { openFeedbackDialog } from '@/components/study/FeedbackMenu';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';

// Outside the component: the workspace can mount twice, and the cached user still carries a closed message.
let closedId: number | null = null;

/** A message from the owner to this account, until it is closed once. Mounted once in the workspace. */
export default function NoticeDialog() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [, rerender] = React.useReducer((n: number) => n + 1, 0);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const notice = user?.notice && user.notice.id !== closedId ? user.notice : null;
  const id = notice?.id;

  React.useEffect(() => {
    if (id) closeRef.current?.focus();
  }, [id]);

  if (!notice) return null;
  const close = () => {
    closedId = notice.id;
    rerender();
    // If this fails, the message shows again on the next load.
    void fetch('/api/notices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: notice.id }),
      keepalive: true,
    }).catch(() => {});
  };

  return (
    <Dialog onClose={close} labelledBy="notice-title" className="max-w-md p-6 text-center">
      <Gift size={32} className="mx-auto text-ink" aria-hidden="true" />
      <h2 id="notice-title" className="mt-3 text-lg font-bold">{notice.title}</h2>
      <p className="mt-2 whitespace-pre-line text-sm text-fg-2">{notice.body}</p>
      <div className="mt-5 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            close();
            openFeedbackDialog();
          }}
          className="rounded-lg border border-line-strong px-4 py-2 text-sm font-semibold text-fg transition-colors hover:bg-fg/5"
        >
          {t('Send feedback')}
        </button>
        <button ref={closeRef} type="button" onClick={close} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong">
          {t('Close')}
        </button>
      </div>
    </Dialog>
  );
}
