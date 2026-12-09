'use client';

import React, { useState } from 'react';
import { Chess } from 'chess.js';
import { Plus, Check, Search } from 'lucide-react';
import MiniBoard from './MiniBoard';
import type { ChessColor } from '@/types/chess';

interface LibraryCourse {
  id: string;
  title: string;
  color: ChessColor;
  moves: string;
  variationsCount: number;
  depth: number;
  rating: number;
  author: string;
  gradient: string;
  description: string;
  pgn: string;
  firstMoves: Array<{ from: string; to: string; san: string }>;
}

const MASTER_COURSES: LibraryCourse[] = [
  {
    id: 'course_vienna',
    title: 'Vienna Game: Attack & Gambit',
    color: 'white',
    moves: '1. e4 e5 2. Nc3',
    variationsCount: 28,
    depth: 14,
    rating: 4.9,
    author: 'Grandmaster Compass Academy',
    gradient: '',
    description: 'Dynamic, aggressive opening avoiding dry Italian/Ruy Lopez lines while retaining deadly piece activity.',
    pgn: `[Event "Vienna Gambit Main Line"]
1. e4 e5 2. Nc3 Nf6 3. f4 d5 (3... exf4 4. e5 Qe7 5. Qe2 Ng8 6. Nf3 Nc6) 4. fxe5 Nxe4 5. Nf3 Be7 (5... Bc5 6. d4 Bb4 7. Bd2 c5 8. Bb5+ Nc6) 6. d4 O-O 7. Bd3 Nxc3 8. bxc3 c5 *

[Event "Vienna Falkbeer 2...Nc6"]
1. e4 e5 2. Nc3 Nc6 3. Bc4 Nf6 (3... Bc5 4. Qg4 Qf6 5. Nd5 Qxf2+ 6. Kd1) 4. d3 Bc5 5. f4 d6 6. Nf3 Bg4 7. h3 Bxf3 8. Qxf3 *

[Event "Vienna Copycat 2...Bc5"]
1. e4 e5 2. Nc3 Bc5 3. Nf3 d6 4. Na4 Bb6 5. Nxb6 axb6 6. d4 *`,
    firstMoves: [
      { from: 'e2', to: 'e4', san: 'e4' },
      { from: 'e7', to: 'e5', san: 'e5' },
      { from: 'b1', to: 'c3', san: 'Nc3' },
    ],
  },
  {
    id: 'course_caro_kann',
    title: 'Caro-Kann: Solid as Granite',
    color: 'black',
    moves: '1. e4 c6',
    variationsCount: 42,
    depth: 16,
    rating: 4.9,
    author: 'Grandmaster Compass Academy',
    gradient: '',
    description: 'Impenetrable defense against 1.e4 with clear pawn structures and harmonious piece development.',
    pgn: `[Event "Caro-Kann Advance"]
1. e4 c6 2. d4 d5 3. e5 Bf5 (3... c5 4. dxc5 e6 5. Be3 Nd7) 4. Nf3 (4. h4 h5 5. c4 e6 6. Nc3) e6 5. Be2 c5 6. Be3 Qb6 7. Nc3 Nc6 *

[Event "Caro-Kann Classical & Tartakower"]
1. e4 c6 2. d4 d5 3. Nc3 (3. Nd2 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6) dxe4 4. Nxe4 Bf5 (4... Nf6 5. Nxf6+ exf6 6. c3 Bd6) 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 *

[Event "Caro-Kann Exchange & Panov"]
1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Bd3 (4. c4 Nf6 5. Nc3 Nc6 6. Nf3 Bg4) Nc6 5. c3 Nf6 6. Bf4 Bg4 *

[Event "Caro-Kann Two Knights"]
1. e4 c6 2. Nc3 d5 3. Nf3 Bg4 4. h3 Bxf3 5. Qxf3 e6 *`,
    firstMoves: [
      { from: 'e2', to: 'e4', san: 'e4' },
      { from: 'c7', to: 'c6', san: 'c6' },
      { from: 'd2', to: 'd4', san: 'd4' },
      { from: 'd7', to: 'd5', san: 'd5' },
    ],
  },
  {
    id: 'course_sicilian_classical',
    title: 'Sicilian Defense: Najdorf & Dragon',
    color: 'black',
    moves: '1. e4 c5 2. Nf3 d6',
    variationsCount: 54,
    depth: 18,
    rating: 4.8,
    author: 'Grandmaster Compass Academy',
    gradient: '',
    description: 'The highest-scoring counter-attacking response against 1.e4 with fighting imbalances and sharp play.',
    pgn: `[Event "Sicilian Najdorf 6.Be3 & 6.Bg5"]
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 (6. Bg5 e6 7. f4 Be7 8. Qf3 Qc7) (6. Be2 e5 7. Nb3 Be7) e5 7. Nb3 Be6 8. f3 Be7 9. Qd2 O-O *

[Event "Sicilian Anti-Sicilians"]
1. e4 c5 2. Nf3 (2. c3 Nf6 3. e5 Nd5 4. d4 cxd4) (2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7) d6 3. Bb5+ Bd7 4. Bxd7+ Qxd7 5. O-O Nc6 6. c3 Nf6 *`,
    firstMoves: [
      { from: 'e2', to: 'e4', san: 'e4' },
      { from: 'c7', to: 'c5', san: 'c5' },
      { from: 'g1', to: 'f3', san: 'Nf3' },
      { from: 'd7', to: 'd6', san: 'd6' },
    ],
  },
  {
    id: 'course_kings_indian',
    title: "King's Indian: Mar del Plata Attack",
    color: 'black',
    moves: '1. d4 Nf6 2. c4 g6',
    variationsCount: 38,
    depth: 16,
    rating: 4.9,
    author: 'Grandmaster Compass Academy',
    gradient: '',
    description: 'Legendary kingside pawn storm weapon championed by Kasparov and Fischer against 1.d4.',
    pgn: `[Event "King's Indian Classical Mar del Plata"]
1. d4 Nf6 2. c4 g6 3. Nc3 (3. Nf3 Bg7 4. g3 O-O 5. Bg2 d6 6. O-O Nc6) Bg7 4. e4 d6 5. Nf3 (5. f3 O-O 6. Be3 e5 7. d5 c6) O-O 6. Be2 e5 7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 *`,
    firstMoves: [
      { from: 'd2', to: 'd4', san: 'd4' },
      { from: 'g8', to: 'f6', san: 'Nf6' },
      { from: 'c2', to: 'c4', san: 'c4' },
      { from: 'g7', to: 'g6', san: 'g6' },
    ],
  },
  {
    id: 'course_catalan',
    title: 'The Catalan System: Modern Harmony',
    color: 'white',
    moves: '1. d4 Nf6 2. c4 e6 3. g3',
    variationsCount: 32,
    depth: 15,
    rating: 4.8,
    author: 'Grandmaster Compass Academy',
    gradient: '',
    description: 'Positional boa-constrictor favored by Kramnik and Carlsen, radiating immense pressure along the h1-a8 diagonal.',
    pgn: `[Event "Catalan Open & Closed"]
1. d4 Nf6 (1... d5 2. c4 e6 3. Nf3 Nf6 4. g3 Be7 5. Bg2 O-O 6. O-O) 2. c4 e6 3. g3 d5 4. Bg2 Be7 (4... dxc4 5. Nf3 a6 6. O-O Nc6) (4... Bb4+ 5. Bd2 Be7 6. Nf3 O-O) 5. Nf3 O-O 6. O-O dxc4 7. Qc2 a6 8. a4 Bd7 *`,
    firstMoves: [
      { from: 'd2', to: 'd4', san: 'd4' },
      { from: 'g8', to: 'f6', san: 'Nf6' },
      { from: 'c2', to: 'c4', san: 'c4' },
      { from: 'e7', to: 'e6', san: 'e6' },
      { from: 'g2', to: 'g3', san: 'g3' },
    ],
  },
  {
    id: 'course_english',
    title: 'English Opening: Flexible Architecture',
    color: 'white',
    moves: '1. c4',
    variationsCount: 26,
    depth: 14,
    rating: 4.7,
    author: 'Grandmaster Compass Academy',
    gradient: '',
    description: 'Hypermodern approach controlling the d5 square from the flank with rich transpositional potential.',
    pgn: `[Event "English Opening Complete"]
1. c4 e5 (1... c5 2. Nf3 Nf6 3. Nc3 Nc6 4. g3 d5 5. cxd5 Nxd5 6. Bg2) (1... Nf6 2. Nc3 e6 3. Nf3 Bb4 4. Qc2 O-O) 2. Nc3 Nf6 (2... Nc6 3. g3 g6 4. Bg2 Bg7 5. d3 d6) 3. Nf3 Nc6 4. g3 d5 5. cxd5 Nxd5 6. Bg2 Nb6 7. O-O Be7 *`,
    firstMoves: [
      { from: 'c2', to: 'c4', san: 'c4' },
    ],
  },
];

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
