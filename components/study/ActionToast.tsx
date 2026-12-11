'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';

export interface ActionToastData {
  tone: 'success' | 'error';
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * A small notice in the corner for work that finished in the background, with an optional
 * action. It never moves the user to another page by itself. Closes after `durationMs`.
 */
export default function ActionToast({
  toast,
  onClose,
  durationMs = 8000,
}: {
  toast: ActionToastData | null;
  onClose: () => void;
  durationMs?: number;
}) {
  const { t } = useI18n();

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(timer);
  }, [toast, onClose, durationMs]);

  if (!toast) return null;
  const Icon = toast.tone === 'success' ? CheckCircle2 : AlertTriangle;

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
      className="fixed bottom-20 right-4 z-[110] flex w-[min(24rem,calc(100vw-2rem))] items-start gap-3 rounded-xl border border-line bg-raised p-3 text-sm text-fg shadow-2xl"
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${toast.tone === 'success' ? 'text-win' : 'text-loss'}`} aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={() => {
            toast.onAction?.();
            onClose();
          }}
          className="shrink-0 whitespace-nowrap rounded-lg bg-ink px-3 py-1 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong"
        >
          {toast.actionLabel}
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded p-0.5 text-fg-3 transition-colors hover:text-fg"
        aria-label={t('Close')}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
