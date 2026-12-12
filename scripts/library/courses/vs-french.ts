import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_vs_french",
  "title": "White vs French",
  "color": "white",
  "root": [
    "e4",
    "e6"
  ],
  "description": "The Advance Variation: space on the kingside, a locked centre and Black's light-squared bishop shut in.",
  "summary": "After 2.d4 d5 3.e5 Black attacks the chain with ...c5, ...Nc6, ...Qb6 and ...Nge7-f5. You hold d4 with c3 and Nf3 and pick between solid lines with Be2 and a3-b4, and the active Bd3 set-up. Other second moves are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 e6": "d4",
    "e4 e6 d4 d5": "e5",
    "e4 e6 d4 d5 e5 c5": "c3",
    "e4 e6 d4 d5 e5 c5 c3 Nc6": "Nf3"
  },
  "ideas": {
    "e4 e6 d4 d5 e5": "Advance Variation. White grabs space and cramps Black's kingside; the c8-bishop stays shut in behind e6.",
    "e4 e6 d4 d5 e5 c5 c3": "Hold the base of the chain: c3 protects d4, and Nf3 adds a defender. Black piles up with ...Nc6 and ...Qb6.",
    "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3": "...Qb6 and ...Nge7-f5 all target d4. White answers with Be2, a3 and b4, or with Bd3 and the d4-pawn as bait."
  }
};
export default spec;
