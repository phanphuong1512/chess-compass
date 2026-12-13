'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  ListTree,
  Plus,
  Search,
  Send,
  Trophy,
} from 'lucide-react';
import MiniBoard from './MiniBoard';
import { ChessKingIcon } from '@/components/icons/ChessPieceIcons';
import FilterMenu from '@/components/ui/FilterMenu';
import { LEAGUE_PIECE_SVG } from '@/components/icons/leaguePieceSvg';
import { MASTER_COURSES, loadCoursePgn, type LibraryCourse } from '@/lib/chess/libraryCourses';
import { courseText, courseTitle, localizeCoursePgn } from '@/lib/chess/library/localize';
import {
  difficultyLevel,
  difficultyOf,
  filterLibraryCourses,
  librarySections,
  openingGroupOf,
  type CourseDifficulty,
  type LibrarySectionId,
  type OpeningGroup,
} from '@/lib/chess/library/access';
import { OTHER_LINES } from '@/lib/chess/chapterTree';
import { useAuth } from '@/lib/auth/useAuth';
import { findMatchingFamilyRepertoire } from '@/lib/chess/openingFamily';
import type { Repertoire } from '@/types/chess';

interface LibraryViewProps {
  /** The user's repertoires: a course already copied into one is ticked. */
  repertoires?: Array<Pick<Repertoire, 'id' | 'name' | 'color'>>;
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

function courseFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const id = new URLSearchParams(window.location.search).get('course');
  return id && MASTER_COURSES.some((c) => c.id === id) ? id : null;
}

export default function LibraryView({ onAddCourseToRepertoire, repertoires = [] }: LibraryViewProps) {
  const { t, locale } = useI18n();
  const [courseId, setCourseId] = useState<string | null>(null);
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  // The open course lives in the URL (?course=…), so the back button returns to the list.
  useEffect(() => {
    setCourseId(courseFromUrl());
    const sync = () => setCourseId(courseFromUrl());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const openCourse = useCallback((id: string | null) => {
    const url = id ? `/library?course=${encodeURIComponent(id)}` : '/library';
    window.history.pushState(null, '', url);
    setCourseId(id);
    setError(null);
    window.scrollTo({ top: 0 });
  }, []);

  const handleClone = async (course: LibraryCourse) => {
    setCloningId(course.id);
    setError(null);
    try {
      // Every chapter is open; the free plan's line cap is enforced by the server on save.
      const pgn = await loadCoursePgn(course.id);
      const saved = await onAddCourseToRepertoire({ ...course, ...courseText(course, locale), pgn: localizeCoursePgn(pgn, locale) });
      if (saved !== false) setAddedIds((prev) => new Set(prev).add(course.id));
    } catch {
      setError(t('Could not add {name}. Check your connection and try again.', { name: course.title }));
    } finally {
      setCloningId(null);
    }
  };

  const course = courseId ? MASTER_COURSES.find((c) => c.id === courseId) : undefined;
  const imported = useMemo(
    () => new Set(MASTER_COURSES.filter((c) => addedIds.has(c.id) || findMatchingFamilyRepertoire(repertoires as Repertoire[], c.title, c.color)).map((c) => c.id)),
    [repertoires, addedIds]
  );

  return (
    <div className="w-full">
      <div className="mx-auto max-w-6xl">
        {course ? (
          <CourseDetail
            course={course}
            added={addedIds.has(course.id)}
            inRepertoire={imported.has(course.id)}
            cloning={cloningId === course.id}
            error={error}
            onBack={() => openCourse(null)}
            onAdd={() => handleClone(course)}
          />
        ) : (
          <CourseBrowser onOpen={openCourse} imported={imported} />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Browse                                                                                     */
/* ------------------------------------------------------------------------------------------ */

/**
 * One palette for the opening types: coral for open games (attack and speed, warmer than an
 * error red), teal for semi-open (between warm and cool, and apart from the green "success"
 * colour), steel blue for closed (calm, structured), amber for flank openings (clear against the
 * other three). Covers use a deep shade of each hue so white type stays above 5:1; the bright
 * shade marks the dots on dark surfaces, the deep one on light. Board squares are tinted to match.
 */
const COVER: Record<OpeningGroup, { cover: string; light: string; dark: string; dot: string }> = {
  open: { cover: '#b44a33', light: '#f9e4dd', dark: '#e4a593', dot: 'bg-[#b44a33] dark:bg-[#e06c53]' },
  'semi-open': { cover: '#1a6f6a', light: '#ddf2f0', dark: '#7fc6c0', dot: 'bg-[#1a6f6a] dark:bg-[#38b2ac]' },
  closed: { cover: '#2f5aa8', light: '#e2eaf8', dark: '#98b4e6', dot: 'bg-[#2f5aa8] dark:bg-[#5b8def]' },
  flank: { cover: '#8a5d10', light: '#f8eed6', dark: '#e2bf72', dot: 'bg-[#8a5d10] dark:bg-[#e2ad46]' },
};

/** Difficulty as a piece: pawn for beginner, knight for intermediate, queen for advanced. */
const LEVEL_PIECE = { 1: 'pawn', 2: 'knight', 3: 'queen' } as const;

function DifficultyPiece({
  level,
  size = 16,
  fill = 'var(--fg)',
  line = 'var(--canvas)',
}: {
  level: 1 | 2 | 3;
  size?: number;
  fill?: string;
  line?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 45 45"
      aria-hidden="true"
      className="shrink-0"
      style={{ ['--piece-fill' as string]: fill, ['--piece-line' as string]: line }}
      dangerouslySetInnerHTML={{ __html: LEAGUE_PIECE_SVG[LEVEL_PIECE[level]] }}
    />
  );
}

function CourseBrowser({ onOpen, imported }: { onOpen: (id: string) => void; imported: Set<string> }) {
  const { t, tp, locale } = useI18n();
  const [searchTerm, setSearchTerm] = useState('');
  const [side, setSide] = useState<'all' | 'white' | 'black'>('all');
  const [difficulty, setDifficulty] = useState<'all' | CourseDifficulty>('all');
  const [group, setGroup] = useState<'all' | OpeningGroup>('all');

  const SECTION_TITLE: Record<LibrarySectionId, string> = {
    popular: t('Most popular'),
    'white-e4': t('White · 1.e4'),
    'white-other': t('White · 1.d4 and others'),
    'black-e4': t('Black · against 1.e4'),
    'black-other': t('Black · against 1.d4 and others'),
  };

  const hasActiveFilter = side !== 'all' || difficulty !== 'all' || group !== 'all' || searchTerm.trim().length > 0;
  const resetFilters = () => {
    setSide('all');
    setDifficulty('all');
    setGroup('all');
    setSearchTerm('');
  };

  const matches = useMemo(
    () =>
      filterLibraryCourses(
        MASTER_COURSES,
        { side, difficulty, group, query: searchTerm },
        (c) => ({ ...courseText(c, locale), title: courseTitle(c, locale) })
      ),
    [side, difficulty, group, searchTerm, locale]
  );
  const sections = useMemo(() => librarySections(MASTER_COURSES), []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-narrow text-3xl font-bold text-fg">{t('Opening library')}</h1>
          <p className="mt-1 max-w-xl text-sm text-fg-2">
            {t('Master-level repertoires built from the Lichess Masters database. Open a course to see its chapters, then copy it into your repertoire and train it like your own.')}
          </p>
        </div>
        <div className="relative shrink-0 sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('Search openings, e.g. Caro-Kann')}
            aria-label={t('Search openings')}
            name="library-search"
            autoComplete="off"
            className="h-10 w-full rounded-full border border-line bg-surface/80 pl-10 pr-3.5 text-sm text-fg placeholder:text-fg-3 focus:border-ink focus:outline-none"
          />
        </div>
      </div>

      {/* One row: side (used most, so always visible), then quiet level and group menus. */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={t('Filter by side')} className="seg-track flex w-full rounded-full p-1 sm:inline-flex sm:w-auto">
            {([
              { id: 'all' as const, label: t('All') },
              { id: 'white' as const, label: t('Play White') },
              { id: 'black' as const, label: t('Play Black') },
            ]).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={side === item.id}
                onClick={() => setSide(item.id)}
                className={`seg-tab inline-flex h-8 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2.5 text-[13px] sm:flex-none sm:px-4 ${side === item.id ? 'seg-tab-active' : ''}`}
              >
                {item.id !== 'all' && <ChessKingIcon color={item.id} size={18} />}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <FilterMenu
            label={t('Difficulty')}
            allLabel={t('All difficulties')}
            clearLabel={t('Clear filter')}
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { id: 'beginner', label: t('Beginner'), icon: <DifficultyPiece level={1} /> },
              { id: 'intermediate', label: t('Intermediate'), icon: <DifficultyPiece level={2} /> },
              { id: 'advanced', label: t('Advanced'), icon: <DifficultyPiece level={3} /> },
            ]}
          />

          <FilterMenu
            label={t('Structure')}
            allLabel={t('All structures')}
            clearLabel={t('Clear filter')}
            value={group}
            onChange={setGroup}
            options={([
              { id: 'open' as const, label: t('Open games'), hint: '1.e4 e5' },
              { id: 'semi-open' as const, label: t('Semi-open'), hint: '1.e4 …' },
              { id: 'closed' as const, label: t('Closed games'), hint: '1.d4 d5' },
              { id: 'flank' as const, label: t('Flank openings'), hint: '1.c4 / 1.Nf3' },
            ]).map((o) => ({
              ...o,
              icon: <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${COVER[o.id].dot}`} aria-hidden="true" />,
            }))}
          />
        </div>

        <div className="flex h-5 items-center gap-3">
          <p className="text-xs font-bold tabular-nums text-fg-2">
            {tp(matches.length, '{n} course', '{n} courses')}
            {!hasActiveFilter && (
              <span className="font-medium text-fg-3">
                {' '}· {tp(MASTER_COURSES.reduce((s, c) => s + c.lines, 0), '{n} line', '{n} lines')}
              </span>
            )}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-ink transition-colors hover:text-ink-strong"
            >
              {t('Clear filters')}
            </button>
          )}
        </div>
      </div>

      {hasActiveFilter ? (
        matches.length > 0 ? (
          // From sm up, the same tile width as the rows of the unfiltered view, so filtering never resizes the cards.
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,212px)]">
            {matches.map((c) => (
              <CourseTile key={c.id} course={c} imported={imported.has(c.id)} onOpen={onOpen} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong p-8 text-center">
            <p className="text-sm font-medium text-fg-2">
              {searchTerm.trim()
                ? t('No course matches “{q}”.', { q: searchTerm.trim() })
                : t('No courses match these filters.')}
            </p>
            <button type="button" onClick={resetFilters} className="btn-tactile px-4 py-2 text-xs">
              {t('Clear filters')}
            </button>
          </div>
        )
      ) : (
        <div className="space-y-8">
          {sections.map((s) => (
            <CourseRow key={s.id} title={SECTION_TITLE[s.id]} courses={s.courses} imported={imported} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  );
}

function CourseRow({
  title,
  courses,
  imported,
  onOpen,
}: {
  title: string;
  courses: LibraryCourse[];
  imported: Set<string>;
  onOpen: (id: string) => void;
}) {
  const { t } = useI18n();
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const page = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  const arrow = 'flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-surface text-fg-2 transition-colors hover:border-ink hover:text-fg disabled:opacity-35 disabled:hover:border-line-strong disabled:hover:text-fg-2';

  return (
    <section aria-label={title}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-fg">{title}</h2>
        {!(edges.start && edges.end) && (
          <div className="flex gap-1.5">
            <button type="button" className={arrow} disabled={edges.start} onClick={() => page(-1)} aria-label={t('Previous')}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className={arrow} disabled={edges.end} onClick={() => page(1)} aria-label={t('Next')}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div
        ref={scroller}
        onScroll={measure}
        className="-mx-1 -mt-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pt-2 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {courses.map((c) => (
          <div key={c.id} className="w-[172px] shrink-0 snap-start sm:w-[212px]">
            <CourseTile course={c} imported={imported.has(c.id)} onOpen={onOpen} />
          </div>
        ))}
      </div>
    </section>
  );
}

function SideBadge({ color }: { color: 'white' | 'black' }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-1.5 py-0.5 text-2xs font-semibold text-fg-2">
      <ChessKingIcon color={color} size={14} />
      {color === 'white' ? t('White') : t('Black')}
    </span>
  );
}

const LEVEL_LABEL = { 1: tk('Beginner'), 2: tk('Intermediate'), 3: tk('Advanced') } as const;
const GROUP_LABEL: Record<OpeningGroup, string> = {
  open: tk('Open games'),
  'semi-open': tk('Semi-open'),
  closed: tk('Closed games'),
  flank: tk('Flank openings'),
};

/**
 * A course as a closed book seen from the front: page edges showing at the right and bottom, the
 * title printed on the cover, the opening as a framed plate, the first moves and a difficulty
 * emblem at the foot. A green ribbon marks a course already in the user's repertoires.
 */
function CourseTile({ course, imported, onOpen }: { course: LibraryCourse; imported: boolean; onOpen: (id: string) => void }) {
  const { t, tp, locale } = useI18n();
  const { fen, lastMove } = useMemo(() => diagram(course), [course]);
  const level = difficultyLevel(difficultyOf(course));
  const group = openingGroupOf(course);
  const c = COVER[group];

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative pb-[5px] pr-[5px] transition-transform duration-75 ease-out group-focus-within:-translate-y-1 group-hover:-translate-y-1">
        {/* Page block behind the cover. */}
        <span
          className="absolute bottom-0 left-2 right-0 top-2 rounded-[3px_9px_9px_3px] shadow-[0_8px_16px_-10px_rgba(0,0,0,0.6)]"
          style={{ background: 'repeating-linear-gradient(135deg, #f3eddf 0 2px, #ddd3bd 2px 3px)' }}
          aria-hidden="true"
        />
        <div
          className="relative flex flex-col rounded-[3px_9px_9px_3px] p-3 text-white shadow-[inset_7px_0_0_-4px_rgba(0,0,0,0.22)]"
          style={{ backgroundColor: c.cover, ['--board-light' as string]: c.light, ['--board-dark' as string]: c.dark }}
        >
          {imported && (
            <span
              className="absolute -top-1 right-4 h-8 w-3.5 bg-win shadow-sm [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)]"
              title={t('In your repertoires')}
              aria-label={t('In your repertoires')}
              role="img"
            />
          )}
          <p className="pr-6 text-[10px] font-bold uppercase tracking-[0.14em] text-white/80">{t(GROUP_LABEL[group])}</p>
          <h3
            className="mt-1 h-[2.5em] overflow-hidden pr-2 font-narrow text-[17px] font-bold leading-tight"
            title={courseTitle(course, locale)}
          >
            <button
              type="button"
              onClick={() => onOpen(course.id)}
              className="line-clamp-2 text-left after:absolute after:inset-0 after:rounded-[9px] focus-visible:outline-none group-focus-within:underline"
            >
              {courseTitle(course, locale)}
            </button>
          </h3>
          <div className="pointer-events-none mt-2.5 rounded-[4px] bg-white/10 p-[3px] ring-1 ring-white/35">
            <MiniBoard fluid fen={fen} orientation={course.color} lastMove={lastMove} size={176} label={t('Position after {moves}', { moves: course.moves })} />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[11px] text-white/85">{course.moves}</span>
            <span title={t(LEVEL_LABEL[level])}>
              <DifficultyPiece level={level} size={20} fill="#ffffff" line={c.cover} />
            </span>
          </div>
        </div>
      </div>

      <div className="mt-2 px-0.5 text-xs">
        <p className="flex items-center gap-1.5 font-semibold text-fg-2">
          <ChessKingIcon color={course.color} size={14} />
          {course.color === 'white' ? t('White') : t('Black')}
          <span className="text-fg-3" aria-hidden="true">·</span>
          {t(LEVEL_LABEL[level])}
        </p>
        <p className="mt-0.5 tabular-nums text-fg-3">
          {tp(course.chapters.length, '{n} chapter', '{n} chapters')} · {tp(course.lines, '{n} line', '{n} lines')}
        </p>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Detail                                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Tab = 'about' | 'chapters' | 'feedback';

function CourseDetail({
  course,
  added,
  inRepertoire,
  cloning,
  error,
  onBack,
  onAdd,
}: {
  course: LibraryCourse;
  added: boolean;
  inRepertoire: boolean;
  cloning: boolean;
  error: string | null;
  onBack: () => void;
  onAdd: () => void;
}) {
  const { t, tp, num, locale } = useI18n();
  const [tab, setTab] = useState<Tab>('chapters');
  const { fen, lastMove } = useMemo(() => diagram(course), [course]);
  const text = courseText(course, locale);
  const chapters = course.chapters.map((ch, i) => ({ ...ch, index: i + 1 }));
  const copyLines = course.lines;

  const stats = [
    { Icon: Layers, label: t('Chapters'), value: num(course.chapters.length) },
    { Icon: ListTree, label: t('Variations'), value: num(course.lines) },
    { Icon: Trophy, label: t('Master games'), value: num(course.masterGames) },
  ];

  const TABS: Array<{ id: Tab; label: string }> = [
    { id: 'about', label: t('About') },
    { id: 'chapters', label: t('Chapters') },
    { id: 'feedback', label: t('Feedback') },
  ];

  return (
    <div className="space-y-6">
      <nav aria-label={t('Breadcrumb')} className="flex items-center gap-1.5 text-sm">
        <button type="button" onClick={onBack} className="text-fg-2 transition-colors hover:text-fg">
          {t('Library')}
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-fg-3" aria-hidden="true" />
        <span className="truncate font-semibold text-fg">{courseTitle(course, locale)}</span>
      </nav>

      <header className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:p-6">
        <div className="mx-auto w-full max-w-[240px] shrink-0 overflow-hidden rounded-xl bg-sunken sm:mx-0 [&>*]:!h-auto [&>*]:!w-full [&>*]:aspect-square">
          <MiniBoard fen={fen} orientation={course.color} lastMove={lastMove} size={240} label={t('Position after {moves}', { moves: course.moves })} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <SideBadge color={course.color} />
            <span className="text-xs tabular-nums text-fg-3">{course.moves}</span>
          </div>
          <h1 className="mt-2 font-narrow text-3xl font-bold leading-tight text-fg">{courseTitle(course, locale)}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-2">{text.description}</p>

          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            {stats.map(({ Icon, label, value }) => (
              <div key={label} className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-fg-3" aria-hidden="true" />
                <dd className="text-sm font-semibold tabular-nums text-fg">{value}</dd>
                <dt className="text-sm text-fg-3">{label}</dt>
              </div>
            ))}
          </dl>

          <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
            {(added || inRepertoire) && !cloning ? (
              <>
                <span className="inline-flex items-center gap-2 rounded-lg bg-win px-4 py-2 text-sm font-semibold text-surface">
                  <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  {t('In your repertoires')}
                </span>
                {!added && (
                  // Merging is idempotent: this only adds lines the repertoire does not have yet.
                  <button type="button" onClick={onAdd} className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-3 py-2 text-xs font-semibold text-fg-2 transition-colors hover:border-ink hover:text-fg">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('Add the missing lines')}
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                disabled={cloning}
                onClick={onAdd}
                className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:opacity-60"
              >
                {cloning ? (
                  <span className="tabular-nums">{tp(copyLines, 'Adding {n} line…', 'Adding {n} lines…')}</span>
                ) : (
                  <>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {t('Add to my repertoires')}
                  </>
                )}
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="mt-2 rounded-lg border border-loss/40 bg-loss/10 px-3 py-2 text-xs text-loss">
              {error}
            </p>
          )}
        </div>
      </header>

      <div>
        <div role="tablist" aria-label={course.title} className="flex gap-1 border-b border-line">
          {TABS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={tab === x.id}
              onClick={() => setTab(x.id)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                tab === x.id ? 'border-ink text-fg' : 'border-transparent text-fg-3 hover:text-fg'
              }`}
            >
              {x.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="pt-5">
          {tab === 'about' && (
            <div className="max-w-3xl space-y-4 text-sm leading-relaxed text-fg-2">
              <section>
                <h2 className="mb-1 text-sm font-semibold text-fg">{t('What this repertoire aims for')}</h2>
                <p>{text.summary}</p>
              </section>
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line text-center sm:grid-cols-4">
                {[
                  { label: t('Lines'), value: num(course.lines) },
                  { label: t('Moves to learn'), value: num(course.positions) },
                  { label: t('Up to move'), value: String(course.maxDepth) },
                  { label: t('Master coverage'), value: `${num(course.coverage)}%` },
                ].map((st) => (
                  <div key={st.label} className="bg-surface px-2 py-3">
                    <dd className="font-narrow text-xl font-bold text-fg tabular-nums">{st.value}</dd>
                    <dt className="text-xs text-fg-3">{st.label}</dt>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-fg-3 tabular-nums">
                {tp(course.ideas, '{n} annotated idea', '{n} annotated ideas')} · {tp(course.masterGames, '{n} master game', '{n} master games')}
              </p>
            </div>
          )}

          {tab === 'chapters' && (
            <ol className="overflow-hidden rounded-xl border border-line bg-surface">
              {chapters.map((ch) => {
                return (
                  <li key={ch.name} className="flex items-center gap-4 border-b border-line px-4 py-3 last:border-b-0">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink/10 text-sm font-semibold tabular-nums text-ink"
                    >
                      {ch.index}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-fg">
                        {ch.name === OTHER_LINES ? t(ch.name) : ch.name}
                      </p>
                      <p className="text-xs text-fg-3 tabular-nums">{tp(ch.lines, '{n} variation', '{n} variations')}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {tab === 'feedback' && <CourseFeedback courseId={course.id} title={course.title} />}
        </div>
      </div>
    </div>
  );
}

function CourseFeedback({ courseId, title }: { courseId: string; title: string }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const trimmed = message.trim();

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trimmed.length < 10) return;
    setState('sending');
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: 'other', message: `[${title}] ${trimmed}`, page: `/library?course=${courseId}` }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (!res.ok || !body?.success) throw new Error(body?.error || 'Could not send feedback.');
      setState('sent');
      setMessage('');
    } catch (err) {
      setError(t(err instanceof Error ? err.message : 'Could not send feedback.'));
      setState('idle');
    }
  };

  if (state === 'sent') {
    return (
      <p className="flex max-w-2xl items-center gap-2 rounded-xl border border-win/30 bg-win/10 px-4 py-3 text-sm text-win">
        <Check className="h-4 w-4" aria-hidden="true" />
        {t('Thanks, your feedback on this course was sent.')}
      </p>
    );
  }

  return (
    <form onSubmit={send} className="max-w-2xl space-y-3">
      <h2 className="text-sm font-semibold text-fg">{t('How can we make this course better?')}</h2>
      <p className="text-sm text-fg-2">{t('A missing line, a move you disagree with, a chapter you want: tell us.')}</p>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={4}
        maxLength={2000}
        disabled={!user}
        placeholder={user ? t('Your feedback on {name}…', { name: title }) : t('Sign in to send feedback.')}
        aria-label={t('Your feedback')}
        className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-3 focus:border-ink disabled:opacity-60"
      />
      {error && (
        <p role="alert" className="text-xs text-loss">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!user || trimmed.length < 10 || state === 'sending'}
        className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:opacity-50"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        {state === 'sending' ? t('Sending…') : t('Send feedback')}
      </button>
    </form>
  );
}
