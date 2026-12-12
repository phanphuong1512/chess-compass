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
  // Chessground floors the board to whole device pixels per square, so a box that is not a multiple
  // of 8 device pixels (browser zoom, 1.25x screens) leaves a sliver at the right and bottom edge.
  const [px, setPx] = useState(size);
  useEffect(() => {
    const snap = () => {
      const dpr = window.devicePixelRatio || 1;
      // +0.1 device px: layout rounds widths to 1/64 px, and 76.796875 × 1.25 would floor a whole square short.
      setPx((Math.max(8, Math.floor((size * dpr) / 8) * 8) + 0.1) / dpr);
    };
    snap();
    window.addEventListener('resize', snap);
    return () => window.removeEventListener('resize', snap);
  }, [size]);

  useEffect(() => {
    if (!ref.current) return;
    api.current = Chessground(ref.current, {
      fen,
      orientation,
      viewOnly: true,
      coordinates: false,
      lastMove: lastMove as [Key, Key] | undefined,
      animation: { enabled: false },
      drawable: { enabled: false, visible: false },
    });
    return () => {
      api.current?.destroy();
      api.current = null;
    };
  }, [fen, orientation, lastMove, px]);

  return (
    <div role="img" aria-label={label} className="shrink-0 overflow-hidden rounded-md ring-1 ring-line" style={{ width: px, height: px }}>
      {/* clip-path, not just overflow-hidden: chessground pieces sit on their own GPU layers, which a rounded overflow clip can miss at the corners. */}
      <div ref={ref} className="h-full w-full [clip-path:inset(0_round_0.375rem)]" />
    </div>
  );
}
