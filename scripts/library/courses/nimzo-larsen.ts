import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_nimzo_larsen",
  "title": "Nimzo-Larsen Attack",
  "color": "white",
  "root": [
    "b3"
  ],
  "description": "1.b3 and Bb2: control e5 from the long diagonal and choose the centre later.",
  "summary": "The bishop goes to b2 at once. Against 1...e5 it hits the e5-pawn and White adds e3, Bb5 and Nf3. Against 1...d5 and 1...Nf6 White plays e3, Nf3 and c4: a reversed Queen's Indian with an extra tempo.",
  "params": {
    "minReach": 0.006,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "b3 e5": "Bb2",
    "b3 d5": "Bb2",
    "b3 Nf6": "Bb2"
  },
  "ideas": {
    "b3": "1.b3 prepares Bb2: the bishop controls the long diagonal and e5 in particular.",
    "b3 e5 Bb2": "The bishop hits e5 at once. After ...Nc6, e3, Bb5 and Nf3 or Ne2 keep the pressure.",
    "b3 d5 Bb2": "Against ...d5, Nf3, e3 and c4: a reversed Queen's Indian with an extra tempo."
  }
};
export default spec;
