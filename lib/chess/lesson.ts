import { englishT, plural, tk, type Translator } from '@/lib/i18n';
import type { FSRSCard, MoveAnnotation, NAGSymbol } from '@/types/chess';
import { isCardDueForReview, scheduleReview } from '@/lib/fsrs/scheduler';
import type { SrsSettings } from '@/types/chess';
import { fenToNodeId } from './dag';
import { trackOpenings, transpositionNotes } from './openingPath';
import type { LineMove, RepertoireLine } from './repertoireTree';

/*
 * A guided lesson over repertoire lines.
 *
 * learn     — every move of yours comes with an arrow and the idea behind it; the opponent's
 *             replies are played for you. New moves get their first SRS grade.
 * review    — no arrows. A wrong move is graded Again and the move comes back at the end of
 *             the line until you play it; finishing the line completes the review.
 * overstudy — like review, without touching the SRS schedule.
 */

export type LessonMode = 'learn' | 'review' | 'overstudy';

export interface LessonStep {
  move: LineMove;
  /** Played by the learner (true) or auto-played for the opponent. */
  ours: boolean;
  /** Text shown in the coach feed when this move is reached. */
  note: string | null;
  /** Opening name, when this move enters a newly named opening. */
  opening: string | null;
  /** Another opening whose position this move reaches by transposition; the line keeps its own name. */
  transposition: string | null;
  nag: NAGSymbol | null;
}

export type AnnotationLookup = (fromFen: string, san: string) => MoveAnnotation | undefined;

const NAG_TEXT: Partial<Record<NAGSymbol, string>> = {
  '?': tk('A mistake: the engine shows it loses ground. Make it pay.'),
  '?!': tk('Dubious: the engine prefers another move here.'),
  '??': tk('A blunder.'),
  '!': tk('A strong move.'),
  '!!': tk('A brilliant move.'),
  '!?': tk('An interesting try.'),
};

export function nagNote(nag: NAGSymbol | null | undefined, t: Translator = englishT): string | null {
  const key = nag ? NAG_TEXT[nag] : undefined;
  return key ? t(key) : null;
}

export function buildLessonSteps(
  line: RepertoireLine,
  color: 'white' | 'black',
  annotationFor: AnnotationLookup
): LessonStep[] {
  // Announce each opening name once, when the line first enters it.
  const seen = new Set<string>();
  const tracked = trackOpenings(line.moves);
  const transposes = transpositionNotes(line.moves);
  return line.moves.map((move, i) => {
    const ann = annotationFor(move.fromFen, move.san);
    const o = tracked[i];
    const opening = o && !seen.has(o.name) ? o.name : null;
    if (o) seen.add(o.name);
    const nag = (ann?.nag as NAGSymbol | undefined) ?? null;
    return {
      move,
      ours: move.isWhite === (color === 'white'),
      note: ann?.comment?.trim() || null,
      opening,
      transposition: transposes[i],
      nag,
    };
  });
}

/** Numbered SAN of the move at `ply` (plies played before it): "3.d4" or "3...cxd4". */
export function moveLabel(san: string, ply: number): string {
  const n = Math.floor(ply / 2) + 1;
  return ply % 2 === 0 ? `${n}.${san}` : `${n}...${san}`;
}

/** The opening message of a lesson. */
export function introMessage(
  mode: LessonMode,
  title: string,
  color: 'white' | 'black',
  lines: number,
  t: Translator = englishT
): string {
  if (mode === 'learn') {
    return color === 'white'
      ? t("Let's learn {title}. You play White. Follow the arrow for each of your moves; the opponent's replies are played for you, with the idea behind every key move.", { title })
      : t("Let's learn {title}. You play Black. Follow the arrow for each of your moves; the opponent's replies are played for you, with the idea behind every key move.", { title });
  }
  if (mode === 'review') {
    return plural(t, lines, 'Review: {n} line of {title}. Play your prepared moves without arrows. Anything you miss comes back at the end of the line.', 'Review: {n} lines of {title}. Play your prepared moves without arrows. Anything you miss comes back at the end of the line.', { title });
  }
  return t('Practice {title} at your own pace. Your schedule is not changed.', { title });
}

/** Card state used to decide whether a move needs grading in this session. */
export function cardNeeds(card: FSRSCard | undefined, now: number): 'new' | 'due' | 'known' {
  if (!card || card.reps === 0 || card.state === 'new') return 'new';
  return isCardDueForReview(card, now) ? 'due' : 'known';
}

/**
 * SRS rating for one of your moves, or null to leave the card alone.
 * Wrong first try = Again (1) in learn and review. Correct with a hint = Hard (2).
 * Correct first try = Good (3), but only for cards this session should schedule: new
 * cards in learn mode, due or new cards in review. Overstudy never grades.
 */
export function ratingFor(
  mode: LessonMode,
  need: 'new' | 'due' | 'known',
  result: { wrong: boolean; hinted: boolean }
): 1 | 2 | 3 | null {
  if (mode === 'overstudy') return null;
  if (result.wrong) return 1;
  if (mode === 'learn') return need === 'new' ? 3 : null;
  if (need === 'known') return null;
  return result.hinted ? 2 : 3;
}

/**
 * Mode whose rules grade a move. Learn shows each line with arrows first (not graded), then
 * asks it again at once from memory, graded like a review of the new moves.
 */
export function gradingMode(mode: LessonMode): LessonMode {
  return mode === 'learn' ? 'review' : mode;
}

/**
 * Graduates a missed card once the learner replays and fixes it in the end-of-line retry pass,
 * so completing the line schedules the next review (1d on the step ladder) instead of leaving
 * the card immediately due again. Returns the card only: the miss was already logged as Again, and
 * a second log for the same move would earn more XP for a mistake than for a correct first try.
 */
export function graduateAfterRetry(
  card: FSRSCard,
  settings?: SrsSettings,
  nowTs?: number
): FSRSCard | null {
  if (card.state !== 'learning' && card.state !== 'relearning') return null;
  const next = scheduleReview(card, 2, settings, nowTs).card;
  if (next.scheduledDays >= 1) return next;
  const now = nowTs ?? Date.now();
  return { ...next, state: 'review', scheduledDays: 1, dueDate: Math.max(next.dueDate, now + 24 * 60 * 60 * 1000) };
}

export function lineKey(line: RepertoireLine): string {
  return line.moves.map((m) => m.san).join(' ');
}

/**
 * Restricts `base` to the requested lines. Prefer `lineKeys` (exact move sequences) over
 * `nodeIds` because transposing lines in a DAG can share a `leafNodeId` across chapters.
 */
export function filterLessonLines(
  base: RepertoireLine[],
  opts: { lineKeys?: string[] | null; nodeIds?: string[] | null }
): RepertoireLine[] {
  if (opts.lineKeys?.length) {
    const keys = new Set(opts.lineKeys);
    return base.filter((l) => keys.has(lineKey(l)));
  }
  if (opts.nodeIds?.length) {
    const set = new Set(opts.nodeIds);
    const leaves = base.filter((l) => set.has(l.leafNodeId));
    const through = leaves.length ? leaves : base.filter((l) => l.nodeIds.some((id) => set.has(id)));
    if (through.length) return through;
  }
  return base;
}

/** Lines for a session, most relevant first. Empty when nothing fits the mode. */
export function pickLessonLines(
  lines: RepertoireLine[],
  mode: LessonMode,
  color: 'white' | 'black',
  cards: Map<string, FSRSCard>,
  now: number = Date.now()
): RepertoireLine[] {
  const scored = lines.map((line, idx) => {
    let fresh = 0;
    let due = 0;
    for (const m of line.moves) {
      if (m.isWhite !== (color === 'white')) continue;
      const need = cardNeeds(cards.get(fenToNodeId(m.toFen)), now);
      if (need === 'new') fresh++;
      else if (need === 'due') due++;
    }
    return { line, idx, fresh, due };
  });
  if (mode === 'learn') {
    return scored
      .filter((s) => s.fresh > 0)
      .sort((a, b) => a.idx - b.idx)
      .map((s) => s.line);
  }
  if (mode === 'review') {
    return scored
      .filter((s) => s.due > 0)
      .sort((a, b) => b.due - a.due || a.idx - b.idx)
      .map((s) => s.line);
  }
  return scored.map((s) => s.line);
}
