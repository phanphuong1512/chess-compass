import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_dutch",
  "title": "Dutch Defence",
  "color": "black",
  "root": [
    "d4",
    "f5"
  ],
  "description": "Fight for e4 with the f-pawn: kingside space and attacking chances. The Leningrad set-up keeps the king safe.",
  "summary": "Against 2.c4 and g3 you play the Leningrad: ...Nf6, ...g6, ...Bg7, ...O-O and ...d6, then ...Qe8 and ...e5. Against the Staunton Gambit 2.e4 you take the pawn. Other second moves are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 f5 c4": "Nf6",
    "d4 f5 c4 Nf6 g3": "g6",
    "d4 f5 Nf3": "Nf6",
    "d4 f5 g3": "Nf6",
    "d4 f5 e4": "fxe4"
  },
  "ideas": {
    "d4 f5": "The Dutch fights for e4 with the f-pawn. Black gets kingside space and attacking chances for a slightly loose king.",
    "d4 f5 c4 Nf6 g3 g6": "The Leningrad: ...Bg7, ...O-O and ...d6, then ...Qe8 and ...e5, or ...c6 and ...Qa5. The g7-bishop keeps the king safe.",
    "d4 f5 e4 fxe4": "Against the Staunton Gambit, take the pawn. After Nc3 Nf6 Bg5, ...Nc6 or ...e6, keeping it or giving it back for development."
  }
};
export default spec;
