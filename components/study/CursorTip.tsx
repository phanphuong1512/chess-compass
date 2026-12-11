'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const OFFSET = 14;
const MARGIN = 8;
const WIDTH = 260;

interface CursorTipProps {
  /** Short heading in the tip (usually the badge's own words). */
  title?: string;
  /** What the badge means. */
  content: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Explains a badge or label: the tip follows the mouse while it is over it, opens under it on
 * keyboard focus, and toggles with a tap on touch screens. Rendered in a portal so tables and
 * scroll areas never clip it.
 */
export default function CursorTip({ title, content, children, className = '' }: CursorTipProps) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState({ w: WIDTH, h: 80 });

  useEffect(() => {
    if (point && tipRef.current) {
      const r = tipRef.current.getBoundingClientRect();
      if (Math.abs(r.width - size.w) > 1 || Math.abs(r.height - size.h) > 1) setSize({ w: r.width, h: r.height });
    }
  }, [point, size.w, size.h]);

  useEffect(() => {
    if (!point) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (e.type === 'pointerdown' && ref.current?.contains(e.target as Node)) return;
      setPoint(null);
    };
    window.addEventListener('keydown', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('pointerdown', close);
    return () => {
      window.removeEventListener('keydown', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('pointerdown', close);
    };
  }, [point]);

  const fromElement = () => {
    const r = ref.current?.getBoundingClientRect();
    if (r) setPoint({ x: r.left + r.width / 2, y: r.bottom });
  };

  let left = 0;
  let top = 0;
  if (point && typeof window !== 'undefined') {
    left = point.x + OFFSET;
    top = point.y + OFFSET;
    if (left + size.w > window.innerWidth - MARGIN) left = Math.max(MARGIN, point.x - OFFSET - size.w);
    if (top + size.h > window.innerHeight - MARGIN) top = Math.max(MARGIN, point.y - OFFSET - size.h);
  }

  return (
    <>
      <span
        ref={ref}
        tabIndex={0}
        aria-describedby={point ? id : undefined}
        onPointerMove={(e) => e.pointerType === 'mouse' && setPoint({ x: e.clientX, y: e.clientY })}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setPoint(null)}
        onPointerUp={(e) => {
          if (e.pointerType === 'mouse') return;
          if (point) setPoint(null);
          else fromElement();
        }}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && fromElement()}
        onBlur={() => setPoint(null)}
        className={`cursor-help rounded-md ${className}`}
      >
        {children}
      </span>
      {point &&
        createPortal(
          <div
            ref={tipRef}
            id={id}
            role="tooltip"
            style={{ left, top, maxWidth: WIDTH }}
            className="pointer-events-none fixed z-[130] w-max rounded-lg border border-line-strong bg-raised px-3 py-2 text-xs leading-relaxed text-fg-2 shadow-xl"
          >
            {title && <p className="mb-0.5 font-semibold text-fg">{title}</p>}
            {content}
          </div>,
          document.body
        )}
    </>
  );
}
