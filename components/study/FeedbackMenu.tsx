'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { ChatCircleText, Bug, Lightbulb, DotsThree, CheckCircle } from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { FEEDBACK_MAX_LENGTH, type FeedbackCategory } from '@/lib/feedback/validate';
import { tk } from '@/lib/i18n';
import { usePopover } from './usePopover';

const CATEGORIES: Array<{ value: FeedbackCategory; label: string; Icon: React.ElementType }> = [
  { value: 'bug', label: tk('Bug'), Icon: Bug },
  { value: 'idea', label: tk('Idea'), Icon: Lightbulb },
  { value: 'other', label: tk('Other'), Icon: DotsThree },
];

/**
 * Feedback button in the sidebar footer (signed-in users only). The dialog is positioned
 * against the footer's utility row, which must be `relative`.
 */
export default function FeedbackMenu() {
  const { t } = useI18n();
  const pathname = usePathname();
  const { open, setOpen, rootRef } = usePopover();
  const [category, setCategory] = React.useState<FeedbackCategory>('bug');
  const [message, setMessage] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);
  const textRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    if (open) {
      setSent(false);
      setError(null);
      requestAnimationFrame(() => textRef.current?.focus());
    }
  }, [open]);

  const trimmed = message.trim();
  const tooLong = trimmed.length > FEEDBACK_MAX_LENGTH;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed || tooLong || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, message: trimmed, page: pathname }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (!res.ok || !body?.success) {
        setError(t(body?.error || 'Could not send feedback.'));
        return;
      }
      setMessage('');
      setSent(true);
    } catch {
      setError(t('Could not send feedback.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div ref={rootRef}>
      <button
        type="button"
        aria-label={t('Send feedback')}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors duration-150 ${
          open ? 'bg-rail-active text-rail-fg' : 'text-rail-fg-2 hover:bg-rail-hover hover:text-rail-fg'
        }`}
      >
        <ChatCircleText size={16} weight={open ? 'fill' : 'regular'} aria-hidden="true" />
        <span className="truncate">{t('Feedback')}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('Send feedback')}
          className="absolute bottom-full left-0 z-50 mb-2 w-[300px] max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-raised p-3 text-fg shadow-[0_8px_24px_-8px_oklch(0_0_0/0.35)]"
        >
          {sent ? (
            <div className="space-y-3 py-2 text-center">
              <CheckCircle size={28} weight="fill" className="mx-auto text-win" aria-hidden="true" />
              <p className="text-sm font-semibold" role="status">{t('Thanks! Your feedback was sent.')}</p>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="rounded-lg border border-line-strong px-2.5 py-1 text-xs font-semibold text-fg hover:border-ink hover:text-ink"
                >
                  {t('Send another')}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-fg-2 hover:text-fg"
                >
                  {t('Close')}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={send} className="space-y-2.5">
              <div>
                <p className="text-sm font-semibold">{t('Send feedback')}</p>
                <p className="text-2xs text-fg-3">{t('Report a bug or suggest an idea. Only the developer reads it.')}</p>
              </div>
              <div role="group" aria-label={t('Category')} className="grid grid-cols-3 gap-0.5 rounded-lg bg-sunken p-0.5">
                {CATEGORIES.map(({ value, label, Icon }) => {
                  const active = value === category;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(value)}
                      className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        active ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-fg-2 hover:text-fg'
                      }`}
                    >
                      <Icon size={14} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                      {t(label)}
                    </button>
                  );
                })}
              </div>
              <label className="block">
                <span className="sr-only">{t('Message')}</span>
                <textarea
                  ref={textRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(e);
                  }}
                  rows={5}
                  maxLength={FEEDBACK_MAX_LENGTH + 200}
                  placeholder={category === 'bug' ? t('What happened, and what did you expect?') : t('What would make the app better for you?')}
                  className="block w-full resize-y rounded-lg border border-line bg-sunken px-2.5 py-2 text-sm text-fg placeholder:text-fg-3 focus:border-ink focus:outline-none"
                />
              </label>
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-2xs tabular-nums ${error || tooLong ? 'text-loss' : 'text-fg-3'}`}
                  role={error ? 'alert' : undefined}
                >
                  {error ?? `${trimmed.length}/${FEEDBACK_MAX_LENGTH}`}
                </p>
                <button
                  type="submit"
                  disabled={!trimmed || tooLong || sending}
                  className="rounded-lg bg-ink px-3 py-1.5 text-xs font-bold text-on-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {sending ? t('Sending…') : t('Send')}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
