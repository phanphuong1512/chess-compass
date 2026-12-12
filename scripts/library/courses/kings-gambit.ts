import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_kings_gambit",
  "title": "King's Gambit",
  "color": "white",
  "root": [
    "e4",
    "e5",
    "f4"
  ],
  "description": "The romantic gambit: give the f-pawn, open the f-file and build a big centre with d4.",
  "summary": "After 2...exf4 you play 3.Nf3 to stop ...Qh4+, then aim for d4, Bxf4 and castling. Against ...g5 the h4 lever breaks the chain; against ...d5 you return to open, quick development. The Falkbeer and 2...Bc5 declines are covered too. White's king is airy, so speed matters more than the pawn.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 e5 f4 exf4": "Nf3",
    "e4 e5 f4 exf4 Nf3 g5": "h4",
    "e4 e5 f4 Bc5": "Nf3"
  },
  "ideas": {
    "e4 e5 f4": "Offer the f-pawn to open the f-file and take the centre with d4. White's king is airy, so quick development matters more than the pawn.",
    "e4 e5 f4 exf4 Nf3": "Stop ...Qh4+. White wants d4, Bxf4 and castling, winning the pawn back with a strong centre.",
    "e4 e5 f4 exf4 Nf3 g5 h4": "Hit the pawn chain before ...g4 gains time. After ...g4 Ne5 the knight is strong and Black's kingside pawns are loose.",
    "e4 e5 f4 exf4 Nf3 d5": "The classical counter: Black returns the pawn to free the game. After exd5 Nf6 the play is open and White's lead in the centre counts.",
    "e4 e5 f4 Bc5 Nf3": "King's Gambit Declined: the bishop stops short castling. Nf3 and c3 prepare d4 to block its diagonal."
  }
};
export default spec;
