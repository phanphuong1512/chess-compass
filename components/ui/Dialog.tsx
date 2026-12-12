'use client';

import * as React from 'react';
import { cn } from '@/lib/cn';

interface DialogProps {
  /** Called on Escape and on a press on the backdrop. */
  onClose: () => void;
  /** Id of the element that names the dialog (usually its heading). */
  labelledBy: string;
  /** Size and padding of the panel, e.g. "max-w-sm p-6". */
  className?: string;
  /** Stacking layer; dialogs opened from another dialog sit higher. */
  zIndex?: number;
  /** Tall dialogs start at the top on small screens and scroll. */
  align?: 'center' | 'top';
  children: React.ReactNode;
}

/**
 * Modal shell shared by the small dialogs: scrim, centred panel, Escape and
 * backdrop to close, and the dialog role for assistive technology.
 */
export default function Dialog({ onClose, labelledBy, className, zIndex = 120, align = 'center', children }: DialogProps) {
  // A ref, so a new onClose each render does not re-add the key listener.
  const closeRef = React.useRef(onClose);
  React.useEffect(() => {
    closeRef.current = onClose;
  });

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div
      className={cn(
        'fixed inset-0 flex justify-center overflow-y-auto bg-scrim backdrop-blur-sm',
        align === 'top' ? 'items-start p-3 sm:items-center sm:p-6' : 'items-center p-4'
      )}
      style={{ zIndex }}
      onPointerDown={(e) => e.target === e.currentTarget && closeRef.current()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn('relative w-full rounded-2xl border border-line bg-surface text-fg shadow-2xl', className)}
      >
        {children}
      </div>
    </div>
  );
}
