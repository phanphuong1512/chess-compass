import type { PlanKind } from './linePlan';
import { MASTER_COURSES, type LibraryCourse } from './libraryCourses';
import type { OpeningInsightBucket } from './onboardingInsights';
import { tk } from '@/lib/i18n';

/** One move of the welcome screen's short lesson: what the coach says before it, and Black's answer. */
export interface TryStep {
  san: string;
  say: string;
  reply?: string;
}

/** The Italian Game, five moves for White: playable by a visitor before signing in. */
export const TRY_LINE: TryStep[] = [
  { san: 'e4', say: tk('You are White. Push the pawn to e4: it takes the centre and opens the way for the queen and bishop.'), reply: 'e5' },
  { san: 'Nf3', say: tk('Knight to f3. It attacks the pawn on e5 and clears the way to castle.'), reply: 'Nc6' },
  { san: 'Bc4', say: tk('Bishop to c4. It aims at f7, the square only Black’s king protects.'), reply: 'Bc5' },
  { san: 'c3', say: tk('Pawn to c3. It prepares d4, so you can build a big centre.'), reply: 'Nf6' },
  { san: 'd3', say: tk('Black’s knight attacks e4. Protect it with the pawn to d3.') },
];

/** Where White goes from the final position; each arrow is playable there. */
export const TRY_PLAN: { arrows: Array<{ from: string; to: string; kind: PlanKind }>; keySquares: string[] } = {
  arrows: [
    { from: 'e1', to: 'g1', kind: 'plan' },
    { from: 'b1', to: 'd2', kind: 'plan' },
    { from: 'd3', to: 'd4', kind: 'idea' },
  ],
  keySquares: ['d4'],
};

export const TRY_COURSE_ID = 'course_italian';

/** The library course that teaches the player's side of an opening: the longest shared start. */
export function courseForOpening(opening: Pick<OpeningInsightBucket, 'color' | 'sampleMoves'>): LibraryCourse | null {
  const moves = opening.sampleMoves.split(' ').filter(Boolean);
  let best: LibraryCourse | null = null;
  for (const c of MASTER_COURSES) {
    if (c.color !== opening.color || !c.firstMoves.length || c.firstMoves.some((m, i) => moves[i] !== m)) continue;
    if (!best || c.firstMoves.length > best.firstMoves.length) best = c;
  }
  return best;
}
