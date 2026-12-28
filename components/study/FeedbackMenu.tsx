'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { ChatCircleDots, ChatCircleText, CaretDown, Check, CheckCircle, PaperPlaneTilt, X } from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { FEEDBACK_MAX_LENGTH, FEEDBACK_MIN_LENGTH, type FeedbackCategory } from '@/lib/feedback/validate';
import { tk } from '@/lib/i18n';
import { FEEDBACK_SENT_EVENT } from '@/lib/feedback/prompt';
import { notifyPlanChanged } from '@/lib/billing/premiumEvents';
import { GIFT_DAYS } from '@/lib/billing/rewardRules';
import { fetchRewards } from './InviteCard';

const OPEN_FEEDBACK_EVENT = 'cc:open-feedback';

export function openFeedbackDialog() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OPEN_FEEDBACK_EVENT));
  }
}

const SUBJECTS: Array<{ value: FeedbackCategory; label: string }> = [
  { value: 'bug', label: tk('Bug report') },
  { value: 'idea', label: tk('Feature request') },
  { value: 'other', label: tk('General feedback') },
];

/**
 * Feedback for signed-in users: a round button in the bottom-right corner (on phones it would cover
 * page buttons, so it is only in the account menu there),
 * opening a dialog with a subject, the message and the address replies go to.
 */
export default function FeedbackMenu({ hideButton = false }: { hideButton?: boolean }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [subjectOpen, setSubjectOpen] = React.useState(false);
  const [category, setCategory] = React.useState<FeedbackCategory>('other');
  const [message, setMessage] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);
  /** 'open': the first-feedback gift can still be earned; 'given': this message just earned it. */
  const [gift, setGift] = React.useState<'open' | 'given' | null>(null);
  const textRef = React.useRef<HTMLTextAreaElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const close = React.useCallback(() => {
    setOpen(false);
    setSubjectOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  React.useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_FEEDBACK_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_FEEDBACK_EVENT, onOpen);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    setSent(false);
    setError(null);
    setGift(null);
    let live = true;
    void fetchRewards().then((r) => live && r?.feedbackGift && setGift((g) => g ?? 'open'));
    requestAnimationFrame(() => textRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (subjectOpen) setSubjectOpen(false);
      else close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      live = false;
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!user) return null;

  const trimmed = message.trim();
  const tooShort = trimmed.length < FEEDBACK_MIN_LENGTH;
  const tooLong = trimmed.length > FEEDBACK_MAX_LENGTH;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tooShort || tooLong || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, message: trimmed, page: pathname }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: string; data?: { gift?: boolean } } | null;
      if (!res.ok || !body?.success) {
        setError(t(body?.error || 'Could not send feedback.'));
        return;
      }
      setMessage('');
      setSent(true);
      setGift(body.data?.gift ? 'given' : null);
      if (body.data?.gift) notifyPlanChanged();
      window.dispatchEvent(new Event(FEEDBACK_SENT_EVENT));
    } catch {
      setError(t('Could not send feedback.'));
    } finally {
      setSending(false);
    }
  };

  const subject = SUBJECTS.find((s) => s.value === category) ?? SUBJECTS[2];

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t('Send feedback')}
        title={t('Send feedback')}
        className={`fixed bottom-8 right-8 z-40 ${hideButton ? 'hidden' : 'hidden md:flex'} h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-raised text-fg shadow-[0_6px_20px_-6px_oklch(0_0_0/0.45)] transition-colors hover:border-ink hover:text-ink`}
      >
        <ChatCircleText size={22} aria-hidden="true" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-scrim p-4 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && close()}>
          <div role="dialog" aria-modal="true" aria-labelledby="feedback-title" className="relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface text-fg shadow-2xl">
            <button
              type="button"
              onClick={close}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
              aria-label={t('Close')}
            >
              <X size={18} aria-hidden="true" />
            </button>

            <div className="flex flex-col items-center gap-1 border-b border-line bg-ink/[0.07] px-6 pb-5 pt-6 text-center">
              <ChatCircleDots size={40} weight="fill" className="text-ink" aria-hidden="true" />
              <h2 id="feedback-title" className="mt-1 text-lg font-bold">{t('Send feedback')}</h2>
              <p className={`text-sm ${gift === 'open' ? 'font-semibold text-ink' : 'text-fg-2'}`}>
                {gift === 'open' ? t('Your first feedback earns {n} days of Premium', { n: GIFT_DAYS }) : t('Help us make Chess Compass better')}
              </p>
            </div>

            {sent ? (
              <div className="flex flex-col items-center gap-3 px-6 py-8 text-center" role="status">
                <CheckCircle size={36} weight="fill" className="text-win" aria-hidden="true" />
                <p className="text-sm font-semibold">{t('Thanks! Your feedback was sent.')}</p>
                {gift === 'given' && <p className="text-sm font-semibold text-win">{t('{n} days of Premium were added to your account.', { n: GIFT_DAYS })}</p>}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSent(false)} className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-sunken">
                    {t('Send another')}
                  </button>
                  <button type="button" onClick={close} className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong">
                    {t('Close')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={send} className="space-y-4 px-6 pb-6 pt-5">
                <div>
                  <p id="feedback-subject" className="mb-1.5 text-sm font-medium">{t('Subject')}</p>
                  <div className="relative w-fit">
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={subjectOpen}
                      aria-labelledby="feedback-subject"
                      onClick={() => setSubjectOpen((v) => !v)}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong bg-sunken px-3.5 text-sm transition-colors hover:border-ink"
                    >
                      {t(subject.label)}
                      <CaretDown size={14} className={`text-fg-2 transition-transform ${subjectOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                    {subjectOpen && (
                      <ul role="listbox" aria-labelledby="feedback-subject" className="absolute left-0 top-full z-10 mt-1 w-56 rounded-xl border border-line bg-raised p-1 shadow-xl">
                        {SUBJECTS.map((s) => (
                          <li key={s.value}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={s.value === category}
                              onClick={() => {
                                setCategory(s.value);
                                setSubjectOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-fg/5 ${s.value === category ? 'bg-fg/5' : ''}`}
                            >
                              {t(s.label)}
                              {s.value === category && <Check size={14} weight="bold" className="text-ink" aria-hidden="true" />}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
                    {t('Message')}
                    <span className={`text-2xs tabular-nums ${tooLong ? 'text-loss' : 'text-fg-3'}`}>
                      {tooShort ? `${trimmed.length}/${FEEDBACK_MIN_LENGTH}` : `${trimmed.length}/${FEEDBACK_MAX_LENGTH}`}
                    </span>
                  </span>
                  <textarea
                    ref={textRef}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                    placeholder={
                      category === 'bug'
                        ? t('What happened, and what did you expect?')
                        : category === 'idea'
                          ? t('What would make the app better for you?')
                          : t('Tell us what is on your mind…')
                    }
                    className="w-full resize-y rounded-xl border border-line-strong bg-sunken px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-3 focus:border-ink"
                  />
                </label>

                {error && (
                  <p className="text-xs text-loss" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={tooShort || tooLong || sending}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <PaperPlaneTilt size={16} aria-hidden="true" />
                  {sending ? t('Sending…') : t('Send feedback')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
