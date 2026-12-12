import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_open_sicilian",
  "title": "Open Sicilian for White",
  "color": "white",
  "root": [
    "e4",
    "c5",
    "Nf3"
  ],
  "description": "Meet the Sicilian head-on with Nf3 and d4: the main lines against the Najdorf, Dragon, Taimanov and Sveshnikov.",
  "summary": "You trade the d-pawn for Black's c-pawn and get a lead in development. Against the Najdorf you play the English Attack, against the Dragon the Yugoslav set-up, and against ...e6 and ...Nc6 systems the main lines masters use. Lines stop where the middlegame plan is clear.",
  "params": {
    "minReach": 0.007,
    "minMoveGames": 15,
    "minGames": 40,
    "maxPly": 20,
    "chapterPly": 14,
    "minChapterLines": 5
  },
  "choices": {
    "e4 c5 Nf3 d6": "d4",
    "e4 c5 Nf3 Nc6": "d4",
    "e4 c5 Nf3 e6": "d4",
    "e4 c5 Nf3 g6": "d4",
    "e4 c5 Nf3 d6 d4 cxd4": "Nxd4",
    "e4 c5 Nf3 Nc6 d4 cxd4": "Nxd4",
    "e4 c5 Nf3 e6 d4 cxd4": "Nxd4",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6": "Nc3",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6": "Be3",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6": "Be3"
  },
  "ideas": {
    "e4 c5 Nf3": "Prepare d4. White trades the d-pawn for Black's c-pawn and gets open lines and a lead in development; Black gets an extra central pawn.",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3": "English Attack against the Najdorf: f3, Qd2, O-O-O and g4-g5. White attacks on the kingside while Black counterattacks on the queenside.",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3": "Against the Dragon, the Yugoslav set-up: f3, Qd2, Bh6 to trade the dragon bishop, and h4-h5 to open the h-file.",
    "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4": "The knight sits on d4. Against ...Nf6, Nc3 brings the Sveshnikov ...e5; against ...e6 or ...g6, Nc3 and Be3 keep things flexible.",
    "e4 c5 Nf3 e6 d4 cxd4 Nxd4": "Against ...e6 systems (Taimanov, Kan, Four Knights) White develops with Nc3 and Be2 or Bd3 and aims at the weak d6-square."
  }
};
export default spec;
