'use client';

import { CoachDarkIcon } from '@/components/icons/Tactile3DIcons';

import { replyDelay } from '@/lib/board/prefs';
import { FlipBoardIcon } from '@/components/icons/FlipBoardIcon';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Compass, Flame, Lightbulb, SkipForward, X, Check, RotateCcw, GraduationCap, Brain } from 'lucide-react';
import ChessBoard from './ChessBoard';
import LinePlanCard, { PLAN_ARROW } from './LinePlanCard';
import { tk, type Locale, type Translator } from '@/lib/i18n';
import { moveIdeas, whyMoveFails } from '@/lib/chess/moveIdeas';
import { notifySessionComplete } from '@/lib/feedback/prompt';
import type { FSRSCard, ReviewLog, RepertoireEdge, RepertoireNode } from '@/types/chess';
import { createCard, formatInterval, loadSrsSettings, scheduleReview } from '@/lib/fsrs/scheduler';
import { fenToNodeId } from '@/lib/chess/dag';
import { extractRepertoireLines, type LineMove, type RepertoireLine } from '@/lib/chess/repertoireTree';
import { capLearnLines } from '@/lib/billing/learnCap';
import { lookupOpeningByMoveHistory } from '@/lib/chess/openings';
import { localizeComment } from '@/lib/chess/library/localize';
import { RepertoireDAG } from '@/lib/chess/dag';
import { analyzeLineConcepts } from '@/lib/chess/lineConcepts';
import { buildLinePlan, needsOwnPlan, ownTurnFen } from '@/lib/chess/linePlan';
import { evaluateFenWithStockfish } from '@/lib/chess/stockfish';
import { classifyLineMove, type LineMoveResult } from '@/lib/chess/lineMoveFeedback';
import {
  buildLessonSteps,
  cardNeeds,
  filterLessonLines,
  graduateAfterRetry,
  introMessage,
  moveLabel,
  nagNote,
  gradingMode,
  pickLessonLines,
  ratingFor,
  type LessonMode,
  type LessonStep,
} from '@/lib/chess/lesson';

interface Props {
  cards: FSRSCard[];
  nodes: Map<string, RepertoireNode>;
  edges: Map<string, RepertoireEdge[]>;
  onUpdateCard: (card: FSRSCard, log?: ReviewLog) => void;
  onComplete: () => void;
  orientation?: 'white' | 'black';
  repertoireId?: string;
  repertoireName?: string;
  /** Chapter or variation being trained, for the header and the intro. */
  chapterTitle?: string;
  lines?: RepertoireLine[];
  /** Exact move-sequence keys (`lineKey(line)`): train only these lines. */
  filterLineKeys?: string[] | null;
  /** Leaf node ids: fallback filter when `filterLineKeys` is not provided. */
  filterNodeIds?: string[] | null;
  mode?: LessonMode;
  /** Learn only: how many new lines the plan still allows (free-plan learning cap). */
  newLineAllowance?: number | null;
  onOpenSrsSettings?: () => void;
}

type FeedKind = 'coach' | 'opponent' | 'you' | 'wrong' | 'done';
interface FeedItem {
  id: number;
  kind: FeedKind;
  label?: string;
  text?: string;
  /** The prompt for your move, turned into a record of it once played. */
  prompt?: boolean;
}

/** guidedDone: the guided pass of a line is over, its plan shows until the recall pass starts. */
type Phase = 'play' | 'opponent' | 'retry' | 'guidedDone' | 'lineDone' | 'sessionDone' | 'empty';

const OPP_DELAY = 550;
/** How long a taken-back move stays on the board with its badge. */
const TAKE_BACK_MS = 900;
/** Auto-next leaves this long to look at the plan of a finished line. */
const PLAN_MS = 6000;
const MARK_COLOR: Record<LineMoveResult, string> = { correct: '#81B64C', alternative: '#5B8BB0', wrong: '#CA3431' };
const AUTO_NEXT_KEY = 'cc:lesson:autoNext';

const MODE_META: Record<LessonMode, { title: string; Icon: typeof GraduationCap }> = {
  learn: { title: tk('Learn'), Icon: GraduationCap },
  review: { title: tk('Review'), Icon: RotateCcw },
  overstudy: { title: tk('Practice'), Icon: Brain },
};

function stepText(step: LessonStep, t: Translator, locale: Locale, prev?: LineMove): string | undefined {
  const note = localizeComment(step.note, locale);
  const parts = [
    note,
    nagNote(step.nag, t),
    // No author's note: say what the move does on the board.
    ...(note ? [] : moveIdeas(step.move.fromFen, step.move.uci, t, prev)),
    step.opening && !note ? t('This is the {opening}.', { opening: step.opening }) : null,
    step.transposition ? t('The position now matches the {opening}.', { opening: step.transposition }) : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' ') : undefined;
}

export default function LessonSession({
  cards,
  nodes,
  edges,
  onUpdateCard,
  onComplete,
  orientation: color = 'white',
  repertoireId,
  repertoireName,
  chapterTitle,
  lines: providedLines,
  filterLineKeys,
  filterNodeIds,
  mode = 'learn',
  newLineAllowance,
  onOpenSrsSettings,
}: Props) {
  const { t, tp, locale } = useI18n();
  const srs = useMemo(() => loadSrsSettings(repertoireId), [repertoireId]);

  // Freeze the card snapshot and line list when the session starts, so grading mid-session
  // does not reshuffle the lines under the learner.
  const startCards = useRef(cards);
  const cardMap = useRef(new Map<string, FSRSCard>());
  if (cardMap.current.size === 0) {
    for (const c of startCards.current) {
      if (!repertoireId || !c.repertoireId || c.repertoireId === repertoireId) cardMap.current.set(c.nodeId, c);
    }
  }
  const [lines] = useState<RepertoireLine[]>(() => {
    let base = providedLines?.length
      ? providedLines
      : extractRepertoireLines(new RepertoireDAG([...nodes.values()], [...edges.values()].flat()), repertoireId ?? '');
    base = filterLessonLines(base, { lineKeys: filterLineKeys, nodeIds: filterNodeIds });
    const picked = pickLessonLines(base, mode, color, cardMap.current);
    return mode === 'learn' ? capLearnLines(picked, newLineAllowance) : picked;
  });

  const annotationFor = useCallback(
    (fromFen: string, san: string) => edges.get(fenToNodeId(fromFen))?.find((e) => e.san === san)?.annotation,
    [edges]
  );

  const [lineIdx, setLineIdx] = useState(0);
  const line = lines[lineIdx];
  const steps = useMemo(() => (line ? buildLessonSteps(line, color, annotationFor) : []), [line, color, annotationFor]);
  const ourSteps = useMemo(() => steps.map((s, i) => (s.ours ? i : -1)).filter((i) => i >= 0), [steps]);

  const [ply, setPly] = useState(0);
  const [phase, setPhase] = useState<Phase>(lines.length ? 'opponent' : 'empty');
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [missed, setMissed] = useState<number[]>([]);
  const [retryIdx, setRetryIdx] = useState(0);
  const [wrongOnStep, setWrongOnStep] = useState(0);
  const [hinted, setHinted] = useState(false);
  const [flash, setFlash] = useState<{ fen: string; squares: [string, string] } | null>(null);
  /** Badge of the last move played, shown only while `fen` (the position after it) is on the board. */
  const [mark, setMark] = useState<{ fen: string; square: string; kind: LineMoveResult } | null>(null);
  const [streak, setStreak] = useState(0);
  const [stats, setStats] = useState({ correct: 0, total: 0, linesDone: 0 });
  const [srsNote, setSrsNote] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [autoNext, setAutoNext] = useState(false);
  // Learn mode plays each line twice: guided by arrows, then at once from memory ("recall").
  const [pass, setPass] = useState<'guided' | 'recall'>('guided');
  /** True when moves are asked without an arrow and graded (review, practice, learn recall). */
  const drill = mode !== 'learn' || pass === 'recall';
  const graded = useRef(new Set<string>());
  const feedId = useRef(0);
  const feedBox = useRef<HTMLDivElement>(null);
  const planCard = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    setAutoNext(localStorage.getItem(AUTO_NEXT_KEY) === '1');
  }, []);
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const push = useCallback((item: Omit<FeedItem, 'id'>) => {
    setFeed((f) => [...f, { ...item, id: ++feedId.current }]);
  }, []);

  useEffect(() => {
    const box = feedBox.current;
    if (!box) return;
    // The plan is taller than the feed: show its start, not its end. Only the feed scrolls, never the page.
    const card = phase === 'lineDone' || phase === 'guidedDone' ? planCard.current : null;
    box.scrollTo({ top: card ? card.offsetTop : box.scrollHeight, behavior: 'smooth' });
  }, [feed.length, phase]);

  const side = (white: boolean) => (white ? t('White') : t('Black'));
  const title = chapterTitle || repertoireName || 'this repertoire';
  const variationTitle = useMemo(() => {
    if (!line) return null;
    const sans = line.moves.map((m) => m.san);
    const name = line.openingName || lookupOpeningByMoveHistory(sans)?.name || line.title;
    const moves = line.formattedMoves;
    if (name && moves) return `${name} : ${moves}`;
    return name || moves || null;
  }, [line]);

  // The plan shown once the line is finished. The engine looks at the last position while the line is
  // played; until it answers (or without it) the structural ideas show.
  const endFen = steps[steps.length - 1]?.move.toFen;
  const [engineLine, setEngineLine] = useState<{ fen: string; pvs: string[][]; ownPv?: string[] } | null>(null);
  useEffect(() => {
    if (!endFen) return;
    let live = true;
    // Phones search less deep: this is the one position they may analyse by themselves (spec mobile-lite).
    const depth = window.matchMedia('(min-width: 768px)').matches ? 16 : 12;
    (async () => {
      const pvs = (await evaluateFenWithStockfish(endFen, depth)).topLines?.map((l) => l.pvUci ?? []) ?? [];
      if (!live) return;
      setEngineLine({ fen: endFen, pvs });
      const own = needsOwnPlan(buildLinePlan(endFen, color, pvs)) ? ownTurnFen(endFen, color) : null;
      if (!own) return;
      const ownPv = (await evaluateFenWithStockfish(own, depth)).topLines?.[0]?.pvUci;
      if (live && ownPv) setEngineLine({ fen: endFen, pvs, ownPv });
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [endFen, color]);
  const plan = useMemo(
    () => (endFen ? (engineLine?.fen === endFen ? buildLinePlan(endFen, color, engineLine.pvs, engineLine.ownPv) : buildLinePlan(endFen, color)) : null),
    [endFen, color, engineLine]
  );
  const concepts = useMemo(
    () => (endFen && line ? analyzeLineConcepts(endFen, lookupOpeningByMoveHistory(line.moves.map((m) => m.san))) : null),
    [endFen, line]
  );

  // Start each line: intro, then let the opponent move or prompt the learner.
  useEffect(() => {
    if (!line) return;
    setPly(0);
    setMissed([]);
    setRetryIdx(0);
    setWrongOnStep(0);
    setHinted(false);
    setFlash(null);
    setMark(null);
    setFeed([]);
    setPass('guided');
    feedId.current = 0;
    if (lineIdx === 0) push({ kind: 'coach', text: introMessage(mode, title, color, lines.length, t) });
    else push({ kind: 'coach', label: t('Line {n} of {total}', { n: lineIdx + 1, total: lines.length }), text: line.formattedMoves.length > 90 ? undefined : line.formattedMoves });
    setPhase('opponent');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineIdx, line]);

  const current = steps[ply];

  // Opponent moves are played automatically; your moves get a prompt.
  useEffect(() => {
    if (phase !== 'opponent' || !line) return;
    if (ply >= steps.length) {
      finishMainPass();
      return;
    }
    const step = steps[ply];
    if (step.ours) {
      setPhase('play');
      if (!drill) {
        push({ kind: 'coach', prompt: true, label: t('Your move · {move}', { move: moveLabel(step.move.san, ply) }), text: stepText(step, t, locale, steps[ply - 1]?.move) ?? t('Play the move shown by the arrow.') });
      } else {
        push({ kind: 'coach', prompt: true, text: t('Your turn: find the right move.') });
      }
      return;
    }
    later(() => {
      setMark(null);
      push({ kind: 'opponent', label: `${side(step.move.isWhite)} · ${moveLabel(step.move.san, ply)}`, text: stepText(step, t, locale, steps[ply - 1]?.move) });
      setPly((p) => p + 1);
    }, replyDelay(ply === 0 ? 300 : OPP_DELAY));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, ply, steps]);

  function finishMainPass() {
    if (!drill) {
      push({ kind: 'done', label: t('End of the line'), text: t('Look at the plans on the board, then play the line from memory.') });
      setPhase('guidedDone');
      return;
    }
    // Side effects stay out of state updaters: React may run an updater twice.
    if (missed.length > 0) {
      push({ kind: 'coach', label: t('Fix your mistakes'), text: missed.length === 1 ? t("Let's play the move you missed once more.") : t("Let's play the {n} moves you missed once more.", { n: missed.length }) });
      setRetryIdx(0);
      setWrongOnStep(0);
      setHinted(false);
      setPhase('retry');
    } else {
      completeLine();
    }
  }

  /** The same line again from its first move, without arrows. */
  const startRecall = useCallback(() => {
    push({ kind: 'coach', label: t('Now from memory'), text: t('Play the same line again, without arrows.') });
    setPass('recall');
    setPly(0);
    setMissed([]);
    setRetryIdx(0);
    setWrongOnStep(0);
    setHinted(false);
    setPhase('opponent');
  }, [push, t]);

  useEffect(() => {
    if (phase !== 'guidedDone' || !autoNext) return;
    const id = window.setTimeout(startRecall, PLAN_MS);
    return () => clearTimeout(id);
  }, [phase, autoNext, startRecall]);

  function completeLine() {
    setPhase('lineDone');
    setStats((s) => ({ ...s, linesDone: s.linesDone + 1 }));
    const last = lineIdx + 1 >= lines.length;
    push({ kind: 'done', label: t('Line complete'), text: last ? t('That was the last line of this session.') : autoNext ? t('Next line in a moment…') : undefined });
    // The last line waits for Finish, so its plan is not swept away by the summary.
    if (!last && autoNext) later(() => setLineIdx((i) => (i === lineIdx ? i + 1 : i)), PLAN_MS);
  }

  const activeStepIdx = phase === 'retry' ? missed[retryIdx] : ply;
  const activeStep = steps[activeStepIdx];
  const boardFen = flash?.fen ?? (activeStep ? activeStep.move.fromFen : steps[steps.length - 1]?.move.toFen ?? 'start');
  const prevMove = phase === 'retry' ? steps[activeStepIdx - 1]?.move : steps[ply - 1]?.move;
  const lastMove = flash
    ? { from: flash.squares[0], to: flash.squares[1] }
    : prevMove
      ? { from: prevMove.uci.slice(0, 2), to: prevMove.uci.slice(2, 4) }
      : null;

  const atLineEnd = phase === 'lineDone' || phase === 'guidedDone';
  const planCircles = useMemo(
    () =>
      atLineEnd && plan
        ? [...plan.keySquares.map((square) => ({ square, color: 'blue' as const })), ...plan.weakPawns.map((square) => ({ square, color: 'red' as const }))]
        : undefined,
    [atLineEnd, plan]
  );

  const yourTurn = (phase === 'play' || phase === 'retry') && !!activeStep?.ours && !flash;
  const showArrow = yourTurn && (!drill && phase === 'play' ? true : hinted);
  const shownPlan = atLineEnd ? plan : null;
  const arrows = shownPlan
    ? shownPlan.arrows.map((a) => ({ from: a.from, to: a.to, color: PLAN_ARROW[a.kind] }))
    : showArrow && activeStep ? [{ from: activeStep.move.uci.slice(0, 2), to: activeStep.move.uci.slice(2, 4), color: 'yellow' }] : [];

  const grade = useCallback(
    (step: LessonStep, result: { wrong: boolean; hinted: boolean }) => {
      const nodeId = fenToNodeId(step.move.toFen);
      if (graded.current.has(nodeId)) return;
      const card = cardMap.current.get(nodeId);
      // In learn mode only the recall pass grades, the same way a review does.
      const rating = ratingFor(gradingMode(mode), cardNeeds(card, Date.now()), result);
      if (rating === null) return;
      graded.current.add(nodeId);
      const base = card ?? createCard(nodeId, repertoireId);
      const strict = rating < 3 && srs.strictGrading ? { ...base, state: 'relearning' as const, scheduledDays: 0 } : base;
      const { card: next, log } = scheduleReview(strict, rating, srs);
      cardMap.current.set(nodeId, next);
      onUpdateCard(next, log);
      setSrsNote(rating === 1 ? t('Scheduled again soon') : t('Next review in {time}', { time: formatInterval(next.scheduledDays, t) }));
    },
    [mode, onUpdateCard, repertoireId, srs, t]
  );

  const handleMove = useCallback(
    (mv: { from: string; to: string; san: string; promotion?: string }) => {
      if (!yourTurn || !activeStep) return;
      const expected = activeStep.move;
      const uci = mv.from + mv.to + (mv.promotion ?? '');
      const result = classifyLineMove({
        played: { san: mv.san, uci },
        expected,
        edgeSans: (edges.get(fenToNodeId(boardFen)) ?? []).map((e) => e.san),
      });
      if (result === 'correct') setMark({ fen: expected.toFen, square: mv.to, kind: result });
      else {
        const alternative = result === 'alternative';
        let after = boardFen;
        try {
          const c = new Chess(boardFen);
          c.move({ from: mv.from, to: mv.to, promotion: mv.promotion ?? 'q' });
          after = c.fen();
        } catch {}
        setMark({ fen: after, square: mv.to, kind: result });
        setFlash({ fen: after, squares: [mv.from, mv.to] });
        later(() => {
          setFlash(null);
          setMark(null);
        }, TAKE_BACK_MS);
        setStreak(0);
        const tries = wrongOnStep + 1;
        setWrongOnStep(tries);
        if (phase === 'play' && drill) {
          if (tries === 1) {
            setStats((s) => ({ ...s, total: s.total + 1 }));
            setMissed((m) => (m.includes(activeStepIdx) ? m : [...m, activeStepIdx]));
            // A move from another line is confusion between lines, not a gap: rated Hard, not Again.
            grade(activeStep, alternative ? { wrong: false, hinted: true } : { wrong: true, hinted });
          }
        }
        const verdict = alternative
          ? t("{move} is good too, but it belongs to another line. Play this line's move.", { move: mv.san })
          : t('{move} is not the move.', { move: mv.san });
        const fails = alternative ? null : whyMoveFails(boardFen, uci, expected.uci, t);
        const clue = moveIdeas(expected.fromFen, expected.uci, t, steps[activeStepIdx - 1]?.move)[0];
        push({
          kind: 'wrong',
          text: [verdict, fails, clue && t('What the right move does: {idea}', { idea: clue }), tries >= 2 ? t('Follow the arrow.') : null].filter(Boolean).join(' '),
        });
        if (tries >= 2) setHinted(true);
        return;
      }

      // Correct.
      if (phase === 'play') {
        if (wrongOnStep === 0 && drill) {
          setStats((s) => ({ ...s, correct: s.correct + 1, total: s.total + 1 }));
          setStreak((s) => s + 1);
          if (hinted) setMissed((m) => (m.includes(activeStepIdx) ? m : [...m, activeStepIdx]));
          grade(activeStep, { wrong: false, hinted });
        }
        // Turn the prompt into a record of the move, with its idea in review mode.
        setFeed((f) => {
          const copy = [...f];
          for (let i = copy.length - 1; i >= 0; i--) {
            if (copy[i].kind === 'coach' && copy[i].prompt) {
              copy[i] = { id: copy[i].id, kind: 'you', label: t('You · {move}', { move: moveLabel(expected.san, activeStepIdx) }), text: !drill ? copy[i].text : stepText(activeStep, t, locale, steps[activeStepIdx - 1]?.move) };
              break;
            }
          }
          return copy.filter((x) => x.kind !== 'wrong');
        });
        setWrongOnStep(0);
        setHinted(false);
        setPly((p) => p + 1);
        setPhase('opponent');
      } else {
        // Retry pass: once the missed move is fixed, graduate it out of immediate-due learning/relearning.
        if (mode !== 'overstudy') {
          const nodeId = fenToNodeId(activeStep.move.toFen);
          const existing = cardMap.current.get(nodeId);
          const graduated = existing ? graduateAfterRetry(existing, srs) : null;
          if (graduated) {
            cardMap.current.set(nodeId, graduated);
            onUpdateCard(graduated);
            setSrsNote(t('Next review in {time}', { time: formatInterval(graduated.scheduledDays, t) }));
          }
        }
        push({ kind: 'you', label: t('You · {move}', { move: moveLabel(expected.san, activeStepIdx) }), text: [t('Fixed.'), stepText(activeStep, t, locale, steps[activeStepIdx - 1]?.move)].filter(Boolean).join(' ') });
        setWrongOnStep(0);
        setHinted(false);
        if (retryIdx + 1 < missed.length) setRetryIdx((i) => i + 1);
        else completeLine();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [yourTurn, activeStep, activeStepIdx, boardFen, wrongOnStep, phase, hinted, drill, grade, retryIdx, missed, push, edges]
  );

  const nextLine = useCallback(() => {
    if (phase === 'guidedDone') startRecall();
    else if (lineIdx + 1 < lines.length) setLineIdx((i) => i + 1);
    else {
      setPhase('sessionDone');
      notifySessionComplete();
    }
  }, [phase, startRecall, lineIdx, lines.length]);

  const showHint = useCallback(() => {
    if (!yourTurn || hinted) return;
    setHinted(true);
    if (drill && phase === 'play') setMissed((m) => (m.includes(activeStepIdx) ? m : [...m, activeStepIdx]));
  }, [yourTurn, hinted, drill, phase, activeStepIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'h' || e.key === 'H') showHint();
      else if (e.key === 'Escape') onComplete();
      else if ((e.key === 'n' || e.key === 'ArrowRight') && atLineEnd) nextLine();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHint, onComplete, nextLine, atLineEnd]);

  const ourDone = ourSteps.filter((i) => i < ply).length + (phase === 'lineDone' || phase === 'sessionDone' ? 0 : 0);
  const passProgress = ourSteps.length ? Math.min(ourDone, ourSteps.length) / ourSteps.length : 0;
  // Learn mode: the guided pass is the first half of a line, the recall pass the second.
  const lineProgress = Math.round((mode === 'learn' ? (pass === 'recall' ? 0.5 : 0) + passProgress / 2 : passProgress) * 100);
  const sessionProgress = lines.length ? ((stats.linesDone + (phase === 'lineDone' ? 0 : lineProgress / 100)) / lines.length) * 100 : 0;
  const Meta = MODE_META[mode];
  const boardOrientation = flipped ? (color === 'white' ? 'black' : 'white') : color;

  if (phase === 'empty' || phase === 'sessionDone') {
    const acc = stats.total ? Math.round((stats.correct / stats.total) * 100) : 0;
    return (
      <div className="flex min-h-full items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-center">
          <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${phase === 'empty' ? '' : 'bg-ink/12 text-ink'}`}>
            {phase === 'empty' ? <CoachDarkIcon className="h-11 w-11" /> : <Check className="h-6 w-6" />}
          </span>
          <h2 className="mt-3 font-narrow text-2xl font-bold text-fg">
            {phase === 'empty' ? (mode === 'review' ? t('Nothing due') : t('Nothing new to learn')) : t('Session complete')}
          </h2>
          <p className="mt-1 text-sm text-fg-2">
            {phase === 'empty'
              ? mode === 'review'
                ? t('Every move in these lines is scheduled for later. Practice them anyway or learn new lines.')
                : t('You have learned every move in these lines. Review or practice them instead.')
              : `${tp(stats.linesDone, '{n} line', '{n} lines')} · ${t('{n}% right on the first try', { n: acc })} · ${t('best streak {n}', { n: streak })}`}
          </p>
          {srsNote && phase === 'sessionDone' && <p className="mt-1 text-xs text-fg-3">{srsNote}</p>}
          <button type="button" onClick={onComplete} className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink hover:bg-ink-strong">
            {t('Back to repertoire')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-4 pt-3 sm:px-6">
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-fg/10"
          role="progressbar"
          aria-label={t('Session progress')}
          aria-valuenow={Math.round(sessionProgress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-mark transition-[width] duration-500" style={{ width: `${sessionProgress}%` }} />
        </div>
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 flex-col gap-4 overflow-y-auto p-2.5 sm:p-4 sm:px-6 lg:flex-row lg:items-start lg:overflow-visible">
        <div className="mx-auto w-full max-w-[min(640px,calc(100dvh-140px))] shrink-0 lg:mx-0 lg:shrink lg:flex-1">
          <ChessBoard
            fen={boardFen}
            orientation={boardOrientation}
            interactive={yourTurn}
            onMove={handleMove}
            lastMove={lastMove}
            arrows={arrows}
            circles={planCircles}
            classificationBadge={mark?.fen === boardFen ? { square: mark.square, classification: mark.kind, color: MARK_COLOR[mark.kind] } : null}
            resizable
          />
        </div>

        <aside className="flex min-h-[280px] w-full flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:flex-none lg:h-[min(640px,calc(100dvh-140px))] lg:min-h-[420px] lg:w-[400px]">
          <header className="border-b border-line px-4 py-2 lg:py-3">
            <div className="flex items-center gap-3">
              <span className="hidden h-9 w-9 items-center justify-center rounded-lg bg-ink/12 text-ink lg:flex">
                <Meta.Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-fg">{t(Meta.title)}</p>
                <p className="hidden truncate text-xs text-fg-2 lg:block">{title}</p>
                {variationTitle && (
                  <p className="line-clamp-1 text-[11px] font-medium text-ink lg:line-clamp-none" title={variationTitle}>
                    {variationTitle}
                  </p>
                )}
              </div>
              {streak >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warn/15 px-2 py-0.5 text-xs font-bold tabular-nums text-warn" title={t('Streak')}>
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" /> {streak}
                </span>
              )}
              <button type="button" onClick={() => setFlipped((f) => !f)} aria-label={t('Flip board')} className="flex h-8 w-8 items-center justify-center rounded-lg text-fg-2 hover:bg-sunken hover:text-fg">
                <FlipBoardIcon className="h-4 w-4" />
              </button>
              <button type="button" onClick={onComplete} aria-label={t('Close')} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-fg-2 hover:text-fg">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-3 lg:mt-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fg/10">
                <div className="h-full rounded-full bg-win transition-[width] duration-300" style={{ width: `${lineProgress}%` }} />
              </div>
              <span className="text-xs tabular-nums text-fg-2">
                {t('Line {n}/{total}', { n: lineIdx + 1, total: lines.length })}
              </span>
            </div>
          </header>

          <div ref={feedBox} className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
            <div className="flex gap-3">
              <span className="sticky top-0 flex h-10 w-10 shrink-0 items-center justify-center" aria-hidden="true">
                <CoachDarkIcon className="h-10 w-10" />
              </span>
              <ol className="min-w-0 flex-1 space-y-2.5">
                {feed.map((item, i) => {
                  const latest = i === feed.length - 1;
                  const tone =
                    item.kind === 'wrong'
                      ? 'border-loss/50 bg-loss/10'
                      : item.kind === 'done'
                        ? 'border-win/50 bg-win/10'
                        : latest
                          ? 'border-ink bg-raised'
                          : 'border-line bg-surface';
                  return (
                    <li key={item.id} className={`rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed transition-colors ${tone} ${latest ? 'text-fg' : 'text-fg-2'}`}>
                      {item.label && (
                        <p className={`text-xs font-bold tabular-nums ${item.kind === 'you' ? 'text-ink' : item.kind === 'done' ? 'text-win' : item.kind === 'opponent' ? 'text-fg-2' : 'text-fg'}`}>
                          {item.label}
                        </p>
                      )}
                      {item.text && <p className={item.label ? 'mt-0.5' : ''}>{item.text}</p>}
                    </li>
                  );
                })}
              </ol>
            </div>
            {shownPlan && concepts && (
              <div ref={planCard}>
                <LinePlanCard plan={shownPlan} ours={t(concepts[color].attack)} theirs={t(concepts[color === 'white' ? 'black' : 'white'].attack)} />
              </div>
            )}
          </div>

          <footer className="flex items-center gap-2 border-t border-line px-4 py-3">
            <button
              type="button"
              onClick={showHint}
              disabled={!yourTurn || hinted || (!drill && phase === 'play')}
              className="btn-tactile inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs disabled:opacity-40"
            >
              <Lightbulb className="h-3.5 w-3.5 text-warn" aria-hidden="true" /> {t('Hint')}
              <kbd className="hidden text-2xs text-fg-3 lg:inline-block">H</kbd>
            </button>
            <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-fg-2">
              <input
                type="checkbox"
                checked={autoNext}
                onChange={(e) => {
                  setAutoNext(e.target.checked);
                  localStorage.setItem(AUTO_NEXT_KEY, e.target.checked ? '1' : '0');
                }}
                className="accent-[var(--ink)]"
              />
              {t('Auto-next')}
            </label>
            <button
              type="button"
              onClick={nextLine}
              disabled={!atLineEnd}
              aria-label={phase === 'guidedDone' ? t('Play from memory') : lineIdx + 1 >= lines.length ? t('Finish') : t('Next line')}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap px-3.5 text-xs disabled:opacity-40 ${
                atLineEnd ? 'btn-primary' : 'btn-tactile'
              }`}
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" /> {phase === 'guidedDone' ? t('Play from memory') : lineIdx + 1 >= lines.length ? t('Finish') : t('Next')}
            </button>
          </footer>
          {(srsNote || onOpenSrsSettings) && mode !== 'overstudy' && (
            <div className="flex items-center justify-between border-t border-line bg-sunken px-4 py-1.5 text-2xs text-fg-3">
              <span className="tabular-nums">{srsNote ?? t('Spaced repetition on')}</span>
              {onOpenSrsSettings && (
                <button type="button" onClick={onOpenSrsSettings} className="hover:text-fg">
                  {t('SRS settings')}
                </button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
