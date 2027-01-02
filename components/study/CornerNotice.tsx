'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, type LucideIcon } from 'lucide-react';
import type { CtaId } from '@/lib/usage/events';
import { useI18n } from '@/components/i18n/I18nProvider';

const STACK_ID = 'cc-notices';

/** The one place notices appear: bottom right, above the feedback button, newest at the bottom. */
export function CornerNoticeStack() {
  return (
    <div
      id={STACK_ID}
      className="pointer-events-none fixed bottom-24 right-4 z-[110] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 sm:bottom-[6.5rem] sm:right-8"
    />
  );
}

const TONE = {
  info: 'bg-ink/12 text-ink',
  success: 'bg-win/12 text-win',
  error: 'bg-loss/12 text-loss',
};

interface Props {
  icon: LucideIcon | React.ReactElement;
  tone?: keyof typeof TONE;
  iconClassName?: string;
  title: string;
  body?: string;
  /** Extra content under the text, e.g. the streak week. */
  children?: React.ReactNode;
  /** cta: name under which the button is counted (lib/usage/events.ts). */
  action?: { label: string; onClick: () => void; cta?: CtaId };
  secondaryAction?: { label: string; onClick: () => void };
  /** Omit for a notice that ends with the work it reports. */
  onClose?: () => void;
  /** Closes by itself after this long; hovering or focusing the notice holds it. */
  autoCloseMs?: number;
}

/** Every notice in the bottom-right corner uses this shell, so they share one look and never overlap. */
export default function CornerNotice({
  icon,
  tone = 'info',
  iconClassName = '',
  title,
  body,
  children,
  action,
  secondaryAction,
  onClose,
  autoCloseMs,
}: Props) {
  const { t } = useI18n();
  const [stack, setStack] = useState<HTMLElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => setStack(document.getElementById(STACK_ID)), []);

  const held = hovered || focused;
  useEffect(() => {
    if (!autoCloseMs || held) return;
    const timer = window.setTimeout(() => closeRef.current?.(), autoCloseMs);
    return () => window.clearTimeout(timer);
  }, [autoCloseMs, held, title]);

  if (!stack) return null;
  return createPortal(
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className="pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-raised p-3.5 text-fg shadow-2xl"
    >
      {React.isValidElement(icon) ? (
        icon
      ) : (
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONE[tone]}`} aria-hidden="true">
          {React.createElement(icon as LucideIcon, { className: `h-[18px] w-[18px] ${iconClassName}` })}
        </span>
      )}
      <div className="min-w-0 flex-1 self-center">
        <p className="text-sm font-semibold leading-snug text-fg [overflow-wrap:anywhere]">{title}</p>
        {body && <p className="mt-0.5 text-xs leading-snug text-fg-2">{body}</p>}
        {children}
        {(action || secondaryAction) && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {action && (
              <button
                type="button"
                data-cta={action.cta}
                onClick={action.onClick}
                className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong"
              >
                {action.label}
              </button>
            )}
            {secondaryAction && (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
              >
                {secondaryAction.label}
              </button>
            )}
          </div>
        )}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close')}
          className="-mr-1 -mt-1 shrink-0 rounded-lg p-1 text-fg-3 transition-colors hover:bg-fg/5 hover:text-fg"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>,
    stack
  );
}
