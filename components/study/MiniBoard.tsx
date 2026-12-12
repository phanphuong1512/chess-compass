'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';

/** A static diagram of one position, like a figure in a chess book. */
export default function MiniBoard({
  fen,
  orientation = 'white',
  lastMove,
  size = 112,
  fluid = false,
  label,
}: {
  fen: string;
  orientation?: 'white' | 'black';
  lastMove?: [string, string];
  size?: number;
  /** Fill the parent's width instead of a fixed size (measured, then snapped like `size`). */
  fluid?: boolean;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<number | null>(null);
  useEffect(() => {
    if (!fluid || !holder.current) return;
    const el = holder.current;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (w > 0) setMeasured((prev) => (prev !== null && Math.abs(prev - w) < 0.5 ? prev : w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fluid]);
  const boardSize = fluid ? measured ?? size : size;
  const api = useRef<Api | null>(null);
  // Chessground floors cg-container to a multiple of 8 device pixels. Give cg-wrap slight
  // headroom (+1 device px) so subpixel rounding never drops a square, then snap the outer
  // clipped frame to cg-container's exact rendered width so zero gap shows on any edge.
  const [wrapPx, setWrapPx] = useState(boardSize);
  const [framePx, setFramePx] = useState(boardSize);

  useEffect(() => {
    const syncWrap = () => {
      const dpr = window.devicePixelRatio || 1;
      const snapped = Math.max(8, Math.floor((boardSize * dpr) / 8) * 8);
      setWrapPx((snapped + 1) / dpr);
    };
    syncWrap();
    window.addEventListener('resize', syncWrap);
    return () => window.removeEventListener('resize', syncWrap);
  }, [boardSize]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    api.current = Chessground(el, {
      fen,
      orientation,
      viewOnly: true,
      coordinates: false,
      lastMove: lastMove as [Key, Key] | undefined,
      animation: { enabled: false },
      drawable: { enabled: false, visible: false },
    });

    const syncFrame = () => {
      const container = el.querySelector('cg-container') as HTMLElement | null;
      const rendered = container ? parseFloat(container.style.width) : NaN;
      if (Number.isFinite(rendered) && rendered > 0) {
        setFramePx(rendered);
      } else {
        setFramePx(wrapPx);
      }
    };
    syncFrame();
    const raf = requestAnimationFrame(syncFrame);
    window.addEventListener('resize', syncFrame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncFrame);
      api.current?.destroy();
      api.current = null;
    };
  }, [fen, orientation, lastMove, wrapPx]);

  const frame = (
    <div
      role="img"
      aria-label={label}
      className="shrink-0 overflow-hidden rounded-md ring-1 ring-line [clip-path:inset(0_round_0.375rem)]"
      style={{ width: framePx, height: framePx }}
    >
      {/* clip-path on the frame keeps GPU-composited pieces flush within rounded corners with no extra edge sliver. */}
      <div ref={ref} style={{ width: wrapPx, height: wrapPx }} />
    </div>
  );
  if (!fluid) return frame;
  return (
    <div ref={holder} className="flex aspect-square w-full items-center justify-center">
      {frame}
    </div>
  );
}
