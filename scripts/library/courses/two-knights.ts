import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_two_knights",
  "title": "Two Knights Defence",
  "color": "black",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "Nc6",
    "Bc4",
    "Nf6"
  ],
  "description": "Counterattack e4 instead of copying White's bishop. Sharp, open play where Black must know the Ng5 lines.",
  "summary": "Against 4.Ng5 you block with ...d5 and after exd5 play ...Na5, giving a pawn for time and open lines. Against 4.d4 you take and meet e5 with ...d5. Against the quiet 4.d3 you transpose to a Giuoco Pianissimo with ...Bc5. Each is its own chapter.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5": "d5",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5": "Na5",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 d4": "exd4",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 d3": "Bc5"
  },
  "ideas": {
    "e4 e5 Nf3 Nc6 Bc4 Nf6": "The Two Knights counterattacks e4 at once. It invites Ng5 against f7, and Black must know the answer.",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5": "Block the bishop. After exd5 Black does not take back with the knight, because Nxf7 or d4 is dangerous.",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5": "The main line: hit the bishop, give a pawn and gain time. After Bb5+ c6 dxc6 bxc6 Black has open lines and quick development.",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4": "Take. After e5, ...d5 hits the bishop; after O-O, ...Nxe4 or ...Bc5 lead to open, tactical play.",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5": "Against the quiet d3, a Giuoco Pianissimo: ...d6, ...O-O and ...a6 keep things solid."
  }
};
export default spec;
