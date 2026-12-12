import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_budapest",
  "title": "Budapest Gambit",
  "color": "black",
  "root": [
    "d4",
    "Nf6",
    "c4",
    "e5"
  ],
  "description": "Give a pawn to fight 1.d4 with open lines; Black usually wins it back with ...Ng4 and ...Nc6.",
  "summary": "After 3.dxe5 Ng4 you pile up on e5 with ...Nc6, ...Bb4+ and ...Qe7. Against 4.Bf4 and 4.Nf3 the pawn usually falls; against 4.e4 you take with the knight and keep it strong on e5.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 Nf6 c4 e5 dxe5": "Ng4",
    "d4 Nf6 c4 e5 dxe5 Ng4 Bf4": "Nc6",
    "d4 Nf6 c4 e5 dxe5 Ng4 Nf3": "Nc6",
    "d4 Nf6 c4 e5 dxe5 Ng4 e4": "Nxe5"
  },
  "ideas": {
    "d4 Nf6 c4 e5": "The Budapest gives a pawn to fight 1.d4 with open lines. Black usually wins it back with ...Ng4, ...Nc6 and ...Bb4+.",
    "d4 Nf6 c4 e5 dxe5 Ng4": "The knight attacks e5; ...Nc6 and ...Qe7 add to it. White can defend for a while, but the pawn usually falls.",
    "d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6": "Pile up on e5: ...Bb4+ and ...Qe7 follow, and Black gets the pawn back with active pieces.",
    "d4 Nf6 c4 e5 dxe5 Ng4 e4 Nxe5": "Take the pawn. White has a big centre, but the e5-knight is strong and ...Bc5 or ...Ng6 keep it active."
  }
};
export default spec;
