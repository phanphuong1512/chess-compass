import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_dragon",
  "title": "Sicilian Dragon",
  "color": "black",
  "root": ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6"],
  "description": "...g6 and ...Bg7 aim the bishop down the long diagonal: sharp, opposite-side attacks.",
  "summary": "The bishop on g7 and the half-open c-file are Black's weapons. Against the Yugoslav Attack (Be3, f3, Qd2, O-O-O) you castle and race with ...Rc8, ...Ne5-c4 and the exchange sacrifice on c3. Against quieter set-ups with Be2 or Bc4 you develop normally and play ...d5 when it is safe.",
  "params": { "minReach": 0.004, "minMoveGames": 10, "minGames": 30, "maxPly": 22, "chapterPly": 13, "minChapterLines": 4 },
  "choices": {
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3": "Bg7",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3": "O-O"
  },
  "ideas": {
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6": "The Dragon: the bishop goes to g7, where it presses on d4, c3 and b2 for the rest of the game.",
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O": "Against the Yugoslav Attack White castles long and pushes h4-h5. Black races on the queenside with ...Nc6, ...Bd7, ...Rc8 and ...Ne5."
  }
};
export default spec;
