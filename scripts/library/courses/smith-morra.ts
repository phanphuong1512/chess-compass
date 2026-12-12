import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_smith_morra",
  "title": "Smith-Morra Gambit",
  "color": "white",
  "root": [
    "e4",
    "c5",
    "d4",
    "cxd4",
    "c3"
  ],
  "description": "Give the d-pawn for open lines and a lead in development. A practical weapon against the Sicilian.",
  "summary": "After 3...dxc3 Nxc3 White develops with Nf3, Bc4, O-O, Qe2 and Rd1, and Black's d-pawn and queen feel the pressure on the open files. If Black declines with ...Nf6 or ...d5, the game turns into an Alapin with White's centre intact.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 c5 d4 cxd4 c3 dxc3": "Nxc3"
  },
  "ideas": {
    "e4 c5 d4 cxd4 c3": "The Smith-Morra offers the d-pawn for quick development and open c- and d-files.",
    "e4 c5 d4 cxd4 c3 dxc3 Nxc3": "Nf3, Bc4, O-O, Qe2 and Rd1 follow. Black's d-pawn and queen on the d-file feel the pressure."
  }
};
export default spec;
