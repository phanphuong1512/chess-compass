'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowFatLinesUp,
  ArrowLeft,
  ArrowRight,
  ArrowCounterClockwise,
  ArrowsLeftRight,
  ArrowsOutLineHorizontal,
  BookOpen,
  Broom,
  CheckCircle,
  Eye,
  Fire,
  GitFork,
  Hammer,
  Horse,
  HourglassMedium,
  Infinity as InfinityIcon,
  Lightbulb,
  Lightning,
  LinkBreak,
  Magnet,
  PushPin,
  Scan,
  ShieldSlash,
  Shuffle,
  Swap,
  XCircle,
} from '@phosphor-icons/react';
import { useI18n } from '@/components/i18n/I18nProvider';
import ChessBoard from './ChessBoard';
import PuzzlesView from './PuzzlesView';
import { TACTIC_SECTIONS, TACTIC_TOPICS, nextTopic, topicById } from '@/lib/tactics/catalog';
import { checkTacticMove, playUci, solutionToSan } from '@/lib/tactics/session';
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

type TopicIconComponent = React.ComponentType<{
  size?: number | string;
  weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone';
  className?: string;
  'aria-hidden'?: boolean;
}>;

const TOPIC_ICONS: Record<TacticId, TopicIconComponent> = {
  pin: PushPin,
  skewer: ArrowsOutLineHorizontal,
  fork: GitFork,
  'discovered-attacks': Eye,
  'double-check': Lightning,
  'overloaded-pieces': LinkBreak,
  zwischenzug: Swap,
  'x-ray': Scan,
  zugzwang: HourglassMedium,
  interference: ShieldSlash,
  'greek-gift': Horse,
  deflection: Shuffle,
  attraction: Magnet,
  'under-promotion': ArrowFatLinesUp,
  desperado: Fire,
  'counter-check': ArrowsLeftRight,
  undermining: Hammer,
  clearance: Broom,
};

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

export default function MiddlegameTacticsView() {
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

  return <TacticsOverview progress={progress} onOpenTopic={openTopic} />;
}

function TacticsOverview({
  progress,
  onOpenTopic,
}: {
  progress: TacticsProgressMap;
  onOpenTopic: (id: TacticId) => void;
}) {
  const { t } = useI18n();
  const summary = overallProgress(TACTIC_TOPICS, progress);
  const pct =
    summary.exercisesTotal > 0
      ? Math.round((summary.exercisesSolved / summary.exercisesTotal) * 100)
      : 0;

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-narrow text-2xl font-bold text-fg">{t('Middlegame Tactics')}</h1>
            <p className="mt-1 max-w-2xl text-xs text-fg-2">
              {t('Master the 18 essential tactical motifs with interactive lessons and infinite themed drills.')}
            </p>
          </div>
          <div className="w-full shrink-0 sm:w-64">
            <div className="mb-1.5 flex items-baseline justify-between text-xs tabular-nums">
              <span className="font-semibold text-fg">
                {t('{done} / {total} completed', { done: summary.topicsDone, total: summary.topicsTotal })}
              </span>
              <span className="text-fg-2">
                {t('{done} / {total} exercises', {
                  done: summary.exercisesSolved,
                  total: summary.exercisesTotal,
                })}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
              <div
                className="h-full rounded-full bg-ink transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </header>

        {TACTIC_SECTIONS.map((section) => {
          const items = TACTIC_TOPICS.filter((topic) => topic.section === section.id);
          const sectionTopicsDone = items.filter((topic) => topicProgress(topic, progress).done).length;
          return (
            <section key={section.id} aria-labelledby={`section-${section.id}`} className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h2
                    id={`section-${section.id}`}
                    className="text-sm font-bold uppercase tracking-[0.08em] text-fg-2"
                  >
                    {t(section.title)}
                  </h2>
                  <p className="mt-0.5 text-xs text-fg-3">{t(section.subtitle)}</p>
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-fg-2">
                  {sectionTopicsDone} / {items.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {items.map((topic) => {
                  const stats = topicProgress(topic, progress);
                  const Icon = TOPIC_ICONS[topic.id];
                  const fillPct =
                    stats.total > 0 ? Math.round((stats.solved / stats.total) * 100) : 0;

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => onOpenTopic(topic.id)}
                      className="group relative flex w-full items-center gap-4 overflow-hidden rounded-xl border border-line bg-surface p-3.5 pr-16 text-left transition-colors hover:border-line-strong hover:bg-raised"
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          stats.done
                            ? 'bg-ink text-on-ink'
                            : 'bg-[#7b4ec4] text-white'
                        }`}
                      >
                        <Icon size={26} weight="duotone" aria-hidden={true} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-bold text-fg">{t(topic.title)}</p>
                        <p className="mt-0.5 truncate text-xs text-fg-2">{t(topic.subtitle)}</p>
                        {!stats.done && stats.solved > 0 && (
                          <div className="mt-2 h-1 w-full max-w-[10rem] overflow-hidden rounded-full bg-sunken">
                            <div
                              className="h-full rounded-full bg-[#7b4ec4]"
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                        )}
                      </div>

                      <span
                        className={`pointer-events-none absolute top-2.5 -right-7 w-24 rotate-45 py-0.5 text-center text-[10px] font-bold tracking-wide tabular-nums ${
                          stats.done ? 'bg-ink text-on-ink' : 'bg-[#7b4ec4] text-white'
                        }`}
                      >
                        {stats.done ? t('Done') : `${stats.solved} / ${stats.total}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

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
  const { t } = useI18n();
  const [mode, setMode] = useState<'lessons' | 'drills'>('lessons');
  const stats = topicProgress(topic, progress);
  const solvedIds = new Set(progress[topic.id] ?? []);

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

  const solutionSan = useMemo(
    () => solutionToSan(exercise.fen, exercise.solution),
    [exercise.fen, exercise.solution]
  );

  const sheetMoves = useMemo(() => {
    const count = status === 'solved' || status === 'revealed' ? solutionSan.length : at;
    const blackFirst = exercise.fen.split(' ')[1] === 'b';
    return solutionSan.slice(0, count).map((san, idx) => {
      const ply = idx + (blackFirst ? 1 : 0);
      const moveNum = 1 + Math.floor(ply / 2);
      const label = ply % 2 === 0 ? `${moveNum}.` : idx === 0 ? `${moveNum}...` : '';
      return { san, label, mine: idx % 2 === 0 };
    });
  }, [solutionSan, status, at, exercise.fen]);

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
      }, 360);
    },
    [at, busy, exercise, fen, onMarkSolved, status]
  );

  const revealSolution = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setBusy(false);
    setHintStage(0);
    let curFen = exercise.fen;
    let last: { from: string; to: string } | undefined = exercise.setupMove;
    for (const uci of exercise.solution) {
      const played = playUci(curFen, uci);
      curFen = played.fen;
      last = { from: played.from, to: played.to };
    }
    setFen(curFen);
    setLastMove(last);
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

  const TopicIcon = TOPIC_ICONS[topic.id];
  const followingTopic = nextTopic(topic.id);
  const hasNextExercise = exIndex < topic.exercises.length - 1;

  const feedback =
    status === 'solved'
      ? {
          tone: 'bg-win/12 text-win',
          Icon: CheckCircle,
          title: t('Solved'),
          body: t(exercise.explanation),
        }
      : status === 'revealed'
        ? {
            tone: 'bg-sunken text-fg',
            Icon: Eye,
            title: t('Solution shown'),
            body: t(exercise.explanation),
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
                Icon: CheckCircle,
                title: t('Keep going!'),
                body: t('Nice move! Opponent replies — find the continuation.'),
              }
            : {
                tone: 'bg-sunken text-fg',
                Icon: null,
                title: orientation === 'black' ? t('Black to move') : t('White to move'),
                body: t(exercise.prompt),
              };

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto w-fit max-w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <ArrowLeft size={14} weight="bold" aria-hidden={true} />
              {t('All tactics')}
            </button>

            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  stats.done ? 'bg-ink text-on-ink' : 'bg-[#7b4ec4] text-white'
                }`}
              >
                <TopicIcon size={20} weight="duotone" aria-hidden={true} />
              </div>
              <div>
                <h1 className="font-narrow text-lg font-bold leading-tight text-fg">
                  {t(topic.title)}
                </h1>
                <p className="text-2xs text-fg-2">
                  {t(topic.subtitle)} ·{' '}
                  <span className="tabular-nums font-semibold">
                    {stats.solved}/{stats.total}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="seg-track" role="tablist" aria-label={t('Middlegame Tactics')}>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'lessons'}
              onClick={() => setMode('lessons')}
              className={`seg-tab inline-flex items-center gap-1.5 px-3 py-1.5 text-xs ${
                mode === 'lessons' ? 'seg-tab-active' : ''
              }`}
            >
              <BookOpen size={14} weight="bold" aria-hidden={true} />
              {t('Guided lessons')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'drills'}
              onClick={() => setMode('drills')}
              className={`seg-tab inline-flex items-center gap-1.5 px-3 py-1.5 text-xs ${
                mode === 'drills' ? 'seg-tab-active' : ''
              }`}
            >
              <InfinityIcon size={14} weight="bold" aria-hidden={true} />
              {t('Infinite drills')}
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
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,min(44rem,calc(100dvh-10rem)))_21.5rem]">
            <div className="min-w-0">
              <ChessBoard
                fitViewport={20}
                maxSize={704}
                fen={fen}
                orientation={orientation}
                lastMove={lastMove}
                onMove={handleMove}
                interactive={!busy && (status === 'solving' || status === 'wrong')}
                circles={hintCircles}
                arrows={hintArrows}
              />
            </div>

            <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
              <div className="border-b border-line px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-fg-3">
                  {t('Concept')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-fg-2">{t(topic.concept)}</p>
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
                          <CheckCircle size={12} weight="fill" aria-hidden={true} />
                        )}
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-4">
                <div>
                  <h2 className="text-sm font-bold text-fg">{t(exercise.title)}</h2>
                </div>

                <div className={`rounded-lg px-3 py-2.5 ${feedback.tone}`} role="status" aria-live="polite">
                  <p className="flex items-center gap-2 text-sm font-bold">
                    {feedback.Icon ? (
                      <feedback.Icon size={16} weight="bold" aria-hidden={true} />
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
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-fg-3">
                    {t('Moves')}
                  </p>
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
                          <span
                            className={`rounded px-1 ${
                              m.mine ? 'font-bold text-fg' : 'text-fg-2'
                            }`}
                          >
                            {m.san}
                          </span>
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
                        <Lightbulb size={15} weight="bold" aria-hidden={true} />
                        {t('Hint')}
                      </button>
                      <button
                        type="button"
                        onClick={revealSolution}
                        className="btn-tactile inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
                      >
                        <Eye size={15} weight="bold" aria-hidden={true} />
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
                      <ArrowCounterClockwise size={15} weight="bold" aria-hidden={true} />
                      {t('Retry')}
                    </button>
                  )}

                  {hasNextExercise ? (
                    <button
                      type="button"
                      onClick={() => loadExercise(exIndex + 1)}
                      className="btn-primary inline-flex w-full items-center justify-center gap-1.5 px-3 py-2.5 text-sm"
                    >
                      {t('Next exercise')}
                      <ArrowRight size={15} weight="bold" aria-hidden={true} />
                    </button>
                  ) : (
                    followingTopic && (
                      <button
                        type="button"
                        onClick={() => onOpenTopic(followingTopic.id)}
                        className="btn-primary inline-flex w-full items-center justify-center gap-1.5 px-3 py-2.5 text-sm"
                      >
                        {t('Next topic')}: {t(followingTopic.title)}
                        <ArrowRight size={15} weight="bold" aria-hidden={true} />
                      </button>
                    )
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
