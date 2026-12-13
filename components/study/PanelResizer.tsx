'use client';

import React, { useRef } from 'react';
import { GripHorizontal, GripVertical } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';

/**
 * A drag handle on the border between two panels, with a six-dot grip in its middle.
 * `axis="x"` sits on a vertical border and resizes a width; `axis="y"` sits on a horizontal border.
 * `onResize` gets the pointer's travel since the drag began; double-click resets; arrow keys step 16px.
 * It takes no layout space: it overlays the border of its positioned parent.
 */
export default function PanelResizer({
  axis,
  edge,
  label,
  onStart,
  onResize,
  onReset,
  onStep,
}: {
  axis: 'x' | 'y';
  /** Which border of the parent it sits on. */
  edge: 'left' | 'right' | 'top';
  label: string;
  onStart: () => void;
  onResize: (travel: number) => void;
  onReset: () => void;
  onStep: (delta: number) => void;
}) {
  const { t } = useI18n();
  const start = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const latestTravel = useRef<number>(0);
  const Grip = axis === 'x' ? GripVertical : GripHorizontal;
  const place =
    edge === 'left'
      ? 'left-0 top-0 h-full w-2.5 -translate-x-1/2 cursor-col-resize'
      : edge === 'right'
        ? 'right-0 top-0 h-full w-2.5 translate-x-1/2 cursor-col-resize'
        : 'left-0 top-0 h-2.5 w-full -translate-y-1/2 cursor-row-resize';
  return (
    <div
      role="separator"
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      aria-label={label}
      title={t('Drag to resize · double-click to reset')}
      tabIndex={0}
      data-no-tip
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        start.current = axis === 'x' ? e.clientX : e.clientY;
        onStart();
        document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
        document.body.style.userSelect = 'none';
      }}
      onPointerMove={(e) => {
        if (start.current === null) return;
        latestTravel.current = (axis === 'x' ? e.clientX : e.clientY) - start.current;
        if (rafRef.current === null) {
          rafRef.current = window.requestAnimationFrame(() => {
            rafRef.current = null;
            if (start.current !== null) onResize(latestTravel.current);
          });
        }
      }}
      onPointerUp={() => {
        start.current = null;
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }}
      onPointerCancel={() => {
        start.current = null;
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }}
      onDoubleClick={onReset}
      onKeyDown={(e) => {
        const back = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
        const fwd = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
        if (e.key === back) onStep(-16);
        else if (e.key === fwd) onStep(16);
        else return;
        e.preventDefault();
      }}
      className={`group/resizer absolute z-30 flex touch-none items-center justify-center outline-none ${place}`}
    >
      <span className={`absolute bg-ink opacity-0 transition-opacity group-hover/resizer:opacity-60 group-focus-visible/resizer:opacity-100 group-active/resizer:opacity-100 ${axis === 'x' ? 'inset-y-0 left-1/2 w-0.5 -translate-x-1/2' : 'inset-x-0 top-1/2 h-0.5 -translate-y-1/2'}`} aria-hidden="true" />
      <span
        className={`relative flex items-center justify-center rounded-md border border-line-strong bg-raised text-fg-3 transition-colors group-hover/resizer:border-ink group-hover/resizer:text-ink ${axis === 'x' ? 'h-7 w-3.5' : 'h-3.5 w-7'}`}
        aria-hidden="true"
      >
        <Grip className="h-3 w-3" />
      </span>
    </div>
  );
}
