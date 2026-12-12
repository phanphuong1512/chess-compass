import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_qga",
  "title": "Queen's Gambit Accepted",
  "color": "black",
  "root": [
    "d4",
    "d5",
    "c4",
    "dxc4"
  ],
  "description": "Take the pawn without trying to keep it: free development and a quick hit at d4.",
  "summary": "Against 3.Nf3 and 3.e3 you play ...Nf6, ...e6 and ...c5, the classical main line. Against 3.e4 you strike with ...e5 at once. White wins the pawn back; your reward is easy development and a clear plan.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 d5 c4 dxc4 Nf3": "Nf6",
    "d4 d5 c4 dxc4 e4": "e5",
    "d4 d5 c4 dxc4 e3": "Nf6",
    "d4 d5 c4 dxc4 Nf3 Nf6 e3": "e6",
    "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4": "c5"
  },
  "ideas": {
    "d4 d5 c4 dxc4": "The QGA takes the pawn without trying to keep it. Black gets free development and hits d4 with ...c5 or ...e5.",
    "d4 d5 c4 dxc4 e4 e5": "Hit the big centre at once: after Nf3, ...exd4 and ...Bb4+; after d5, ...Nf6 and ...Bc5.",
    "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5": "The classical main line: ...a6, ...b5 and ...Bb7, or ...Nc6 and ...cxd4, leaving White an isolated pawn."
  }
};
export default spec;
