'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { askMove, askPlan, askThreat, bestUciOf, explainMistake, lineFrom, type Answer, type LineMove } from '@/lib/chess/coach';
import { isErrorGrade, type MoveReviewItem } from '@/lib/chess/gameReview';
import { THEMES, themeOf } from '@/lib/chess/mistakeThemes';
import type { Phase } from '@/lib/chess/dossier/facts';
import { evaluateFenWithStockfish } from '@/lib/chess/stockfish';

const evaluate = (fen: string) => evaluateFenWithStockfish(fen);

export interface Explored {
  fen: string;
  lastMove: { from: string; to: string };
  /** The move tried on the board; absent for a position opened from a line. */
  tried?: { fenBefore: string; uci: string };
}

type Question = 'threat' | 'plan';
type State = { status: 'loading' } | { status: 'error' } | { status: 'done'; answer: Answer };

/**
 * The coach under the move: what went wrong and what to remember, then questions about the position on the board.
 * A move played on the board is compared with the best one at once.
 */
export default function CoachPanel({
  move,
  phase,
  isTurningPoint,
  fen,
  explore,
  userColor,
  onShow,
  onReset,
}: {
  move: MoveReviewItem | undefined;
  phase: Phase;
  isTurningPoint: boolean;
  fen: string;
  explore: Explored | null;
  userColor: 'white' | 'black';
  onShow: (next: Explored) => void;
  onReset: () => void;
}) {
  const { t } = useI18n();
  const [asked, setAsked] = useState<{ q: Question; fen: string } | null>(null);
  const [state, setState] = useState<State | null>(null);
  const [betterLine, setBetterLine] = useState<LineMove[]>([]);

  const error = move && isErrorGrade(move.classification) && move.bestMove && move.bestMove.san !== move.san ? move : null;
  const playedUci = error ? `${error.from}${error.to}${error.san.match(/=([QRBN])/)?.[1].toLowerCase() ?? ''}` : '';
  const lesson = useMemo(() => {
    if (!error) return null;
    const theme = THEMES[themeOf({ fenBefore: error.fenBefore, playedUci, bestUci: bestUciOf(error), phase })];
    return { ...explainMistake(error, playedUci, t), theme };
  }, [error, playedUci, phase, t]);

  // The better line: the stored best move at once, the rest when the engine answers.
  useEffect(() => {
    if (!error) return setBetterLine([]);
    setBetterLine(lineFrom(error.fenBefore, [bestUciOf(error)]));
    let stale = false;
    evaluate(error.fenBefore)
      .then((e) => {
        const line = lineFrom(error.fenBefore, e.topLines?.[0]?.pvUci ?? []);
        if (!stale && line[0]?.san === error.bestMove?.san) setBetterLine(line);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [error]);

  const tried = explore?.tried;
  const question = asked && asked.fen === fen ? asked.q : null;
  const triedBefore = tried?.fenBefore;
  const triedUci = tried?.uci;
  useEffect(() => {
    const ask = question === 'threat' ? () => askThreat(fen, evaluate, t) : question === 'plan' ? () => askPlan(fen, userColor, evaluate, t) : triedBefore && triedUci ? () => askMove(triedBefore, triedUci, evaluate, t) : null;
    if (!ask) return setState(null);
    let stale = false;
    setState({ status: 'loading' });
    ask()
      .then((answer) => !stale && setState({ status: 'done', answer }))
      .catch(() => !stale && setState({ status: 'error' }));
    return () => {
      stale = true;
    };
  }, [question, fen, triedBefore, triedUci, userColor, t]);

  const showLine = (m: LineMove) => onShow({ fen: m.fenAfter, lastMove: { from: m.uci.slice(0, 2), to: m.uci.slice(2, 4) } });
  const pct = (n: number | undefined) => Math.round(n ?? 50);

  return (
    <section aria-label={t('Coach')} className="shrink-0 space-y-3 border-b border-line bg-surface px-3.5 py-3 text-sm lg:max-h-[46%] lg:overflow-y-auto">
      {explore && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-fg-2">{t('Exploring variation on board')}</span>
          <button type="button" onClick={onReset} className="btn-tactile inline-flex items-center gap-1.5 px-2.5 text-xs">
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            {t('Back to the game')}
          </button>
        </div>
      )}

      {lesson && error && !tried && (
        <div className="space-y-2">
          {isTurningPoint && (
            <p className="font-semibold text-fg">
              {t('This was the turning point: winning chances fell from {from}% to {to}%.', { from: pct(error.winProbBefore), to: pct(error.winProbAfter) })}
            </p>
          )}
          {lesson.wrong && <p className="text-fg">{lesson.wrong}</p>}
          {lesson.better.length > 0 && (
            <p className="text-fg-2">
              <strong className="font-semibold text-win">{error.bestMove!.san}</strong> {t('was better.')} {lesson.better.join(' ')}
            </p>
          )}
          <Line moves={betterLine} current={fen} onPick={showLine} />
          <p className="border-t border-line pt-2 text-fg-2">
            <span className="font-semibold text-fg">{t(lesson.theme.label)}.</span> {t(lesson.theme.principle)}
          </p>
        </div>
      )}

      <div>
        <div role="group" aria-label={t('Ask about this position')} className="flex flex-wrap gap-1.5">
          {(
            [
              ['threat', t('What does it threaten?')],
              ['plan', t('What is the plan?')],
            ] as const
          ).map(([q, label]) => (
            <button
              key={q}
              type="button"
              disabled={q === 'threat' && !move && !explore}
              aria-pressed={question === q}
              onClick={() => setAsked(question === q ? null : { q, fen })}
              className={`btn-tactile px-3 text-xs disabled:opacity-50 ${question === q ? 'text-win' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
        {!state && <p className="mt-2 text-xs text-fg-2">{t('What if you play something else? Move a piece on the board and the coach compares it with the best move.')}</p>}
        {state && (
          <div className="mt-2 space-y-2" aria-live="polite">
            {state.status === 'loading' ? (
              <p className="inline-flex items-center gap-2 text-xs text-fg-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                {t('Stockfish is checking…')}
              </p>
            ) : state.status === 'error' ? (
              <p className="text-xs text-loss">{t('The engine is not available here, so the coach cannot answer this.')}</p>
            ) : (
              <>
                {state.answer.text.map((s, i) => (
                  <p key={i} className={i === 0 ? 'text-fg' : 'text-fg-2'}>{s}</p>
                ))}
                <Line moves={state.answer.line} current={fen} onPick={showLine} />
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** Moves of a line as buttons; each puts its position on the board. */
function Line({ moves, current, onPick }: { moves: LineMove[]; current: string; onPick: (m: LineMove) => void }) {
  if (!moves.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {moves.map((m, i) => {
        const [, turn, , , , n] = m.fenBefore.split(' ');
        return (
          <button
            key={i}
            type="button"
            onClick={() => onPick(m)}
            className={`rounded-md border px-1.5 py-1 text-xs font-semibold tabular-nums transition-colors hover:border-line-strong ${m.fenAfter === current ? 'border-ink bg-ink/10 text-fg' : 'border-line bg-sunken text-fg'}`}
          >
            {(turn === 'w' || i === 0) && <span className="font-normal text-fg-3">{n}{turn === 'w' ? '. ' : '… '}</span>}
            {m.san}
          </button>
        );
      })}
    </div>
  );
}
