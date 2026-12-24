'use client';

import NextUpButton from '@/components/study/NextUpButton';
import PageHeader from '@/components/study/PageHeader';
import { replyDelay } from '@/lib/board/prefs';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Shield,
  Trophy,
  Undo2,
  XCircle,
} from 'lucide-react';
import ChessBoard from './ChessBoard';
import MiniBoard from './MiniBoard';
import { useBoardKeyNav } from '@/lib/chess/useBoardKeyNav';
import Link from '@/components/ui/IntentLink';
import { useI18n } from '@/components/i18n/I18nProvider';
import { FAMILIES, POSITIONS, positionById, positionNumber, type EndgamePosition, type FamilyId } from '@/lib/endgame/catalog';
import { DrillSession, type HeroMoveResult } from '@/lib/endgame/session';
import { probe, TablebaseUnavailableError } from '@/lib/endgame/tablebase';
import { HOLD_TARGET, type DrillEnd, type Outcome } from '@/lib/endgame/judge';
import {
  PROGRESS_KEY,
  nextStageAt,
  parseProgress,
  recordRun,
  toggleMark,
  type ProgressMap,
  type RunOutcome,
  type Stage,
} from '@/lib/endgame/progress';
import type { Translator } from '@/lib/i18n';

function loadProgress(): ProgressMap {
  try {
    return parseProgress(localStorage.getItem(PROGRESS_KEY));
  } catch {
    return {};
  }
}

function saveProgress(p: ProgressMap) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {}
}

export function goalLabel(t: Translator, p: EndgamePosition): string {
  const white = p.fen.split(' ')[1] === 'w';
  if (p.goal === 'win') return white ? t('White to play and win') : t('Black to play and win');
  return white ? t('White to play and draw') : t('Black to play and draw');
}

function stageLabel(t: Translator, stage: Stage): string | null {
  if (stage === 1) return t('Solved');
  if (stage === 2) return t('Confirmed');
  if (stage === 3) return t('Mastered');
  return null;
}

function mistakeText(t: Translator, before: Outcome, after: Outcome): { title: string; body: string } {
  if (before === 'win' && after === 'draw')
    return {
      title: t('This move turns a win into a draw'),
      body: t('With best play the position was won before this move; after it, a draw is the best you can get. The green arrows show moves that keep the win.'),
    };
  if (before === 'win' && after === 'loss')
    return {
      title: t('This move turns a win into a loss'),
      body: t('With best play the position was won before this move; after it, you lose. The green arrows show moves that keep the win.'),
    };
  return {
    title: t('This move turns a draw into a loss'),
    body: t('With best play the position was a draw before this move; after it, you lose. The green arrows show moves that keep the draw.'),
  };
}

function endReasonLabel(t: Translator, end: DrillEnd, claimed: boolean, goal: 'win' | 'draw'): string {
  if (claimed) return goal === 'win' ? t('Textbook win taken') : t('Draw secured');
  switch (end.reason) {
    case 'checkmate':
      return t('Checkmate');
    case 'checkmated':
      return t('You were checkmated');
    case 'stalemate':
      return t('Stalemate');
    case 'insufficient-material':
      return t('Insufficient material');
    case 'fifty-move-rule':
      return t('Fifty-move rule');
    case 'threefold-repetition':
      return t('Threefold repetition');
    case 'move-cap':
      return t('Move limit reached');
    case 'resigned':
      return t('You gave up');
  }
}

/** Endgame trainer: a curriculum of positions, each with a lesson and a drill against perfect defence. */
export default function EndgameView() {
  const { t } = useI18n();
  const [progress, setProgress] = useState<ProgressMap>({});
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    setProgress(loadProgress());
    const id = new URLSearchParams(window.location.search).get('p');
    if (id && positionById(id)) setOpenId(id);
  }, []);

  const open = useCallback((id: string | null) => {
    setOpenId(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('p', id);
    else url.searchParams.delete('p');
    window.history.replaceState(null, '', url.toString());
    window.scrollTo({ top: 0 });
  }, []);

  const update = useCallback((fn: (p: ProgressMap) => ProgressMap) => {
    setProgress((prev) => {
      const next = fn(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const [chapter, setChapter] = useState<FamilyId | 'all' | null>(null);
  const position = openId ? positionById(openId) : undefined;
  if (position) {
    const idx = POSITIONS.indexOf(position);
    const next = POSITIONS[idx + 1] ?? null;
    return (
      <PositionScreen
        key={position.id}
        position={position}
        progress={progress}
        onBack={() => open(null)}
        onNext={next ? () => open(next.id) : null}
        onRecord={(outcome) => update((p) => ({ ...p, [position.id]: outcome.next }))}
        onToggleMark={() => update((p) => ({ ...p, [position.id]: toggleMark(p[position.id]) }))}
      />
    );
  }
  return <Catalog progress={progress} onOpen={open} chosen={chapter} onChoose={setChapter} />;
}

function Catalog({
  progress,
  onOpen,
  chosen,
  onChoose,
}: {
  progress: ProgressMap;
  onOpen: (id: string) => void;
  chosen: FamilyId | 'all' | null;
  onChoose: (c: FamilyId | 'all') => void;
}) {
  const { t, tp } = useI18n();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const next = POSITIONS.find((p) => (progress[p.id]?.stage ?? 0) === 0);
  // Until a chapter is chosen, the list shows the one the learner is in, not all 88 positions.
  const chapter = chosen ?? next?.family ?? 'all';
  const solved = POSITIONS.filter((p) => (progress[p.id]?.stage ?? 0) >= 1).length;
  const mastered = POSITIONS.filter((p) => progress[p.id]?.stage === 3).length;
  const revisit = POSITIONS.filter((p) => progress[p.id]?.revisit || progress[p.id]?.marked);
  const due =
    now === null
      ? []
      : POSITIONS.filter((p) => {
          const pr = progress[p.id];
          if (!pr || pr.stage === 0 || pr.stage === 3) return false;
          const at = nextStageAt(pr);
          return at !== null && at <= now;
        });

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader title={t('Endgames')} note={t('A short lesson, then you play it out against perfect defence. Every mistake is explained.')}>
          {next && <NextUpButton started={solved > 0} title={t(next.title)} onClick={() => onOpen(next.id)} />}
        </PageHeader>

        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-ink" style={{ width: `${Math.round((solved / POSITIONS.length) * 100)}%` }} />
          </div>
          <p className="shrink-0 text-xs font-semibold tabular-nums text-fg-2">
            {t('{done} of {total} solved', { done: solved, total: POSITIONS.length })}
            {mastered > 0 && `, ${t('{n} mastered', { n: mastered })}`}
          </p>
        </div>

        {(due.length > 0 || revisit.length > 0) && (
          <div className="grid gap-3 md:grid-cols-2">
            {due.length > 0 && (
              <ShortList
                title={t('Ready for the next stage')}
                note={tp(due.length, '{n} position can be confirmed or mastered today', '{n} positions can be confirmed or mastered today')}
                items={due}
                onOpen={onOpen}
              />
            )}
            {revisit.length > 0 && (
              <ShortList
                title={t('To revisit')}
                note={tp(revisit.length, '{n} position failed or marked for review', '{n} positions failed or marked for review')}
                items={revisit}
                onOpen={onOpen}
              />
            )}
          </div>
        )}

        <nav aria-label={t('Chapters')} className="sticky top-0 z-10 -mx-1 flex gap-1.5 overflow-x-auto bg-canvas px-1 py-2 [scrollbar-width:none] md:flex-wrap">
          {[{ id: 'all' as const, title: 'All chapters', count: POSITIONS.length }, ...FAMILIES.map((f) => ({ id: f.id, title: f.title, count: POSITIONS.filter((p) => p.family === f.id).length }))].map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={chapter === c.id}
              onClick={() => onChoose(c.id)}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                chapter === c.id ? 'border-ink bg-ink/12 text-fg' : 'border-line text-fg-2 hover:border-line-strong hover:text-fg'
              }`}
            >
              {t(c.title)}
              <span className="tabular-nums text-fg-3">{c.count}</span>
            </button>
          ))}
        </nav>

        {FAMILIES.filter((f) => chapter === 'all' || f.id === chapter).map((f) => {
          const items = POSITIONS.filter((p) => p.family === f.id);
          const done = items.filter((p) => (progress[p.id]?.stage ?? 0) >= 1).length;
          return (
            <section key={f.id} aria-labelledby={`fam-${f.id}`} className="space-y-3">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 id={`fam-${f.id}`} className="text-base font-bold text-fg">
                    <span className="mr-2 tabular-nums text-fg-3">{FAMILIES.indexOf(f) + 1}.</span>
                    {t(f.title)}
                  </h2>
                  <p className="text-xs text-fg-2">{t(f.blurb)}</p>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-fg-2">
                  {t('{done} of {total} solved', { done, total: items.length })}
                </span>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((p) => {
                  const pr = progress[p.id];
                  const stage = stageLabel(t, pr?.stage ?? 0);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(p.id)}
                        className="group flex h-full w-full items-center gap-3 rounded-xl border border-line bg-surface p-3 text-left transition-colors hover:border-line-strong hover:bg-raised"
                      >
                        <div className="shrink-0 overflow-hidden rounded-md">
                          <MiniBoard
                            fen={p.fen}
                            orientation={p.fen.split(' ')[1] === 'w' ? 'white' : 'black'}
                            size={80}
                            label={t(p.title)}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-fg">
                            <span className="mr-1.5 tabular-nums text-fg-3">{positionNumber(p.id)}</span>
                            {t(p.title)}
                          </p>
                          <p className="mt-0.5 text-2xs text-fg-2">{goalLabel(t, p)}</p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {stage && (
                              <span className="inline-flex items-center gap-1 rounded bg-win/12 px-1.5 py-0.5 text-2xs font-semibold text-win">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                {stage}
                              </span>
                            )}
                            {pr?.revisit && (
                              <span className="rounded bg-loss/10 px-1.5 py-0.5 text-2xs font-semibold text-loss">{t('To revisit')}</span>
                            )}
                            {pr?.marked && (
                              <span className="rounded bg-sunken px-1.5 py-0.5 text-2xs font-semibold text-fg-2">{t('Marked')}</span>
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

        <EndgameCredits />
      </div>
    </div>
  );
}

const CREDITS: Array<[string, string]> = [
  ['Positions', 'Chosen for this site, in the chapter order of the classic endgame syllabus (the order used in Jesús de la Villa’s “100 Endgames You Must Know”). They are not copied from the book.'],
  ['Checking and defence', 'The result of every position and every move a lesson shows were checked with the Syzygy tablebases (up to seven pieces) served by Lichess, which also plays the perfect defence.'],
  ['Lessons', 'Written for this site.'],
  ['Board', 'chessground by Lichess (GPL-3.0 or later).'],
  ['Pieces', 'cburnett, by Colin M.L. Burnett (GPLv2 or later).'],
  ['Move rules', 'chess.js (BSD 2-Clause).'],
];

/** Where the positions, verdicts and software come from. Collapsed by default. */
function EndgameCredits() {
  const { t } = useI18n();
  return (
    <details className="group rounded-xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-fg [&::-webkit-details-marker]:hidden">
        {t('Sources, software and licences')}
        <ChevronDown className="h-4 w-4 shrink-0 text-fg-3 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <dl className="grid gap-x-6 gap-y-3 border-t border-line px-4 py-4 text-xs sm:grid-cols-[9rem_minmax(0,1fr)]">
        {CREDITS.map(([k, v]) => (
          <React.Fragment key={k}>
            <dt className="font-semibold text-fg-2">{t(k)}</dt>
            <dd className="-mt-2 leading-relaxed text-fg-3 sm:mt-0">{t(v)}</dd>
          </React.Fragment>
        ))}
      </dl>
      <p className="border-t border-line px-4 py-3 text-xs text-fg-3">
        <Link href="/about" className="font-medium text-fg-2 underline underline-offset-2 hover:text-fg">
          {t('All sources and licences')}
        </Link>
      </p>
    </details>
  );
}

function ShortList({
  title,
  note,
  items,
  onOpen,
}: {
  title: string;
  note: string;
  items: EndgamePosition[];
  onOpen: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-sm font-bold text-fg">{title}</p>
      <p className="text-2xs text-fg-2">{note}</p>
      <ul className="mt-2 space-y-1">
        {items.slice(0, 6).map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onOpen(p.id)}
              className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs text-fg hover:bg-sunken"
            >
              <span className="truncate">{t(p.title)}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-fg-3" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Confirm = 'hint' | 'takeBack' | null;

function PositionScreen({
  position,
  progress,
  onBack,
  onNext,
  onRecord,
  onToggleMark,
}: {
  position: EndgamePosition;
  progress: ProgressMap;
  onBack: () => void;
  onNext: (() => void) | null;
  onRecord: (o: RunOutcome) => void;
  onToggleMark: () => void;
}) {
  const { t, tag } = useI18n();
  const [mode, setMode] = useState<'lesson' | 'drill'>('lesson');
  const [step, setStep] = useState(0);
  const sessionRef = useRef<DrillSession | null>(null);
  const [, force] = useState(0);
  const rerender = () => force((n) => n + 1);
  const [displayFen, setDisplayFen] = useState(position.fen);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [thinking, setThinking] = useState(false);
  const [mistake, setMistake] = useState<(HeroMoveResult & { kind: 'mistake' }) & { uci: string } | null>(null);
  const [hintMoves, setHintMoves] = useState<string[] | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [standing, setStanding] = useState<Outcome | null>(null);

  const pr = progress[position.id];
  const orientation = position.fen.split(' ')[1] === 'w' ? 'white' : 'black';

  const startDrill = useCallback(() => {
    sessionRef.current = new DrillSession(position, (fen) => probe(fen));
    setDisplayFen(position.fen);
    setLastMove(null);
    setMistake(null);
    setHintMoves(null);
    setConfirm(null);
    setError(null);
    setOutcome(null);
    setStanding(null);
    setThinking(false);
    setMode('drill');
    // Warm the tablebase cache for the first move.
    probe(position.fen).catch(() => setError(t('The tablebase is unavailable right now. Check your connection and try again.')));
  }, [position, t]);

  useBoardKeyNav({
    enabled: mode === 'lesson' && position.lesson.length > 1,
    onPrev: () => setStep((s) => Math.max(0, s - 1)),
    onNext: () => setStep((s) => Math.min(position.lesson.length - 1, s + 1)),
    onFirst: () => setStep(0),
    onLast: () => setStep(position.lesson.length - 1),
  });

  const session = sessionRef.current;

  const finish = useCallback(
    (s: DrillSession) => {
      const r = s.result();
      if (!r) return;
      const o = recordRun(progress[position.id], r, Date.now());
      setOutcome(o);
      onRecord(o);
    },
    [onRecord, position.id, progress]
  );

  const refreshStanding = useCallback(async (s: DrillSession) => {
    try {
      setStanding(await s.standing());
    } catch {
      setStanding(null);
    }
  }, []);

  const play = useCallback(
    async (uci: string, force = false) => {
      const s = sessionRef.current;
      if (!s || thinking || s.end) return;
      setError(null);
      setHintMoves(null);
      setMistake(null);
      // Show the hero's move at once; the reply follows when the tablebase answers.
      const preview = new Chess(s.fen);
      try {
        preview.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      } catch {
        return;
      }
      setDisplayFen(preview.fen());
      setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
      setThinking(true);
      try {
        const started = Date.now();
        const res = await s.heroMove(uci, { force });
        if (res.kind === 'mistake') {
          setDisplayFen(s.fen);
          setLastMove(s.lastMove);
          setMistake({ ...res, uci });
          return;
        }
        const wait = replyDelay(350) - (Date.now() - started);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        setDisplayFen(s.fen);
        setLastMove(s.lastMove);
        if (res.kind === 'ended') finish(s);
        else void refreshStanding(s);
      } catch (e) {
        setDisplayFen(s.fen);
        setLastMove(s.lastMove);
        setError(
          e instanceof TablebaseUnavailableError
            ? t('The tablebase is unavailable right now. Check your connection and try again.')
            : t('Something went wrong with that move. Play it again.')
        );
      } finally {
        setThinking(false);
        rerender();
      }
    },
    [finish, refreshStanding, t, thinking]
  );

  const doHint = async () => {
    const s = sessionRef.current;
    if (!s) return;
    setConfirm(null);
    try {
      const moves = await s.hint();
      setHintMoves(moves.slice(0, 3));
    } catch {
      setError(t('No advice for this position right now. Try again in a moment.'));
    }
    rerender();
  };

  const doTakeBack = () => {
    const s = sessionRef.current;
    if (!s) return;
    setConfirm(null);
    if (s.takeBack()) {
      setDisplayFen(s.fen);
      setLastMove(s.lastMove);
      setMistake(null);
      setHintMoves(null);
      setOutcome(null);
      void refreshStanding(s);
    }
    rerender();
  };

  const giveUp = () => {
    const s = sessionRef.current;
    if (!s || s.end) return;
    s.resign();
    finish(s);
    rerender();
  };

  const claim = () => {
    const s = sessionRef.current;
    if (!s?.claim()) return;
    finish(s);
    rerender();
  };

  const lessonStep = position.lesson[step];
  const arrows = useMemo(() => {
    if (mode === 'lesson') {
      return (lessonStep?.arrows ?? []).map((a) => ({ from: a.slice(0, 2), to: a.slice(2, 4), color: 'green' }));
    }
    if (mistake) {
      return [
        { from: mistake.uci.slice(0, 2), to: mistake.uci.slice(2, 4), color: 'red' },
        ...mistake.keeping.slice(0, 3).map((u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), color: 'green' })),
      ];
    }
    if (hintMoves) return hintMoves.map((u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), color: 'green' }));
    return [];
  }, [mode, lessonStep, mistake, hintMoves]);

  const goalText = position.goal === 'win' ? t('Win against perfect defence') : t('Hold the draw against perfect play');
  const ended = session?.end ?? null;
  const success = ended?.result === 'success';
  const clean = session?.result() === 'clean';
  const assistedNote = session
    ? session.hints > 0
      ? t('Played with a hint: it does not count towards mastery.')
      : session.takeBacks > 0
        ? t('Played with a take-back: it does not count towards mastery.')
        : session.mistakes > 0
          ? t('Reached after a mistake: it does not count towards mastery.')
          : null
    : null;

  const stageMessage = (() => {
    if (!outcome || !ended) return null;
    if (ended.result === 'failed') return t('Added to the positions to revisit.');
    if (!clean) return assistedNote;
    if (outcome.advancedTo === 1) return `${t('Position solved!')} ${t('Solve it cleanly again in 2 days to confirm it.')}`;
    if (outcome.advancedTo === 2) return `${t('Position confirmed!')} ${t('One more clean solve in a week to master it.')}`;
    if (outcome.advancedTo === 3) return t('Position mastered! Three clean solves over more than a week.');
    if (outcome.next.stage === 3) return t('Already mastered. Practice counted.');
    if (outcome.nextStageAt)
      return t('Practice counted. The next stage opens on {date}.', {
        date: new Date(outcome.nextStageAt).toLocaleDateString(tag, { day: 'numeric', month: 'long' }),
      });
    return null;
  })();

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto max-w-5xl space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-2 hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('All endgames')}
        </button>

        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-fg-3 tabular-nums">
              {t('Position {n} of {total}', { n: positionNumber(position.id), total: POSITIONS.length })} ·{' '}
              {t(FAMILIES.find((f) => f.id === position.family)?.title ?? '')}
            </p>
            <h1 className="font-narrow text-2xl font-bold text-fg">{t(position.title)}</h1>
            <p className="mt-0.5 text-sm font-semibold text-fg-2">
              {goalLabel(t, position)} · {goalText}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {pr && pr.stage > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-win/12 px-2 py-1 text-2xs font-semibold text-win">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {stageLabel(t, pr.stage)}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleMark}
              aria-pressed={!!pr?.marked}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-fg hover:bg-sunken"
            >
              <Bookmark className={`h-3.5 w-3.5 ${pr?.marked ? 'fill-current' : ''}`} aria-hidden="true" />
              {pr?.marked ? t('Remove the mark') : t('Mark for review')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mx-auto max-w-[520px]">
              <ChessBoard
                fitViewport={44}
                fen={mode === 'lesson' ? position.fen : displayFen}
                orientation={orientation}
                lastMove={mode === 'lesson' ? null : lastMove}
                onMove={(m) => play(`${m.from}${m.to}${m.promotion ?? ''}`)}
                interactive={mode === 'drill' && !!session && !thinking && !ended && !mistake && session.heroToMove}
                arrows={arrows}
                circles={mode === 'lesson' ? lessonStep?.squares : undefined}
              />
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            {mode === 'lesson' ? (
              <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-fg-2">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {t('Lesson')}
                </div>
                <p className="text-sm text-fg">{t(position.intro)}</p>
                {lessonStep && (
                  <div className="rounded-lg bg-sunken p-3">
                    <p className="text-2xs font-semibold tabular-nums text-fg-3">
                      {t('Step {n} of {total}', { n: step + 1, total: position.lesson.length })}
                    </p>
                    <p className="mt-1 text-sm text-fg">{t(lessonStep.text)}</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    disabled={step === 0}
                    aria-label={t('Previous step')}
                    className="inline-flex items-center justify-center rounded-lg border border-line px-2.5 py-2 text-fg hover:bg-sunken disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {step < position.lesson.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => s + 1)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken"
                    >
                      {t('Next step')}
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={startDrill}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-on-ink hover:bg-ink-strong"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    {step < position.lesson.length - 1 ? t('Skip to the drill') : t('Start the drill')}
                  </button>
                </div>
              </div>
            ) : (
              session && (
                <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-semibold text-fg" role="status">
                      {thinking ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          {t('Opponent thinking…')}
                        </>
                      ) : ended ? null : (
                        t('Your move')
                      )}
                    </p>
                    {standing && !ended && (
                      <span
                        className={`text-2xs font-semibold ${
                          standing === 'win' ? 'text-win' : standing === 'draw' ? 'text-fg-2' : 'text-loss'
                        }`}
                      >
                        {standing === 'win'
                          ? t('Still winning')
                          : standing === 'draw'
                            ? t('Still a draw')
                            : t('Lost with best play')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-fg-2">{t('Full-strength defence, every mistake explained.')}</p>

                  {position.goal === 'draw' && !ended && (
                    <div>
                      <div className="flex items-center justify-between text-2xs text-fg-2">
                        <span className="inline-flex items-center gap-1">
                          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                          {t('Hold {n} accurate moves to secure the draw.', { n: HOLD_TARGET })}
                        </span>
                        <span className="tabular-nums">
                          {Math.min(session.holdStreak, HOLD_TARGET)}/{HOLD_TARGET}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken">
                        <div
                          className="h-full bg-win"
                          style={{ width: `${(Math.min(session.holdStreak, HOLD_TARGET) / HOLD_TARGET) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {error && (
                    <p role="alert" className="rounded-lg border border-loss/30 bg-loss/8 px-3 py-2 text-xs text-loss">
                      {error}
                    </p>
                  )}

                  {mistake && (
                    <div className="space-y-3 rounded-lg border border-loss/30 bg-loss/8 p-3" role="alert">
                      <p className="flex items-center gap-2 text-sm font-bold text-loss">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        {mistakeText(t, mistake.before, mistake.after).title}
                      </p>
                      <p className="text-xs text-fg">{mistakeText(t, mistake.before, mistake.after).body}</p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setMistake(null)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-on-ink hover:bg-ink-strong"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          {t('Take it back and retry')}
                        </button>
                        <button
                          type="button"
                          onClick={() => play(mistake.uci, true)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken"
                        >
                          {t('Play it out to see why')}
                        </button>
                      </div>
                    </div>
                  )}

                  {hintMoves && !mistake && (
                    <p className="flex items-center gap-2 text-xs text-fg">
                      <Lightbulb className="h-4 w-4 text-win" aria-hidden="true" />
                      {t('The green arrows show the best moves here.')}
                    </p>
                  )}

                  {(session.claimableWin || session.claimableDraw) && !thinking && (
                    <div className="space-y-2 rounded-lg border border-win/30 bg-win/8 p-3">
                      <p className="text-sm font-bold text-win">
                        {session.claimableWin ? t('The win is in the bag') : t('The draw is in the bag')}
                      </p>
                      <p className="text-xs text-fg">
                        {session.claimableWin
                          ? t('Queen or rook against a lone king is a textbook mate. Finish it for practice, or take the win now.')
                          : t('You have shown the technique with accurate defensive moves. Take the draw now, or keep defending for practice.')}
                      </p>
                      <button
                        type="button"
                        onClick={claim}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-on-ink hover:bg-ink-strong"
                      >
                        {session.claimableWin ? t('Take the win') : t('Take the draw')}
                      </button>
                    </div>
                  )}

                  {confirm && (
                    <div className="space-y-2 rounded-lg bg-sunken p-3">
                      <p className="text-xs text-fg">
                        {confirm === 'hint'
                          ? t('With a hint, this run no longer counts towards mastery.')
                          : t('Taking a move back means this run no longer counts towards mastery.')}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={confirm === 'hint' ? doHint : doTakeBack}
                          className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink hover:bg-ink-strong"
                        >
                          {confirm === 'hint' ? t('Show the hint') : t('Take it back')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirm(null)}
                          className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg hover:bg-surface"
                        >
                          {t('Cancel')}
                        </button>
                      </div>
                    </div>
                  )}

                  {ended ? (
                    <div className="space-y-3">
                      <p
                        className={`flex items-center gap-2 text-base font-bold ${success ? 'text-win' : 'text-loss'}`}
                        role="status"
                      >
                        {success ? <Trophy className="h-5 w-5" aria-hidden="true" /> : <Flag className="h-5 w-5" aria-hidden="true" />}
                        {success
                          ? position.goal === 'win'
                            ? t('Converted!')
                            : t('Draw held!')
                          : t('Not this time')}
                      </p>
                      <p className="text-xs text-fg-2">
                        {endReasonLabel(t, ended, session.claimed, position.goal)} ·{' '}
                        {t('{n} moves', { n: session.heroMoveCount })}
                      </p>
                      {stageMessage && <p className="text-sm text-fg">{stageMessage}</p>}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={startDrill}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          {t('Play again')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStep(0);
                            setMode('lesson');
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken"
                        >
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                          {t('Review the lesson')}
                        </button>
                        {onNext && (
                          <button
                            type="button"
                            onClick={onNext}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-on-ink hover:bg-ink-strong"
                          >
                            {t('Next position')}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirm('hint')}
                        disabled={thinking || !!mistake || !session.heroToMove}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken disabled:opacity-50"
                      >
                        <Lightbulb className="h-4 w-4" aria-hidden="true" />
                        {t('Hint')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirm('takeBack')}
                        disabled={thinking || session.moves.length === 0}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken disabled:opacity-50"
                      >
                        <Undo2 className="h-4 w-4" aria-hidden="true" />
                        {t('Take back')}
                      </button>
                      <button
                        type="button"
                        onClick={startDrill}
                        disabled={thinking}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-semibold text-fg hover:bg-sunken disabled:opacity-50"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t('Try again')}
                      </button>
                      <button
                        type="button"
                        onClick={giveUp}
                        disabled={thinking}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-semibold text-loss hover:bg-sunken disabled:opacity-50"
                      >
                        <Flag className="h-4 w-4" aria-hidden="true" />
                        {t('Give up')}
                      </button>
                    </div>
                  )}

                  {session.moves.length > 0 && (
                    <ol className="flex flex-wrap gap-x-2 gap-y-1 font-mono text-xs text-fg-2" aria-label={t('Moves')}>
                      {session.moves.map((m, i) => (
                        <li key={i} className={m.by === 'hero' ? 'text-fg' : ''}>
                          {m.san}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
