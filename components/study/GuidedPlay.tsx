'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronLeft, Lightbulb, Play, RotateCcw } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { replyDelay } from '@/lib/board/prefs';
import { lessonDrawing } from '@/lib/lessons/drawings';
import BoardLegend from './BoardLegend';
import { moveNumber, type GuidedLesson, type Text } from '@/lib/lessons/guided';
import ChessBoard from './ChessBoard';

/**
 * A lesson the user plays through: each step says what the move is for, the user plays it on the
 * board, reads what it did, sees the reply, and the next step opens by itself. Ends with the one
 * thing to remember and the button to the exercises. With `quiz` the move itself stays hidden: only its
 * goal is shown, and a hint reveals it.
 */
export default function GuidedPlay({
  lesson,
  intro,
  orientation,
  finishLabel,
  skipLabel,
  onFinish,
  onDone,
  quiz = false,
  children,
}: {
  lesson: GuidedLesson;
  intro: React.ReactNode;
  /** Defaults to the side that moves in the step, for lessons that change sides. */
  orientation?: 'white' | 'black';
  finishLabel: string;
  skipLabel: string;
  onFinish: () => void;
  /** The last move has been played (not called when the user skips). */
  onDone?: () => void;
  quiz?: boolean;
  /** More actions under the main button. */
  children?: React.ReactNode;
}) {
  const { t, locale } = useI18n();
  const tx = (text: Text) => text[locale];
  const { steps } = lesson;
  const [index, setIndex] = useState(0);
  /** 'play': the user's move; 'reply': the answer is coming; 'pause': the next step is another position. */
  const [phase, setPhase] = useState<'play' | 'reply' | 'pause'>('play');
  const [wrong, setWrong] = useState(false);
  const [hinted, setHinted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const done = index >= steps.length;
  const step = steps[index];
  const previous = phase === 'play' ? steps[index - 1] : step;

  const goTo = (i: number) => {
    if (timer.current) clearTimeout(timer.current);
    setIndex(i);
    setPhase('play');
    setWrong(false);
    setHinted(false);
  };

  const onMove = (m: { from: string; to: string; promotion?: string }) => {
    if (phase !== 'play' || !step) return;
    if (m.from !== step.from || m.to !== step.to || (step.promotion ?? 'q') !== (m.promotion ?? 'q')) {
      setWrong(true);
      return;
    }
    setWrong(false);
    setPhase('reply');
    timer.current = setTimeout(
      () => {
        if (steps[index + 1]?.scene) setPhase('pause');
        else goTo(index + 1);
        if (index + 1 === steps.length) onDone?.();
      },
      step.reply ? replyDelay(700) : 0
    );
  };

  // What the board shows: the step's position, the position after the user's move, or after the reply.
  const shown =
    phase === 'play'
      ? step
        ? { fen: step.fen, last: step.scene ? null : previous?.reply ?? null }
        : { fen: previous?.reply?.fen ?? previous.after, last: previous?.reply ?? previous }
      : phase === 'reply'
        ? { fen: step.after, last: step }
        : { fen: step.reply?.fen ?? step.after, last: step.reply ?? step };

  // Drawn on the board: the road ahead, and what the move just played now controls and threatens.
  const moved = phase === 'play' && step?.scene ? undefined : previous;
  const drawing = useMemo(() => {
    const next = phase === 'play' ? index : index + 1;
    const ahead = quiz
      ? steps.slice(next, hinted && phase === 'play' ? next + 1 : next)
      : phase !== 'play' && steps[next]?.scene
        ? []
        : steps.slice(next);
    return lessonDrawing(shown.fen, moved?.to ?? null, ahead);
  }, [steps, index, phase, moved, shown.fen, quiz, hinted]);

  // Above the board on phones, where the panel under it is off screen; in the panel from lg up.
  const goalCard = step && (
    <div className="rounded-lg bg-sunken p-3">
      <p className="text-sm font-semibold text-fg">{tx(step.goal)}</p>
      <p className="mt-1.5 text-sm text-fg-2">
        {quiz && !hinted ? t('Find the move on the board.') : t('Play {move} on the board.', { move: step.san })}
      </p>
      {wrong && (
        <p className="mt-1.5 text-xs font-semibold text-loss" role="alert">
          {quiz && !hinted
            ? t('The game went another way. Look for the move that does what is written above.')
            : t('The lesson plays {move} here. Follow the green arrow.', { move: step.san })}
        </p>
      )}
      {quiz && !hinted && (
        <button
          type="button"
          onClick={() => setHinted(true)}
          className="btn-tactile mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
        >
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          {t('Show the move')}
        </button>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <div className="lg:col-span-7">
        {goalCard && <div className={`mb-3 lg:hidden ${quiz ? 'min-h-34' : 'min-h-24'}`}>{goalCard}</div>}
        <div className="mx-auto max-w-[520px]">
          <ChessBoard
            fitViewport={44}
            fen={shown.fen}
            orientation={orientation ?? ((step ?? steps[steps.length - 1]).fen.split(' ')[1] === 'b' ? 'black' : 'white')}
            lastMove={shown.last ? { from: shown.last.from, to: shown.last.to } : null}
            onMove={onMove}
            interactive={phase === 'play' && !done}
            {...drawing}
          />
          <BoardLegend drawing={drawing} />
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-line bg-surface p-4 lg:col-span-5">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-fg-2">
          <span className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            {quiz ? t('Practice') : t('Lesson')}
          </span>
          <span className="tabular-nums">{t('Step {n} of {total}', { n: Math.min(index + 1, steps.length), total: steps.length })}</span>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {steps.map((_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full ${i < index || phase !== 'play' && i === index ? 'bg-ink' : 'bg-line'}`} />
          ))}
        </div>

        {index === 0 && phase === 'play' && <div className="text-sm text-fg">{intro}</div>}

        {previous && !(phase === 'play' && step?.scene) && (
          <div className="flex gap-2.5 text-sm" aria-live="polite">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-win" aria-hidden="true" />
            <p className="min-w-0 text-fg-2">
              <strong className="font-semibold text-fg">
                {moveNumber(previous.fen)} {previous.san}
              </strong>{' '}
              {tx(previous.why)}
              {previous.reply && phase !== 'reply' && (
                <span className="mt-0.5 block text-xs">{t('The reply: {move}', { move: previous.reply.san })}</span>
              )}
            </p>
          </div>
        )}

        {phase === 'play' && step && (
          <>
            {step.scene && <p className="text-sm text-fg">{tx(step.scene)}</p>}
            <div className="max-lg:hidden">{goalCard}</div>
          </>
        )}

        {done && (
          <div className="rounded-lg bg-win/12 p-3" role="status">
            <p className="text-sm font-semibold text-win">{t('Remember')}</p>
            <p className="mt-1 text-sm text-fg">{tx(lesson.takeaway)}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          {index > 0 && !done && (
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label={t('Previous step')}
              className="btn-tactile inline-flex items-center justify-center px-2.5 py-2"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {done && (
            <button
              type="button"
              onClick={() => goTo(0)}
              className="btn-tactile inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {quiz ? t('Play again') : t('Play the lesson again')}
            </button>
          )}
          {phase === 'pause' ? (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              className="btn-primary inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs"
            >
              {t('Continue')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className={`${done ? 'btn-primary' : 'btn-tactile'} inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs`}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {done ? finishLabel : skipLabel}
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
