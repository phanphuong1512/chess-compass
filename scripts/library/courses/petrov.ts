import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_petrov",
  "title": "Petrov's Defence",
  "color": "black",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "Nf6"
  ],
  "description": "Counterattack e4 instead of defending e5: solid, symmetrical and hard to beat.",
  "summary": "Against 3.Nxe5 you first play ...d6, then take on e4 and develop ...d5, ...Bd6 and ...O-O. Against 3.d4 you take on e4 and hold the knight with ...d5. Other third moves are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 e5 Nf3 Nf6 Nxe5": "d6",
    "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3": "Nxe4",
    "e4 e5 Nf3 Nf6 d4": "Nxe4"
  },
  "ideas": {
    "e4 e5 Nf3 Nf6": "The Petrov counterattacks e4 instead of defending e5. Solid and symmetrical: a favourite of players who want safety with chances.",
    "e4 e5 Nf3 Nf6 Nxe5 d6": "Do not take on e4 at once: ...Nxe4 runs into Qe2. First ...d6 chases the knight, then ...Nxe4.",
    "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4": "Material is level. Black develops ...d5, ...Bd6 and ...O-O, keeping the knight on e4 while it is safe.",
    "e4 e5 Nf3 Nf6 d4 Nxe4": "Against 3.d4, take on e4. After Bd3, ...d5 holds the knight and Black develops freely."
  }
};
export default spec;
