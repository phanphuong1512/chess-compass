'use client';

import React, { useEffect, useRef } from 'react';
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
  }, [fen, orientation, lastMove]);

  return (
    <div role="img" aria-label={label} className="shrink-0 overflow-hidden rounded-md ring-1 ring-line" style={{ width: size, height: size }}>
      <div ref={ref} className="h-full w-full" />
    </div>
  );
}
