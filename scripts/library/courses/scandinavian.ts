import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_scandinavian",
  "title": "Scandinavian Defence",
  "color": "black",
  "root": [
    "e4",
    "d5"
  ],
  "description": "Hit e4 at once and take back with the queen: a clear, easy structure with little theory.",
  "summary": "After 2.exd5 Qxd5 3.Nc3 the queen goes to a5, pinning the knight. Then ...Nf6, ...c6 and ...Bf5 or ...Bg4 give a Caro-Kann-like position with the queen already out. Other second moves are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 d5 exd5": "Qxd5",
    "e4 d5 exd5 Qxd5 Nc3": "Qa5"
  },
  "ideas": {
    "e4 d5": "The Scandinavian challenges e4 at once. After exd5 Black takes back with the queen, losing a tempo for a clear, easy structure.",
    "e4 d5 exd5 Qxd5 Nc3 Qa5": "The main square: the queen pins the c3-knight and stays out of the way. ...Nf6, ...c6 and ...Bf5 or ...Bg4 follow."
  }
};
export default spec;
