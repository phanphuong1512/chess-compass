'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { EngineScore } from '@/types/chess';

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

    // ChessAtlas / Chess.com logistic expected-points mapping (k = -0.00368208)
    const cp = score.value;
    const sigmoid = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
    const clamped = Math.max(3, Math.min(97, sigmoid));
    const formatted = (Math.abs(cp) / 100).toFixed(1);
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
      <div className="relative flex h-full w-6 flex-col overflow-hidden rounded-md border border-white/10 bg-[#262B36]">
        <motion.div
          className={topIsBlack ? 'w-full bg-[#262B36]' : 'w-full bg-[#F1F5F9]'}
          initial={false}
          animate={{ height: `${topPct}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        />
        <motion.div
          className={topIsBlack ? 'w-full bg-[#F1F5F9]' : 'w-full bg-[#262B36]'}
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
            className={`text-[0.55rem] font-mono font-extrabold tracking-tight leading-none ${
              whiteFavored ? 'text-stone-900' : 'text-gray-100'
            }`}
          >
            {displayText}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-5 w-full overflow-hidden rounded-md border border-white/10 bg-[#262B36]">
      <motion.div
        className="h-full bg-[#F1F5F9]"
        initial={false}
        animate={{ width: `${whitePct}%` }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />
      <motion.div
        className="h-full bg-[#262B36]"
        initial={false}
        animate={{ width: `${blackPct}%` }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="rounded bg-black/55 px-1.5 py-0.5 text-[0.6rem] font-mono font-bold text-white">
          {displayText}
        </span>
      </div>
    </div>
  );
}
