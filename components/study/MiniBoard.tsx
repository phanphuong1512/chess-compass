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
  label,
}: {
  fen: string;
  orientation?: 'white' | 'black';
  lastMove?: [string, string];
  size?: number;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  // Chessground floors cg-container to a multiple of 8 device pixels. Give cg-wrap slight
  // headroom (+1 device px) so subpixel rounding never drops a square, then snap the outer
  // clipped frame to cg-container's exact rendered width so zero gap shows on any edge.
  const [wrapPx, setWrapPx] = useState(size);
  const [framePx, setFramePx] = useState(size);

  useEffect(() => {
    const syncWrap = () => {
      const dpr = window.devicePixelRatio || 1;
      const snapped = Math.max(8, Math.floor((size * dpr) / 8) * 8);
      setWrapPx((snapped + 1) / dpr);
    };
    syncWrap();
    window.addEventListener('resize', syncWrap);
    return () => window.removeEventListener('resize', syncWrap);
  }, [size]);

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

  return (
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
}
