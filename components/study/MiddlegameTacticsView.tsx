'use client';

import NextUpButton from '@/components/study/NextUpButton';
import PageHeader from '@/components/study/PageHeader';
import { replyDelay } from '@/lib/board/prefs';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Eye, Infinity as InfinityIcon, Lightbulb, RotateCcw, XCircle } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import ChessBoard from './ChessBoard';
import BoardLegend from './BoardLegend';
import GuidedPlay from './GuidedPlay';
import MiniBoard from './MiniBoard';
import PuzzlesView from './PuzzlesView';
import { TACTIC_SECTIONS, TACTIC_TOPICS, nextTopic, topicById } from '@/lib/tactics/catalog';
import { TACTIC_GUIDES, tacticGuide } from '@/lib/tactics/guides';
import { lessonDrawing } from '@/lib/lessons/drawings';
import { checkTacticMove, playUci } from '@/lib/tactics/session';
import {
  TACTICS_PROGRESS_KEY,
  markExerciseSolved,
  overallProgress,
  parseTacticsProgress,
  resetTopicProgress,
  topicProgress,
  type TacticsProgressMap,
} from '@/lib/tactics/progress';
import type { TacticId, TacticTopic } from '@/lib/tactics/types';

function loadProgress(): TacticsProgressMap {
  try {
    return parseTacticsProgress(localStorage.getItem(TACTICS_PROGRESS_KEY));
  } catch {
    return {};
  }
}

function saveProgress(map: TacticsProgressMap) {
  try {
    localStorage.setItem(TACTICS_PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export default function MiddlegameTacticsView({ tabs }: { tabs?: React.ReactNode }) {
  const [progress, setProgress] = useState<TacticsProgressMap>({});
  const [activeTopicId, setActiveTopicId] = useState<TacticId | null>(null);

  useEffect(() => {
    setProgress(loadProgress());
    const syncFromUrl = () => {
      const id = new URLSearchParams(window.location.search).get('tactic');
      const found = id ? topicById(id) : undefined;
      setActiveTopicId(found ? found.id : null);
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const openTopic = useCallback((id: TacticId | null) => {
    setActiveTopicId(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('tactic', id);
    else url.searchParams.delete('tactic');
    window.history.replaceState(null, '', url.toString());
    window.scrollTo({ top: 0 });
  }, []);

  const updateProgress = useCallback((fn: (prev: TacticsProgressMap) => TacticsProgressMap) => {
    setProgress((prev) => {
      const next = fn(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const activeTopic = activeTopicId ? topicById(activeTopicId) : undefined;

  if (activeTopic) {
    return (
      <TopicPractice
        key={activeTopic.id}
        topic={activeTopic}
        progress={progress}
        onBack={() => openTopic(null)}
        onOpenTopic={(id) => openTopic(id)}
        onMarkSolved={(exerciseId) =>
          updateProgress((prev) => markExerciseSolved(prev, activeTopic.id, exerciseId))
        }
        onResetTopic={() => updateProgress((prev) => resetTopicProgress(prev, activeTopic.id))}
      />
    );
  }

  return <TacticsOverview tabs={tabs} progress={progress} onOpenTopic={openTopic} />;
}

function TacticsOverview({
  tabs,
  progress,
  onOpenTopic,
}: {
  tabs?: React.ReactNode;
  progress: TacticsProgressMap;
  onOpenTopic: (id: TacticId) => void;
}) {
  const { t } = useI18n();
  const summary = overallProgress(TACTIC_TOPICS, progress);
  // A topic already begun comes before the next new one.
  const open = TACTIC_TOPICS.filter((topic) => !topicProgress(topic, progress).done);
  const next = open.find((topic) => topicProgress(topic, progress).solved > 0) ?? open[0];
  const pct =
    summary.exercisesTotal > 0
      ? Math.round((summary.exercisesSolved / summary.exercisesTotal) * 100)
      : 0;

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto max-w-5xl space-y-6">
        {tabs}
        <PageHeader title={t('Middlegame Tactics')} note={t('Master the 18 essential tactical motifs with interactive lessons and infinite themed drills.')}>
          {next && <NextUpButton started={summary.exercisesSolved > 0} title={t(next.title)} onClick={() => onOpenTopic(next.id)} />}
        </PageHeader>

        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-ink" style={{ width: `${pct}%` }} />
          </div>
          <p className="shrink-0 text-xs font-semibold tabular-nums text-fg-2">{t('{done} / {total} exercises', { done: summary.exercisesSolved, total: summary.exercisesTotal })}</p>
        </div>

        {TACTIC_SECTIONS.map((section, sectionIndex) => {
          const items = TACTIC_TOPICS.filter((topic) => topic.section === section.id);
          const sectionTopicsDone = items.filter((topic) => topicProgress(topic, progress).done).length;
          return (
            <section key={section.id} aria-labelledby={`section-${section.id}`} className="space-y-3">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 id={`section-${section.id}`} className="text-base font-bold text-fg">
                    <span className="mr-2 tabular-nums text-fg-3">{sectionIndex + 1}.</span>
                    {t(section.title)}
                  </h2>
                  <p className="text-xs text-fg-2">{t(section.subtitle)}</p>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-fg-2">
                  {t('{done} of {total} completed', { done: sectionTopicsDone, total: items.length })}
                </span>
              </div>

              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((topic) => {
                  const stats = topicProgress(topic, progress);
                  const fen = TACTIC_GUIDES[topic.id].fen;
                  const fillPct = stats.total > 0 ? Math.round((stats.solved / stats.total) * 100) : 0;
                  return (
                    <li key={topic.id}>
                      <button
                        type="button"
                        onClick={() => onOpenTopic(topic.id)}
                        className="group flex h-full w-full items-center gap-3 rounded-xl border border-line bg-surface p-3 text-left transition-colors hover:border-line-strong hover:bg-raised"
                      >
                        <div className="shrink-0 overflow-hidden rounded-md">
                          <MiniBoard fen={fen} orientation="white" size={80} label={t(topic.title)} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-fg">
                            <span className="mr-1.5 tabular-nums text-fg-3">{TACTIC_TOPICS.indexOf(topic) + 1}</span>
                            {t(topic.title)}
                          </p>
                          <p className="mt-0.5 text-2xs text-fg-2">{t(topic.subtitle)}</p>
                          <div className="mt-1.5 flex items-center gap-2">
                            {stats.done ? (
                              <span className="inline-flex items-center gap-1 rounded bg-win/12 px-1.5 py-0.5 text-2xs font-semibold text-win">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                {t('Done')}
                              </span>
                            ) : (
                              <>
                                <span className="h-1 w-16 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                                  <span className="block h-full rounded-full bg-ink" style={{ width: `${fillPct}%` }} />
                                </span>
                                <span className="text-2xs font-semibold tabular-nums text-fg-3">
                                  {stats.solved}/{stats.total}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** The five exercises go up in difficulty in this order. */
const LEVELS = ['Warm-up', 'Easy', 'Medium', 'Hard', 'Very hard'] as const;

type LessonStatus = 'solving' | 'wrong' | 'solved' | 'revealed';

function TopicPractice({
  topic,
  progress,
  onBack,
  onOpenTopic,
  onMarkSolved,
  onResetTopic,
}: {
  topic: TacticTopic;
  progress: TacticsProgressMap;
  onBack: () => void;
  onOpenTopic: (id: TacticId) => void;
  onMarkSolved: (exerciseId: string) => void;
  onResetTopic: () => void;
}) {
  const { t, locale } = useI18n();
  const stats = topicProgress(topic, progress);
  const solvedIds = new Set(progress[topic.id] ?? []);
  const [mode, setMode] = useState<'lesson' | 'exercises' | 'drills'>(stats.solved > 0 ? 'exercises' : 'lesson');
  const guide = TACTIC_GUIDES[topic.id];
  const lang = locale === 'vi' ? 1 : 0;

  // Pick the first unsolved exercise initially, or index 0 if all solved
  const initialIndex = useMemo(() => {
    const idx = topic.exercises.findIndex((ex) => !solvedIds.has(ex.id));
    return idx >= 0 ? idx : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.id]);

  const [exIndex, setExIndex] = useState(initialIndex);
  const exercise = topic.exercises[exIndex] ?? topic.exercises[0];

  const [fen, setFen] = useState(exercise.fen);
  const [at, setAt] = useState(0);
  const [status, setStatus] = useState<LessonStatus>('solving');
  const [hintStage, setHintStage] = useState<0 | 1 | 2>(0);
  const [busy, setBusy] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | undefined>(
    exercise.setupMove
  );
  /** After the exercise is over: which position of the line is on the board. */
  const [view, setView] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadExercise = useCallback(
    (idx: number) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      const nextEx = topic.exercises[idx];
      if (!nextEx) return;
      setExIndex(idx);
      setFen(nextEx.fen);
      setAt(0);
      setStatus('solving');
      setHintStage(0);
      setBusy(false);
      setView(null);
      setLastMove(nextEx.setupMove);
    },
    [topic.exercises]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const orientation = useMemo(
    () => (exercise.fen.split(' ')[1] === 'b' ? 'black' : 'white'),
    [exercise.fen]
  );

  const line = useMemo(() => {
    let current = exercise.fen;
    return exercise.solution.map((uci) => {
      const played = playUci(current, uci);
      current = played.fen;
      return played;
    });
  }, [exercise]);

  const over = status === 'solved' || status === 'revealed';
  const sheetMoves = line.slice(0, over ? line.length : at).map((m, idx) => {
    const ply = idx + (orientation === 'black' ? 1 : 0);
    const moveNum = 1 + Math.floor(ply / 2);
    return { san: m.san, label: ply % 2 === 0 ? `${moveNum}.` : idx === 0 ? `${moveNum}...` : '', mine: idx % 2 === 0 };
  });

  // Once it is over the board explains the line: the plan from the position shown and what the last move did.
  const ply = view ?? line.length;
  const shownFen = over && view !== null ? (line[view - 1]?.fen ?? exercise.fen) : fen;
  const shownLast = over && view !== null ? (line[view - 1] ?? exercise.setupMove) : lastMove;
  const drawing = useMemo(() => {
    if (!over) return null;
    const mine = line.filter((_, i) => i % 2 === 0);
    const played = Math.ceil(ply / 2);
    const moved = view === null ? (lastMove?.to ?? null) : (mine[played - 1]?.to ?? null);
    return lessonDrawing(shownFen, moved, mine.slice(played));
  }, [over, line, ply, view, lastMove, shownFen]);

  const handleMove = useCallback(
    (move: { from: string; to: string; san: string; promotion?: string }) => {
      if (busy || (status !== 'solving' && status !== 'wrong')) return;
      const uci = `${move.from}${move.to}${move.promotion ?? ''}`;
      const result = checkTacticMove(exercise, fen, at, uci);

      if (result.kind === 'wrong') {
        setStatus('wrong');
        return;
      }

      const afterHero = playUci(fen, uci);
      setFen(afterHero.fen);
      setLastMove({ from: afterHero.from, to: afterHero.to });
      setHintStage(0);

      if (result.kind === 'solved') {
        setAt(exercise.solution.length);
        setStatus('solved');
        onMarkSolved(exercise.id);
        return;
      }

      // Opponent replies automatically after a short beat
      setAt(at + 1);
      setStatus('solving');
      setBusy(true);
      timerRef.current = setTimeout(() => {
        const afterReply = playUci(afterHero.fen, result.reply);
        setFen(afterReply.fen);
        setLastMove({ from: afterReply.from, to: afterReply.to });
        setAt(result.next);
        setBusy(false);
      }, replyDelay(360));
    },
    [at, busy, exercise, fen, onMarkSolved, status]
  );

  const revealSolution = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setBusy(false);
    setHintStage(0);
    setView(0);
    setAt(exercise.solution.length);
    setStatus('revealed');
  }, [exercise]);

  const expectedUci = exercise.solution[at] ?? exercise.solution[0];
  const hintCircles = useMemo(
    () => (hintStage === 1 && expectedUci ? [expectedUci.slice(0, 2)] : []),
    [hintStage, expectedUci]
  );
  const hintArrows = useMemo(
    () =>
      hintStage === 2 && expectedUci
        ? [{ from: expectedUci.slice(0, 2), to: expectedUci.slice(2, 4), color: 'green' }]
        : [],
    [hintStage, expectedUci]
  );

  const followingTopic = nextTopic(topic.id);
  const hasNextExercise = exIndex < topic.exercises.length - 1;

  const feedback =
    status === 'solved'
      ? {
          tone: 'bg-win/12 text-win',
          Icon: CheckCircle2,
          title: t('Solved'),
          body: exercise.why[locale],
        }
      : status === 'revealed'
        ? {
            tone: 'bg-sunken text-fg',
            Icon: Eye,
            title: t('Solution shown'),
            body: exercise.why[locale],
          }
        : status === 'wrong'
          ? {
              tone: 'bg-loss/12 text-loss',
              Icon: XCircle,
              title: t('Not the move'),
              body: t('Try a different move, use a hint, or reveal the solution.'),
            }
          : at > 0
            ? {
                tone: 'bg-win/10 text-win',
                Icon: CheckCircle2,
                title: t('Keep going!'),
                body: t('Nice move! Opponent replies — find the continuation.'),
              }
            : {
                tone: 'bg-sunken text-fg',
                Icon: null,
                title: orientation === 'black' ? t('Black to move') : t('White to move'),
                body: exercise.look[locale],
              };

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto w-fit max-w-full space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-2 hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('All tactics')}
        </button>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tabular-nums text-fg-3">
              {t('Topic {n} of {total}', { n: TACTIC_TOPICS.indexOf(topic) + 1, total: TACTIC_TOPICS.length })} ·{' '}
              {t(TACTIC_SECTIONS.find((sec) => sec.id === topic.section)?.title ?? '')}
            </p>
            <h1 className="font-narrow text-2xl font-bold text-fg">{t(topic.title)}</h1>
            <p className="mt-0.5 text-sm font-semibold text-fg-2">
              {t(topic.subtitle)} · <span className="tabular-nums">{stats.solved}/{stats.total}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="seg-track" role="tablist" aria-label={t(topic.title)}>
              {(
                [
                  ['lesson', t('Lesson')],
                  ['exercises', t('5 exercises')],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={mode === id}
                  onClick={() => setMode(id)}
                  className={`seg-tab px-3 py-1.5 text-xs ${mode === id ? 'seg-tab-active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={mode === 'drills'}
              onClick={() => setMode('drills')}
              className={`btn-tactile inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs ${mode === 'drills' ? 'bg-raised text-fg' : ''}`}
            >
              <InfinityIcon className="h-4 w-4" aria-hidden="true" />
              {t('Unlimited practice')}
            </button>
          </div>
        </div>

        {mode === 'drills' ? (
          <PuzzlesView
            source={{
              url: `/api/puzzles/next?angle=${encodeURIComponent(topic.lichessAngle)}`,
              title: t(topic.title),
              subtitle: t(topic.subtitle),
            }}
          />
        ) : mode === 'lesson' ? (
          <GuidedPlay
            lesson={tacticGuide(topic.id)}
            intro={t(topic.concept)}
            finishLabel={t('Go to the 5 exercises')}
            skipLabel={t('Skip to the exercises')}
            onFinish={() => setMode('exercises')}
          >
            <div className="space-y-2.5 border-t border-line pt-3 text-sm text-fg-2">
              <p>
                <strong className="block font-semibold text-fg">{t('How to spot it')}</strong>
                {guide.spot[lang]}
              </p>
              <p>
                <strong className="block font-semibold text-fg">{t('Common mistake')}</strong>
                {guide.mistake[lang]}
              </p>
            </div>
          </GuidedPlay>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,min(44rem,calc(100dvh-10rem)))_21.5rem]">
            <div className="min-w-0">
              <ChessBoard
                fitViewport={20}
                maxSize={704}
                fen={shownFen}
                orientation={orientation}
                lastMove={shownLast}
                onMove={handleMove}
                interactive={!busy && (status === 'solving' || status === 'wrong')}
                circles={hintCircles}
                arrows={hintArrows}
                {...drawing}
              />
              {drawing && <BoardLegend drawing={drawing} />}
            </div>

            <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
              <div className="border-b border-line px-4 py-3">
                <p className="flex items-center gap-2 text-xs font-semibold text-fg-2">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {t('How to spot it')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-fg-2">{guide.spot[lang]}</p>
              </div>

              <div className="border-b border-line px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-2 text-2xs text-fg-3">
                  <span className="font-semibold text-fg tabular-nums">
                    {t('Exercise {n} of {total}', {
                      n: exIndex + 1,
                      total: topic.exercises.length,
                    })}
                  </span>
                  {stats.solved > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetTopic();
                        loadExercise(0);
                      }}
                      className="text-2xs font-semibold text-fg-3 hover:text-fg"
                    >
                      {t('Reset progress')}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {topic.exercises.map((ex, idx) => {
                    const isSolved = solvedIds.has(ex.id);
                    const isCurrent = idx === exIndex;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => loadExercise(idx)}
                        className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                          isCurrent
                            ? 'bg-ink text-on-ink ring-2 ring-ink/30'
                            : isSolved
                              ? 'bg-win/15 text-win hover:bg-win/25'
                              : 'bg-sunken text-fg-2 hover:text-fg'
                        }`}
                      >
                        {isSolved && !isCurrent && (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-4">
                <h2 className="flex items-baseline justify-between gap-2 text-sm font-bold text-fg">
                  {t(LEVELS[exIndex])}
                  <span className="text-xs font-semibold tabular-nums text-fg-2">{t('Rating {n}', { n: exercise.rating })}</span>
                </h2>

                <div className={`rounded-lg px-3 py-2.5 ${feedback.tone}`} role="status" aria-live="polite">
                  <p className="flex items-center gap-2 text-sm font-bold">
                    {feedback.Icon ? (
                      <feedback.Icon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-line-strong ${
                          orientation === 'black' ? 'bg-side-b' : 'bg-side-w'
                        }`}
                      />
                    )}
                    {feedback.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-fg-2">{feedback.body}</p>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-fg-2">
                    {t('Moves')}
                    {over && (
                      <button type="button" onClick={() => setView(0)} className="hover:text-fg">
                        {t('Back to the start')}
                      </button>
                    )}
                  </div>
                  <ol
                    className="flex min-h-[2rem] flex-wrap items-baseline gap-x-1.5 gap-y-1 text-sm tabular-nums"
                    aria-label={t('Moves')}
                  >
                    {sheetMoves.length === 0 ? (
                      <li className="text-xs text-fg-3">
                        {t('Play the winning move on the board.')}
                      </li>
                    ) : (
                      sheetMoves.map((m, i) => (
                        <li key={i} className="flex items-baseline">
                          {m.label && (
                            <span className="mr-0.5 text-2xs text-fg-3">{m.label}</span>
                          )}
                          <button
                            type="button"
                            disabled={!over}
                            aria-pressed={over && ply === i + 1}
                            onClick={() => setView(i + 1)}
                            className={`rounded px-1 ${m.mine ? 'font-bold text-fg' : 'text-fg-2'} ${over ? 'hover:bg-raised' : ''} ${
                              over && ply === i + 1 ? 'bg-raised' : ''
                            }`}
                          >
                            {m.san}
                          </button>
                        </li>
                      ))
                    )}
                  </ol>
                </div>

                {stats.done && (
                  <p className="rounded-lg bg-win/10 px-3 py-2 text-xs font-semibold text-win">
                    {t('Completed all 5 exercises in this topic!')}
                  </p>
                )}

                <div className="mt-auto space-y-2 pt-2">
                  {(status === 'solving' || status === 'wrong') && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setHintStage((s) => (s === 0 ? 1 : 2))}
                        disabled={hintStage >= 2}
                        className="btn-tactile inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs disabled:opacity-50"
                      >
                        <Lightbulb className="h-4 w-4" aria-hidden="true" />
                        {t('Hint')}
                      </button>
                      <button
                        type="button"
                        onClick={revealSolution}
                        className="btn-tactile inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        {t('Show solution')}
                      </button>
                    </div>
                  )}

                  {(status === 'solved' || status === 'revealed' || status === 'wrong') && (
                    <button
                      type="button"
                      onClick={() => loadExercise(exIndex)}
                      className="btn-tactile inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      {t('Retry')}
                    </button>
                  )}

                  {hasNextExercise && (
                    <button
                      type="button"
                      onClick={() => loadExercise(exIndex + 1)}
                      className={`${stats.done ? 'btn-tactile' : 'btn-primary'} inline-flex w-full items-center justify-center gap-1.5 px-3 py-2.5 text-sm`}
                    >
                      {t('Next exercise')}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  {(stats.done || !hasNextExercise) && (
                    <div className="flex flex-wrap gap-2">
                      {stats.done && (
                        <button
                          type="button"
                          onClick={() => setMode('drills')}
                          className="btn-tactile inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-sm"
                        >
                          <InfinityIcon className="h-4 w-4" aria-hidden="true" />
                          {t('Unlimited practice')}
                        </button>
                      )}
                      {followingTopic && (
                        <button
                          type="button"
                          onClick={() => onOpenTopic(followingTopic.id)}
                          title={t(followingTopic.title)}
                          className="btn-primary inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-sm"
                        >
                          {t('Next topic')}
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
