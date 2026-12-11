'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState } from 'react';
import { Chess } from 'chess.js';
import { Plus, Check, Search } from 'lucide-react';
import MiniBoard from './MiniBoard';
import { MASTER_COURSES, loadCoursePgn, type LibraryCourse } from '@/lib/chess/libraryCourses';
import { courseText, localizeCoursePgn } from '@/lib/chess/library/localize';
import { OTHER_LINES } from '@/lib/chess/chapterTree';


interface LibraryViewProps {
  /** Resolves false when nothing was saved (for example, the visitor is signed out). */
  onAddCourseToRepertoire: (course: LibraryCourse & { pgn: string }) => Promise<boolean | void>;
}

function diagram(course: LibraryCourse): { fen: string; lastMove?: [string, string] } {
  const chess = new Chess();
  let lastMove: [string, string] | undefined;
  for (const san of course.firstMoves) {
    try {
      const m = chess.move(san);
      lastMove = [m.from, m.to];
    } catch {
      break;
    }
  }
  return { fen: chess.fen(), lastMove };
}

export default function LibraryView({ onAddCourseToRepertoire }: LibraryViewProps) {
  const { t, tp, num, locale } = useI18n();
  const COLOR_LABEL = { all: t('All'), white: t('White'), black: t('Black') } as const;
  const [searchTerm, setSearchTerm] = useState('');
  const [filterColor, setFilterColor] = useState<'all' | 'white' | 'black'>('all');
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const [error, setError] = useState<string | null>(null);

  const q = searchTerm.toLowerCase();
  const filteredCourses = MASTER_COURSES.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(q) ||
      courseText(c, locale).description.toLowerCase().includes(q) ||
      c.moves.toLowerCase().includes(q) ||
      c.chapters.some((ch) => ch.name.toLowerCase().includes(q));
    const matchesColor = filterColor === 'all' || c.color === filterColor;
    return matchesSearch && matchesColor;
  });

  const handleClone = async (course: LibraryCourse) => {
    setCloningId(course.id);
    setError(null);
    try {
      const pgn = await loadCoursePgn(course.id);
      // The copy is the user's own repertoire, so its notes are written in the language in use.
      const saved = await onAddCourseToRepertoire({ ...course, ...courseText(course, locale), pgn: localizeCoursePgn(pgn, locale) });
      if (saved !== false) setAddedIds((prev) => new Set(prev).add(course.id));
    } catch {
      setError(t('Could not add {name}. Check your connection and try again.', { name: course.title }));
    } finally {
      setCloningId(null);
    }
  };

  return (
    <div className="w-full px-4 py-6 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-narrow text-3xl font-bold text-fg">{t('Opening library')}</h1>
            <p className="mt-1 max-w-xl text-sm text-fg-2">
              {t('Master-level repertoires built from the Lichess Masters database: every reply masters play often enough is covered, each of your moves is checked by engine, and the key positions explain the plan. Copy one, then edit and train it like your own.')}
            </p>
            <p className="mt-2 text-xs tabular-nums text-fg-3">
              {tp(MASTER_COURSES.length, '{n} course', '{n} courses')} · {tp(MASTER_COURSES.reduce((s, c) => s + c.lines, 0), '{n} line', '{n} lines')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-3" aria-hidden="true" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('Search openings…')}
                aria-label={t('Search openings')}
                name="library-search"
                autoComplete="off"
                className="w-48 rounded-lg border border-line-strong bg-surface py-1.5 pl-8 pr-3 text-sm text-fg placeholder:text-fg-3 focus:border-ink"
              />
            </div>
            <div className="flex rounded-lg bg-sunken p-0.5 text-xs" role="group" aria-label={t('Colour')}>
              {(['all', 'white', 'black'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={filterColor === c}
                  onClick={() => setFilterColor(c)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    filterColor === c ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
                  }`}
                >
                  {COLOR_LABEL[c]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-loss/40 bg-loss/10 px-3 py-2 text-xs text-loss">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map((course) => {
            const isAdded = addedIds.has(course.id);
            const isCloning = cloningId === course.id;
            const { fen, lastMove } = diagram(course);
            const text = courseText(course, locale);
            const stats = [
              { label: t('Lines'), value: num(course.lines) },
              { label: t('Moves to learn'), value: num(course.positions) },
              { label: t('Up to move'), value: String(course.maxDepth) },
              { label: t('Master coverage'), value: `${num(course.coverage)}%` },
            ];
            const shownChapters = course.chapters.slice(0, 5);
            const moreChapters = course.chapters.slice(5);

            return (
              <article
                key={course.id}
                className="flex flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-ink/50"
              >
                <div className="flex gap-4">
                  <MiniBoard fen={fen} orientation={course.color} lastMove={lastMove} size={104} label={t('Position after {moves}', { moves: course.moves })} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-fg-3">{course.color === 'white' ? t('For White') : t('For Black')}</p>
                    <h3 className="mt-0.5 text-base font-semibold leading-snug text-fg">{course.title}</h3>
                    <p className="mt-1 text-sm tabular-nums text-fg-2">{course.moves}</p>
                    <p className="mt-1 text-xs text-fg-3 tabular-nums">
                      {tp(course.masterGames, '{n} master game', '{n} master games')} · {tp(course.ideas, '{n} annotated idea', '{n} annotated ideas')}
                    </p>
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-4 gap-px overflow-hidden rounded-lg border border-line bg-line text-center">
                  {stats.map((st) => (
                    <div key={st.label} className="bg-sunken px-1 py-1.5">
                      <dd className="font-narrow text-base font-bold leading-tight text-fg tabular-nums">{st.value}</dd>
                      <dt className="text-2xs leading-tight text-fg-3">{st.label}</dt>
                    </div>
                  ))}
                </dl>

                <p className="mt-3 text-xs leading-relaxed text-fg-2">{text.description}</p>

                <div className="mt-3 flex-1">
                  <p className="text-2xs font-semibold uppercase tracking-wide text-fg-3">
                    {tp(course.chapters.length, '{n} chapter', '{n} chapters')}
                  </p>
                  <ul className="mt-1 space-y-0.5 text-xs">
                    {shownChapters.map((ch) => (
                      <li key={ch.name} className="flex justify-between gap-2">
                        <span className="truncate text-fg-2">{ch.name === OTHER_LINES ? t(ch.name) : ch.name}</span>
                        <span className="shrink-0 tabular-nums text-fg-3">{ch.lines}</span>
                      </li>
                    ))}
                  </ul>
                  {moreChapters.length > 0 && (
                    <details className="mt-0.5 text-xs">
                      <summary className="cursor-pointer text-ink hover:text-ink-strong">
                        {tp(moreChapters.length, '{n} more chapter', '{n} more chapters')}
                      </summary>
                      <ul className="mt-1 space-y-0.5">
                        {moreChapters.map((ch) => (
                          <li key={ch.name} className="flex justify-between gap-2">
                            <span className="truncate text-fg-2">{ch.name === OTHER_LINES ? t(ch.name) : ch.name}</span>
                            <span className="shrink-0 tabular-nums text-fg-3">{ch.lines}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer text-ink hover:text-ink-strong">{t('What this repertoire aims for')}</summary>
                    <p className="mt-1 leading-relaxed text-fg-2">{text.summary}</p>
                  </details>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    disabled={isAdded || isCloning}
                    onClick={() => handleClone(course)}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                      isAdded
                        ? 'bg-win/10 text-win'
                        : 'border border-line text-fg hover:border-ink hover:bg-ink hover:text-on-ink disabled:opacity-60'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>{t('Added to your repertoires')}</span>
                      </>
                    ) : isCloning ? (
                      <span className="tabular-nums">{tp(course.lines, 'Adding {n} line…', 'Adding {n} lines…')}</span>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>{t('Add to my repertoires')}</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
