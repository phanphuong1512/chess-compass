import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_modern",
  "title": "Modern Defence",
  "color": "black",
  "root": [
    "e4",
    "g6"
  ],
  "description": "Bishop to g7 before any knight comes out: the most flexible answer to 1.e4.",
  "summary": "After 2.d4 Bg7 3.Nc3 d6 Black keeps every structure open: ...a6 and ...b5, ...c6 and ...d5, or ...e5. White may take a big centre; your plan is to undermine it. Other second moves are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 g6 d4": "Bg7",
    "e4 g6 d4 Bg7 Nc3": "d6"
  },
  "ideas": {
    "e4 g6": "The Modern: the bishop goes to g7 before any knight comes out. Black keeps every structure open.",
    "e4 g6 d4 Bg7": "The bishop hits d4 at once. White may take a big centre; Black's plan is to undermine it with ...c5 or ...e5.",
    "e4 g6 d4 Bg7 Nc3 d6": "Flexible: ...a6 and ...b5, or ...c6 and ...d5. Black waits to see where White's pieces go."
  }
};
export default spec;
