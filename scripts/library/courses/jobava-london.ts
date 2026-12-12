import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_jobava_london",
  "title": "Jobava London",
  "color": "white",
  "root": [
    "d4"
  ],
  "description": "The aggressive London: Nc3 and Bf4 aim at c7 and e5, often with queenside castling and a pawn storm.",
  "summary": "Against 1...d5 and 1...Nf6 the knight goes to c3 before the bishop reaches f4, so Nb5 hitting c7 is a threat from the start. White then chooses e3 and a quiet game, or f3, Qd2, O-O-O and e4 or g4. Other first moves are met the way masters play them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 d5": "Nc3",
    "d4 d5 Nc3 Nf6": "Bf4",
    "d4 Nf6": "Nc3",
    "d4 Nf6 Nc3 d5": "Bf4"
  },
  "ideas": {
    "d4 d5 Nc3": "The Jobava London. The knight blocks the c-pawn, but it eyes b5 and e4 and supports a quick e2-e4.",
    "d4 d5 Nc3 Nf6 Bf4": "Nb5 hitting c7 is the first threat; Black usually answers ...a6, ...e6 with ...Bd6, or ...c5. White follows with e3, or f3, Qd2 and O-O-O.",
    "d4 Nf6 Nc3": "Against 1...Nf6 the same knight move. After ...d5 the bishop goes to f4; after ...g6 or ...e6, e4 builds a classical centre."
  }
};
export default spec;
