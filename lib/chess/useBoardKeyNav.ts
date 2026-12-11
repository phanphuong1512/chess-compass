'use client';

import { useEffect, useRef } from 'react';

export interface BoardKeyNavOptions {
  enabled?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onFirst?: () => void;
  onLast?: () => void;
  onFlip?: () => void;
}

/**
 * Shared keyboard navigation hook for interactive chessboards across the app:
 * - ArrowLeft / ArrowRight: step backward / forward
 * - Home / End: jump to first / last move (when provided)
 * - f / F: flip board orientation (when provided)
 *
 * Ignores inputs, textareas, selects, contentEditable elements, sliders
 * (such as the board corner resize handle), and modifier chords.
 */
export function useBoardKeyNav({
  enabled = true,
  onPrev,
  onNext,
  onFirst,
  onLast,
  onFlip,
}: BoardKeyNavOptions): void {
  const callbacksRef = useRef({ onPrev, onNext, onFirst, onLast, onFlip });
  callbacksRef.current = { onPrev, onNext, onFirst, onLast, onFlip };

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable ||
          target.getAttribute('role') === 'slider'
        ) {
          return;
        }
      }

      const cb = callbacksRef.current;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        cb.onPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        cb.onNext();
      } else if (e.key === 'Home' && cb.onFirst) {
        e.preventDefault();
        cb.onFirst();
      } else if (e.key === 'End' && cb.onLast) {
        e.preventDefault();
        cb.onLast();
      } else if ((e.key === 'f' || e.key === 'F') && cb.onFlip) {
        e.preventDefault();
        cb.onFlip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
}
