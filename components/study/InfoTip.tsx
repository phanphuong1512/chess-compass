'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle } from 'lucide-react';

export interface InfoTipProps {
  label: string;
  title?: string;
  content: React.ReactNode;
  trigger?: React.ReactNode;
  triggerClassName?: string;
  widthClassName?: string;
  popoverWidth?: number;
}

interface TipPosition {
  left: number;
  top: number;
  below: boolean;
}

const DEFAULT_WIDTH = 256;
const VIEWPORT_MARGIN = 12;
const TRIGGER_GAP = 8;

/**
 * Portal-rendered hover/focus/tap tooltip styled to match DESIGN.md.
 * Uses fixed positioning in document.body so it is never clipped inside
 * overflow-hidden panels or scrollable tables.
 */
export function InfoTip({
  label,
  title,
  content,
  trigger,
  triggerClassName,
  widthClassName = 'w-64',
  popoverWidth = DEFAULT_WIDTH,
}: InfoTipProps) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<TipPosition | null>(null);

  const measure = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const minTopSpace = popoverWidth >= 300 ? 240 : 110;
    const below = rect.top < minTopSpace;
    const idealLeft = rect.left + rect.width / 2 - popoverWidth / 2;
    const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - popoverWidth - VIEWPORT_MARGIN);
    const left = Math.max(VIEWPORT_MARGIN, Math.min(maxLeft, idealLeft));
    const top = below ? rect.bottom + TRIGGER_GAP : rect.top - TRIGGER_GAP;
    setPos({ left, top, below });
  }, [popoverWidth]);

  const show = useCallback(() => {
    measure();
    setOpen(true);
  }, [measure]);

  const hide = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onViewportChange = () => measure();
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onViewportChange, true);
    window.addEventListener('resize', onViewportChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onViewportChange, true);
      window.removeEventListener('resize', onViewportChange);
    };
  }, [open, measure]);

  const defaultClass =
    'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-fg-3 transition-colors hover:bg-sunken hover:text-ink focus-visible:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          if (open) {
            hide();
          } else {
            show();
          }
        }}
        className={triggerClassName ?? defaultClass}
      >
        {trigger ?? <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
      {open &&
        pos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            style={{
              left: pos.left,
              top: pos.top,
              transform: pos.below ? undefined : 'translateY(-100%)',
            }}
            className={`pointer-events-none fixed z-50 ${widthClassName} max-w-[calc(100vw-24px)] rounded-lg border border-line-strong bg-raised px-3 py-2 text-left text-xs leading-relaxed text-fg-2`}
          >
            {title && <p className="mb-0.5 font-semibold text-fg">{title}</p>}
            <div>{content}</div>
          </div>,
          document.body,
        )}
    </>
  );
}
