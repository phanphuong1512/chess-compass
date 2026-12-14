'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronLeft, Eye, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import type { RetryItem } from '@/lib/chess/gameInsights';
import { acceptedMistakeMovesFromLines } from '@/lib/chess/mistakes';
import type { EngineTopLine } from '@/lib/chess/stockfish';
import ChessBoard from '../ChessBoard';

type Status = 'asking' | 'played' | 'wrong' | 'solved' | 'revealed';

const RED = '#EF4444';
const GREEN = '#10B981';
const arrow = (uci: string, color: string) => [{ from: uci.slice(0, 2), to: uci.slice(2, 4), color }];

/** Replays the user's errors one by one: find the better move, or ask for it. */
export default function RetryMistakes({
  mistakes,
  userColor,
  sound,
  onExit,
}: {
  mistakes: RetryItem[];
  userColor: 'white' | 'black';
  sound: boolean;
  onExit: () => void;
}) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<Status>('asking');
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [linesByFen, setLinesByFen] = useState<Map<string, EngineTopLine[]>>(new Map());
  const item = mistakes[index];

  useEffect(() => {
    if (!item || linesByFen.has(item.fenBefore)) return;
    let cancelled = false;
    const fen = item.fenBefore;
    import('@/lib/chess/stockfish')
      .then(({ evaluateFenWithStockfish }) => evaluateFenWithStockfish(fen))
      .then((res) => {
        if (!cancelled) {
          setLinesByFen((prev) => new Map(prev).set(fen, res.topLines ?? []));
        }
      })
      .catch(() => {
        if (!cancelled) setLinesByFen((prev) => new Map(prev).set(fen, []));
      });
    return () => {
      cancelled = true;
    };
  }, [item, linesByFen]);

  const acceptedUcis = useMemo(() => {
    if (!item) return [];
    const lines = linesByFen.get(item.fenBefore) ?? [];
    return acceptedMistakeMovesFromLines(lines, userColor, item.bestUci).acceptedUcis;
  }, [item, linesByFen, userColor]);

  if (!item) return null;

  const open = status === 'asking' || status === 'wrong' || status === 'played';
  const done = !open;

  const tryMove = (move: { from: string; to: string; san: string; promotion?: string }) => {
    const uci = `${move.from}${move.to}${move.promotion || ''}`;
    const isAccepted =
      move.san === item.bestSan ||
      acceptedUcis.some((a) => a === uci || a.slice(0, 4) === uci.slice(0, 4));
    if (isAccepted) {
      setStatus('solved');
      setResults((r) => ({ ...r, [index]: true }));
    } else if (move.san === item.playedSan || uci.slice(0, 4) === item.playedUci.slice(0, 4)) {
      setStatus('played');
    } else {
      setStatus('wrong');
      setResults((r) => ({ ...r, [index]: false }));
    }
  };

  const next = () => {
    if (index + 1 >= mistakes.length) return onExit();
    setIndex(index + 1);
    setStatus('asking');
  };

  const feedback: Record<Status, { box: string; body: ReactNode }> = {
    asking: { box: 'bg-ink/10 border-ink/20 text-ink', body: t('Play the move you think is best on the board.') },
    played: {
      box: 'bg-ink/15 border-ink/30 text-ink',
      body: (
        <>
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{t('That is the move you played in the game. Look for a better one.')}</span>
        </>
      ),
    },
    wrong: {
      box: 'bg-loss/15 border-loss/30 text-loss',
      body: (
        <>
          <X className="h-4 w-4 shrink-0" />
          <span>{t('Not the best move. Try again, or show the solution.')}</span>
        </>
      ),
    },
    solved: {
      box: 'bg-win/20 border-win/40 text-win',
      body: (
        <>
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <div>
            <span className="block text-sm font-extrabold">{t('Solved!')}</span>
            <span>
              <strong className="font-mono text-fg">{item.bestSan}</strong> {t('is the best move in this position.')}
            </span>
          </div>
        </>
      ),
    },
    revealed: {
      box: 'bg-win/15 border-win/30 text-win',
      body: (
        <span>
          {t('The best move was')} <strong className="font-mono text-fg">{item.bestSan}</strong> {t('(shown by the green arrow).')}
        </span>
      ),
    },
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-4 sm:p-6">
        <div className="flex w-full max-w-[540px] flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-ink">{t('Mistake {n} of {total}', { n: index + 1, total: mistakes.length })}</span>
              <span className="font-mono text-2xs text-fg-2">
                ({userColor === 'white' ? t('Move {n} for White', { n: item.moveNumber }) : t('Move {n} for Black', { n: item.moveNumber })})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {mistakes.map((_, i) => (
                <span
                  key={i}
                  className={`size-2 rounded-full transition ${
                    results[i] === true ? 'bg-win' : results[i] === false ? 'bg-loss' : i === index ? 'scale-125 bg-ink' : 'bg-fg/20'
                  }`}
                />
              ))}
            </div>
          </div>
          <ChessBoard
            fen={item.fenBefore}
            orientation={userColor}
            sound={sound}
            interactive={open}
            onMove={open ? tryMove : undefined}
            arrows={done ? arrow(item.bestUci, GREEN) : arrow(item.playedUci, RED)}
          />
        </div>
      </div>

      <div className="flex w-full flex-col justify-between border-t border-fg/10 bg-canvas p-5 lg:w-[400px] lg:border-t-0 lg:border-l">
        <div className="flex flex-col gap-4">
          <button
            type="button"
            onClick={onExit}
            className="flex cursor-pointer items-center gap-1.5 self-start text-xs font-bold text-fg-2 transition-colors hover:text-fg"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{t('Back to Report')}</span>
          </button>
          <div className="flex items-center gap-3 rounded-xl border border-fg/10 bg-fg/[0.03] p-4">
            <ClassificationIcon classification={item.classification} size={32} />
            <div>
              <h3 className="text-sm font-bold text-fg">{t('Find the Best Move')}</h3>
              <p className="mt-0.5 text-xs text-fg-2">
                {t('In the game you played')} <span className="font-mono font-bold text-loss">{item.playedSan}</span>.
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-2 rounded-xl border p-4 text-xs ${feedback[status].box}`}>{feedback[status].body}</div>
        </div>

        <div className="flex flex-col gap-2 pt-4">
          {done ? (
            <button
              type="button"
              onClick={next}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-win py-3.5 text-sm font-extrabold text-on-ink transition-transform active:scale-[0.98]"
            >
              <span>{index + 1 < mistakes.length ? t('Next mistake') : t('Finish')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStatus('revealed')}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-fg/15 bg-fg/5 py-3 text-xs font-bold text-fg transition-colors hover:bg-fg/10"
              >
                <Eye className="h-4 w-4" />
                <span>{t('Show Solution')}</span>
              </button>
              <button
                type="button"
                onClick={next}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-fg-2 transition-colors hover:bg-fg/5 hover:text-fg"
              >
                <span>{t('Skip this mistake')}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
