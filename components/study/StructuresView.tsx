'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Play } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import {
  STRUCTURES,
  STRUCTURE_SECTIONS,
  gameLabel,
  modelLesson,
  practiceLesson,
  skeletonFen,
  structureById,
} from '@/lib/structures/catalog';
import type { Pair, Part, PawnStructure } from '@/lib/structures/types';
import { markExerciseSolved, parseTacticsProgress, type TacticsProgressMap } from '@/lib/tactics/progress';
import ChessBoard from './ChessBoard';
import GuidedPlay from './GuidedPlay';
import MiniBoard from './MiniBoard';
import NextUpButton from './NextUpButton';
import PageHeader from './PageHeader';

const PROGRESS_KEY = 'cc_structures_progress';
/** The two things to finish in a structure. */
type Stage = 'model' | 'practice';
const STAGES: Stage[] = ['model', 'practice'];

const stagesDone = (progress: TacticsProgressMap, id: string) =>
  STAGES.filter((stage) => progress[id]?.includes(stage)).length;

export default function StructuresView({
  tabs,
  id,
  onOpen,
}: {
  tabs: React.ReactNode;
  /** A structure's id; anything else shows the list. */
  id: string;
  onOpen: (id: string) => void;
}) {
  const [progress, setProgress] = useState<TacticsProgressMap>({});
  useEffect(() => {
    try {
      setProgress(parseTacticsProgress(localStorage.getItem(PROGRESS_KEY)));
    } catch {
      // storage is blocked: start empty
    }
  }, []);

  const structure = structureById(id);
  if (!structure) return <StructureList tabs={tabs} progress={progress} onOpen={onOpen} />;

  const complete = (stage: Stage) => {
    const next = markExerciseSolved(progress, structure.id, stage);
    setProgress(next);
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // storage is blocked: progress lasts for this visit
    }
  };
  return <StructureLesson key={structure.id} structure={structure} onOpen={onOpen} onComplete={complete} />;
}

function StructureList({
  tabs,
  progress,
  onOpen,
}: {
  tabs: React.ReactNode;
  progress: TacticsProgressMap;
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useI18n();
  const tx = (pair: Pair) => pair[locale === 'vi' ? 1 : 0];
  const finished = STRUCTURES.filter((s) => stagesDone(progress, s.id) === STAGES.length).length;
  const open = STRUCTURES.filter((s) => stagesDone(progress, s.id) < STAGES.length);
  const next = open.find((s) => stagesDone(progress, s.id) > 0) ?? open[0];

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto max-w-5xl space-y-6">
        {tabs}
        <PageHeader
          title={t('Pawn structures')}
          note={t('Learn the plans that belong to each pawn formation: see them on the board, play a master game, then find the moves yourself.')}
        >
          {next && <NextUpButton started={open.length < STRUCTURES.length || stagesDone(progress, next.id) > 0} title={tx(next.title)} onClick={() => onOpen(next.id)} />}
        </PageHeader>

        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-ink" style={{ width: `${(finished / STRUCTURES.length) * 100}%` }} />
          </div>
          <p className="shrink-0 text-xs font-semibold tabular-nums text-fg-2">
            {t('{done} / {total} structures', { done: finished, total: STRUCTURES.length })}
          </p>
        </div>

        {STRUCTURE_SECTIONS.map((section, i) => {
          const items = STRUCTURES.filter((s) => s.section === section.id);
          return (
            <section key={section.id} aria-labelledby={`structures-${section.id}`} className="space-y-3">
              <div className="flex items-end justify-between gap-3">
                <h2 id={`structures-${section.id}`} className="text-base font-bold text-fg">
                  <span className="mr-2 tabular-nums text-fg-3">{i + 1}.</span>
                  {tx(section.title)}
                </h2>
                <span className="shrink-0 text-xs tabular-nums text-fg-2">
                  {t('{done} of {total} completed', {
                    done: items.filter((s) => stagesDone(progress, s.id) === STAGES.length).length,
                    total: items.length,
                  })}
                </span>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((s) => {
                  const done = stagesDone(progress, s.id);
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(s.id)}
                        className="flex h-full w-full items-center gap-3 rounded-xl border border-line bg-surface p-3 text-left transition-colors hover:border-line-strong hover:bg-raised"
                      >
                        <MiniBoard fen={skeletonFen(s)} size={80} label={tx(s.title)} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-fg">{tx(s.title)}</span>
                          <span className="mt-0.5 line-clamp-2 text-2xs text-fg-2">{tx(s.from)}</span>
                          {done === STAGES.length ? (
                            <span className="mt-1.5 inline-flex items-center gap-1 rounded bg-win/12 px-1.5 py-0.5 text-2xs font-semibold text-win">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              {t('Done')}
                            </span>
                          ) : (
                            <span className="mt-1.5 block text-2xs font-semibold tabular-nums text-fg-3">
                              {done}/{STAGES.length}
                            </span>
                          )}
                        </span>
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

function StructureLesson({
  structure: s,
  onOpen,
  onComplete,
}: {
  structure: PawnStructure;
  onOpen: (id: string) => void;
  onComplete: (stage: Stage) => void;
}) {
  const { t, locale } = useI18n();
  const tx = (pair: Pair) => pair[locale === 'vi' ? 1 : 0];
  const [mode, setMode] = useState<'plans' | Stage>('plans');
  const [side, setSide] = useState<'white' | 'black'>('white');
  const index = STRUCTURES.indexOf(s);
  const following = STRUCTURES[index + 1];
  const plan = s.plans[side];

  const gameIntro = (part: Part) => (
    <>
      <strong className="block font-semibold">{gameLabel(part)}</strong>
      <span className="text-fg-2">
        {part.at.endsWith('w') ? t('You play White in this game.') : t('You play Black in this game.')}
      </span>
    </>
  );

  return (
    <div className="w-full bg-canvas">
      <div className="mx-auto max-w-5xl space-y-4">
        <button
          type="button"
          onClick={() => onOpen('all')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-2 hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('All structures')}
        </button>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tabular-nums text-fg-3">
              {t('Structure {n} of {total}', { n: index + 1, total: STRUCTURES.length })}
            </p>
            <h1 className="font-narrow text-2xl font-bold text-fg">{tx(s.title)}</h1>
            <p className="mt-0.5 text-sm text-fg-2">{t('Comes from: {openings}', { openings: tx(s.from) })}</p>
          </div>
          <div className="seg-track max-sm:flex max-sm:w-full" role="tablist" aria-label={tx(s.title)}>
            {(
              [
                ['plans', t('Both plans')],
                ['model', t('Model game')],
                ['practice', t('Practice')],
              ] as const
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={mode === tab}
                onClick={() => setMode(tab)}
                className={`seg-tab px-3 py-1.5 text-xs max-sm:flex-1 max-sm:px-1.5 ${mode === tab ? 'seg-tab-active' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {mode === 'plans' ? (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mx-auto max-w-[520px]">
                <ChessBoard
                  fitViewport={44}
                  fen={skeletonFen(s)}
                  orientation={side}
                  interactive={false}
                  arrows={plan.arrows.map((a, i) => ({ from: a.slice(0, 2), to: a.slice(2), color: i === 0 ? 'green' : 'blue' }))}
                  keySquares={plan.keys}
                />
                <p className="mt-2 text-xs text-fg-2">
                  {t('Green arrow: the main idea. Blue arrows: what supports it. Amber squares: the squares to fight for.')}
                </p>
              </div>
            </div>
            <div className="space-y-4 rounded-xl border border-line bg-surface p-4 lg:col-span-5">
              <div className="seg-track flex" role="group" aria-label={t('Whose plans to show')}>
                {(
                  [
                    ['white', t('White’s plans')],
                    ['black', t('Black’s plans')],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={side === value}
                    onClick={() => setSide(value)}
                    className={`seg-tab flex-1 px-3 py-1.5 text-xs ${side === value ? 'seg-tab-active' : ''}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <ol className="space-y-2.5 text-sm text-fg" aria-live="polite">
                {plan.points.map((point, i) => (
                  <li key={point[0]} className="flex gap-2.5">
                    <span className="font-semibold tabular-nums text-fg-3">{i + 1}</span>
                    <span className="min-w-0">{tx(point)}</span>
                  </li>
                ))}
              </ol>
              <div className="space-y-2.5 border-t border-line pt-3 text-sm text-fg-2">
                <p>
                  <strong className="block font-semibold text-fg">{t('Who wants to trade pieces')}</strong>
                  {tx(s.trades)}
                </p>
                <p>
                  <strong className="block font-semibold text-fg">{t('Common mistake')}</strong>
                  {tx(s.mistake)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMode('model')}
                className="btn-primary inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-sm"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {t('Play the model game')}
              </button>
            </div>
          </div>
        ) : mode === 'model' ? (
          <GuidedPlay
            key="model"
            lesson={modelLesson(s)}
            intro={gameIntro(s.model[0])}
            finishLabel={t('Practise it yourself')}
            skipLabel={t('Skip to the practice')}
            onDone={() => onComplete('model')}
            onFinish={() => setMode('practice')}
          />
        ) : (
          <GuidedPlay
            key="practice"
            quiz
            lesson={practiceLesson(s)}
            intro={gameIntro(s.practice[0])}
            finishLabel={following ? t('Next structure') : t('All structures')}
            skipLabel={following ? t('Next structure') : t('All structures')}
            onDone={() => onComplete('practice')}
            onFinish={() => onOpen(following?.id ?? 'all')}
          />
        )}
      </div>
    </div>
  );
}
