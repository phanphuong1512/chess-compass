'use client';

import React, { useState } from 'react';
import { Chess } from 'chess.js';
import { Plus, Check, Search } from 'lucide-react';
import MiniBoard from './MiniBoard';
import { MASTER_COURSES, type LibraryCourse } from '@/lib/chess/libraryCourses';


interface LibraryViewProps {
  onAddCourseToRepertoire: (course: LibraryCourse) => Promise<void>;
}

function diagramFen(course: LibraryCourse): string {
  const chess = new Chess();
  for (const m of course.firstMoves) {
    try {
      chess.move(m.san);
    } catch {
      break;
    }
  }
  return chess.fen();
}

function lastMoveOf(course: LibraryCourse): [string, string] | undefined {
  const m = course.firstMoves[course.firstMoves.length - 1];
  return m ? [m.from, m.to] : undefined;
}

function lineCount(course: LibraryCourse): number {
  return Math.max(1, (course.pgn.match(/\[Event /g) || []).length);
}

export default function LibraryView({ onAddCourseToRepertoire }: LibraryViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterColor, setFilterColor] = useState<'all' | 'white' | 'black'>('all');
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const filteredCourses = MASTER_COURSES.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.moves.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesColor = filterColor === 'all' || c.color === filterColor;
    return matchesSearch && matchesColor;
  });

  const handleClone = async (course: LibraryCourse) => {
    setCloningId(course.id);
    try {
      await onAddCourseToRepertoire(course);
      setAddedIds((prev) => new Set(prev).add(course.id));
    } finally {
      setCloningId(null);
    }
  };

  return (
    <div className="w-full px-4 py-6 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-narrow text-3xl font-bold text-fg">Opening library</h1>
            <p className="mt-1 max-w-xl text-sm text-fg-2">
              Starter repertoires you can copy into your own collection, then edit and train like any other.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-3" aria-hidden="true" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search openings…"
                aria-label="Search openings"
                name="library-search"
                autoComplete="off"
                className="w-48 rounded-lg border border-line-strong bg-surface py-1.5 pl-8 pr-3 text-sm text-fg placeholder:text-fg-3 focus:border-ink"
              />
            </div>
            <div className="flex rounded-lg bg-sunken p-0.5 text-xs" role="group" aria-label="Colour">
              {(['all', 'white', 'black'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={filterColor === c}
                  onClick={() => setFilterColor(c)}
                  className={`rounded-md px-2.5 py-1 font-semibold capitalize transition-colors ${
                    filterColor === c ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Courses Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map((course) => {
            const isAdded = addedIds.has(course.id);
            const isCloning = cloningId === course.id;

            return (
              <article
                key={course.id}
                className="flex flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-ink/50"
              >
                <div className="flex gap-4">
                  <MiniBoard
                    fen={diagramFen(course)}
                    orientation={course.color}
                    lastMove={lastMoveOf(course)}
                    size={104}
                    label={`Position after ${course.moves}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-fg-3">For {course.color === 'white' ? 'White' : 'Black'}</p>
                    <h3 className="mt-0.5 text-base font-semibold leading-snug text-fg">{course.title}</h3>
                    <p className="mt-1 text-sm tabular-nums text-fg-2">{course.moves}</p>
                    <p className="mt-1 text-xs tabular-nums text-fg-3">{lineCount(course)} lines</p>
                  </div>
                </div>
                <p className="mt-3 flex-1 text-xs leading-relaxed text-fg-2">{course.description}</p>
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
                        <span>Added to your repertoires</span>
                      </>
                    ) : isCloning ? (
                      <span>Adding…</span>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Add to my repertoires</span>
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
