import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_rossolimo",
  "title": "Rossolimo Attack",
  "color": "white",
  "root": [
    "e4",
    "c5",
    "Nf3",
    "Nc6",
    "Bb5"
  ],
  "description": "Pin the c6-knight instead of opening the centre: a strategic anti-Sicilian with doubled c-pawns as the target.",
  "summary": "After 3.Bb5 White castles, often gives the bishop for the knight and plays d3, c3 or b3 with a long, positional game. Against ...g6, ...e6 and ...d6 the plans differ slightly, and each is its own chapter.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 c5 Nf3 Nc6 Bb5 g6": "O-O",
    "e4 c5 Nf3 Nc6 Bb5 e6": "O-O"
  },
  "ideas": {
    "e4 c5 Nf3 Nc6 Bb5": "The Rossolimo pins the knight before d4 is needed. White often gives the bishop for the knight to double Black's c-pawns.",
    "e4 c5 Nf3 Nc6 Bb5 g6 O-O": "Castle and keep Bxc6 in reserve. Re1 and c3 prepare d4, hitting the c5-pawn.",
    "e4 c5 Nf3 Nc6 Bb5 e6 O-O": "Castle quickly. Re1 and e5, or Bxc6 with b3 and Bb2, fight for the dark squares."
  }
};
export default spec;
