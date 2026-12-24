import type { GameId } from './games';

/** Text in both languages: [English, Vietnamese]. */
export type Pair = [string, string];

/** Goal and reason of one move of the learner: [goal en, goal vi, why en, why vi]. */
export type Note = [string, string, string, string];

/** A stretch of a master game the learner plays; one note per move of their side. */
export interface Part {
  game: GameId;
  /** Move number and side it starts with, such as `11w`. */
  at: string;
  scene: Pair;
  notes: Note[];
}

export interface SidePlan {
  /** Drawn on the pawn skeleton as `from+to`; the first is the main idea. */
  arrows: string[];
  keys: string[];
  points: Pair[];
}

export type StructureSectionId = 'queens-pawn' | 'sicilian' | 'indian' | 'locked';

export interface PawnStructure {
  id: string;
  section: StructureSectionId;
  title: Pair;
  /** Openings it comes from. */
  from: Pair;
  white: string;
  black: string;
  plans: { white: SidePlan; black: SidePlan };
  trades: Pair;
  mistake: Pair;
  /** The model game, played move by move. */
  model: Part[];
  /** Another game (or the other side of one), played with the moves hidden. */
  practice: Part[];
  takeaway: Pair;
}
