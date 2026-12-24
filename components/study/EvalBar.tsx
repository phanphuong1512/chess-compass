'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { EngineScore } from '@/types/chess';
import { cpToWinPercent } from '@/lib/chess/moveGrading';

interface EvalBarProps {
  score: EngineScore | null;
  orientation?: 'white' | 'black';
  vertical?: boolean;
}

export default function EvalBar({ score, orientation = 'white', vertical = true }: EvalBarProps) {
  const { whitePct, displayText, whiteFavored } = useMemo(() => {
    if (!score) {
      return { whitePct: 50, displayText: '0.0', whiteFavored: true };
    }

    if (score.type === 'mate') {
      const mateIn = score.value;
      if (mateIn === 0) {
        return { whitePct: 50, displayText: '#', whiteFavored: true };
      }
      const isWhiteMate = mateIn > 0;
      return {
        whitePct: isWhiteMate ? 100 : 0,
        displayText: `${isWhiteMate ? '+' : '-'}M${Math.abs(mateIn)}`,
        whiteFavored: isWhiteMate,
      };
    }

    // The bar shows White's win chance (Lichess curve), kept off the very ends so both colours show.
    const cp = score.value;
    const clamped = Math.max(3, Math.min(97, cpToWinPercent(cp)));
    // One decimal under 10 pawns, whole pawns above, so the label fits the narrow bar.
    const formatted = (Math.abs(cp) / 100).toFixed(Math.abs(cp) >= 1000 ? 0 : 1);
    const sign = cp > 0 ? '+' : cp < 0 ? '-' : '';

    return {
      whitePct: clamped,
      displayText: `${sign}${formatted}`,
      whiteFavored: cp >= 0,
    };
  }, [score]);

  const blackPct = 100 - whitePct;

  if (vertical) {
    // When board is oriented as White: Black is on top, White is on bottom.
    // When board is oriented as Black: White is on top, Black is on bottom.
    const topIsBlack = orientation === 'white';
    const topPct = topIsBlack ? blackPct : whitePct;
    const bottomPct = topIsBlack ? whitePct : blackPct;

    return (
      <div className="relative flex h-full w-6 flex-col overflow-hidden rounded-md border border-fg/10 bg-side-b">
        <motion.div
          className={topIsBlack ? 'w-full bg-side-b' : 'w-full bg-side-w'}
          initial={false}
          animate={{ height: `${topPct}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        />
        <motion.div
          className={topIsBlack ? 'w-full bg-side-w' : 'w-full bg-side-b'}
          initial={false}
          animate={{ height: `${bottomPct}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        />

        {/* Score badge anchored cleanly to top or bottom */}
        <div
          className={`pointer-events-none absolute inset-x-0 flex justify-center ${
            (whiteFavored && topIsBlack) || (!whiteFavored && !topIsBlack)
              ? 'bottom-1.5'
              : 'top-1.5'
          }`}
        >
          <span
            className={`max-w-full text-[0.5625rem] font-bold tabular-nums tracking-tighter leading-none ${
              whiteFavored ? 'text-side-b' : 'text-side-w'
            }`}
          >
            {/* The bar's colour says who is better; a sign would not fit its width. */}
            {displayText.replace(/^[+-]/, '')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-5 w-full overflow-hidden rounded-md border border-fg/10 bg-side-b">
      <motion.div
        className="h-full bg-side-w"
        initial={false}
        animate={{ width: `${whitePct}%` }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />
      <motion.div
        className="h-full bg-side-b"
        initial={false}
        animate={{ width: `${blackPct}%` }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="rounded bg-side-b/85 px-1.5 py-0.5 text-2xs font-mono font-bold text-side-w">
          {displayText}
        </span>
      </div>
    </div>
  );
}
