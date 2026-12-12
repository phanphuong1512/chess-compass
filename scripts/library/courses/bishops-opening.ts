import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_bishops_opening",
  "title": "Bishop's Opening",
  "color": "white",
  "root": [
    "e4",
    "e5",
    "Bc4"
  ],
  "description": "Bishop out first, f2-f4 kept in reserve and the Petroff avoided. Often transposes to the Italian or the Vienna.",
  "summary": "Against 2...Nf6 you hold e4 with d3 and continue Nf3, c3 and O-O like a slow Italian, or Nc3 and f4 like a Vienna. Against 2...Nc6 and 2...Bc5 the same plans apply. The aim is a sound position you know well, not a forced line.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 e5 Bc4 Nf6": "d3"
  },
  "ideas": {
    "e4 e5 Bc4": "The bishop goes out before the knight, keeping f2-f4 possible and the Petroff off the board.",
    "e4 e5 Bc4 Nf6 d3": "Hold e4 with a pawn. Nf3, c3 and O-O give a slow Italian; Nc3 and f4 give a Vienna-style attack."
  }
};
export default spec;
