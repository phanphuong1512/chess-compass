import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_elephant_gambit",
  "title": "Elephant Gambit",
  "color": "black",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "d5"
  ],
  "allowDubious": true,
  "description": "Hit e4 on move two: open, fast play in exchange for a slightly worse position.",
  "summary": "After 3.exd5 Black chooses ...e4, gaining space with tempo, or ...Bd6, defending e5 and developing. Where masters' games run out, White's replies come from the engine, so you also see the best way to meet the gambit.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 8,
    "minGames": 25,
    "maxPly": 18,
    "chapterPly": 12,
    "minChapterLines": 3,
    "engineReplies": {
      "count": 2,
      "withinCp": 30
    }
  },
  "ideas": {
    "e4 e5 Nf3 d5": "The Elephant Gambit hits e4 at once. Black accepts a slightly worse position for fast, open play.",
    "e4 e5 Nf3 d5 exd5": "The critical answer. Black chooses ...e4, gaining space with tempo, or ...Bd6, defending e5 and developing."
  }
};
export default spec;
