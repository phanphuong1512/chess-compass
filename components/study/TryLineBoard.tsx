'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { Chess } from 'chess.js';
import { useI18n } from '@/components/i18n/I18nProvider';
import { CoachDarkIcon } from '@/components/icons/Tactile3DIcons';
import { STARTING_FEN } from '@/lib/chess/dag';
import { TRY_LINE, TRY_PLAN } from '@/lib/chess/tryLine';
import ChessBoard from './ChessBoard';
import { PLAN_ARROW } from './LinePlanCard';

const PLAN_ARROWS = TRY_PLAN.arrows.map((a) => ({ from: a.from, to: a.to, color: PLAN_ARROW[a.kind] }));

/** A real five-move lesson on the welcome screen: the visitor plays, Black answers, the plan appears. */
export default function TryLineBoard({ onContinue }: { onContinue: () => void }) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [fen, setFen] = useState(STARTING_FEN);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [replying, setReplying] = useState(false);
  const [offLine, setOffLine] = useState<string | null>(null);

  const current = TRY_LINE[step];
  const done = !current;
  const hint = useMemo(() => {
    if (!current || replying) return null;
    const m = new Chess(fen).move(current.san);
    return { from: m.from, to: m.to, color: 'green' };
  }, [current, replying, fen]);

  useEffect(() => {
    if (!replying) return;
    const timer = setTimeout(() => {
      const chess = new Chess(fen);
      const m = chess.move(TRY_LINE[step].reply!);
      setFen(chess.fen());
      setLastMove({ from: m.from, to: m.to });
      setStep(step + 1);
      setReplying(false);
    }, 550);
    return () => clearTimeout(timer);
  }, [replying, fen, step]);

  const play = (move: { from: string; to: string; san: string }) => {
    if (!current || replying) return;
    if (move.san !== current.san) {
      setOffLine(move.san);
      return;
    }
    const chess = new Chess(fen);
    chess.move(move.san);
    setOffLine(null);
    setFen(chess.fen());
    setLastMove({ from: move.from, to: move.to });
    if (current.reply) setReplying(true);
    else setStep(step + 1);
  };

  const restart = () => {
    setStep(0);
    setFen(STARTING_FEN);
    setLastMove(null);
    setReplying(false);
    setOffLine(null);
  };

  const says = done
    ? t('That is your first Italian Game line. The arrows are your plan: castle, bring the knight to d2, then push d4.')
    : offLine
      ? t('{played} is possible, but this line plays {expected}. Follow the green arrow.', { played: offLine, expected: current.san })
      : t(current.say);

  return (
    <section aria-label={t('Try a line')} className="mx-auto w-full max-w-[500px] lg:max-w-[min(500px,max(320px,calc(100dvh-252px)))]">
      <div className="mb-3 flex items-end gap-2.5">
        <CoachDarkIcon className="h-10 w-10 shrink-0" />
        {/* Room for the longest sentence, so the board never moves. */}
        <div className="flex min-h-[4.25rem] flex-1 items-center rounded-2xl rounded-bl-md border border-line bg-raised px-3.5 py-2.5">
          <p aria-live="polite" className="text-sm font-medium leading-snug text-fg">{says}</p>
        </div>
      </div>

      <ChessBoard
        fen={fen}
        onMove={play}
        interactive={!done && !replying}
        lastMove={lastMove}
        arrows={done ? PLAN_ARROWS : hint ? [hint] : undefined}
        circles={done ? TRY_PLAN.keySquares : undefined}
        resizable={false}
        maxSize={500}
        fitViewport={92}
      />

      <div className="mt-3 flex h-10 items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1" aria-hidden="true">
            {TRY_LINE.map((s, i) => (
              <span key={s.san} className={`h-1.5 w-4 rounded-full sm:w-6 transition-colors ${i < step || replying && i === step ? 'bg-ink' : 'bg-line-strong'}`} />
            ))}
          </div>
          <span className={`whitespace-nowrap text-xs font-medium tabular-nums text-fg-2 ${done ? 'max-sm:sr-only' : ''}`}>
            {done ? t('Line learned') : t('Move {n} of {total}', { n: step + 1, total: TRY_LINE.length })}
          </span>
        </div>
        {step > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={restart}
              aria-label={t('Start the line again')}
              title={t('Start the line again')}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-fg-2 transition-colors hover:bg-fg/[0.06] hover:text-fg"
            >
              <RotateCcw size={16} aria-hidden="true" />
            </button>
            {done && (
              <button type="button" onClick={onContinue} className="btn-primary inline-flex items-center whitespace-nowrap gap-1.5 px-3 text-sm sm:px-4">
                {t('Learn this opening')}
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
