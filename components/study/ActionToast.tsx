'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import CornerNotice from './CornerNotice';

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
  if (!toast) return null;
  const { actionLabel, onAction } = toast;
  return (
    <CornerNotice
      icon={toast.tone === 'success' ? CheckCircle2 : AlertTriangle}
      tone={toast.tone}
      title={toast.message}
      action={
        actionLabel && onAction
          ? {
              label: actionLabel,
              onClick: () => {
                onAction();
                onClose();
              },
            }
          : undefined
      }
      onClose={onClose}
      autoCloseMs={durationMs}
    />
  );
}
