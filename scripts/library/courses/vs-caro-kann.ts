import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_vs_caro_kann",
  "title": "White vs Caro-Kann",
  "color": "white",
  "root": [
    "e4",
    "c6"
  ],
  "description": "The Advance Variation: grab space with e5 and play against Black's light-squared bishop.",
  "summary": "After 2.d4 d5 3.e5 Black chooses between ...Bf5 and an early ...c5. Against ...Bf5 you play the Short system with Nf3, Be2, O-O and c3; against ...c5 you take on c5 and keep the pawn as long as it is safe. Black's second moves other than ...d5 are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 c6": "d4",
    "e4 c6 d4 d5": "e5",
    "e4 c6 d4 d5 e5 Bf5": "Nf3",
    "e4 c6 d4 d5 e5 c5": "dxc5"
  },
  "ideas": {
    "e4 c6 d4 d5 e5": "Advance Variation. White grabs space and keeps the black knight off f6; Black answers ...Bf5 and ...e6, or ...c5 at once.",
    "e4 c6 d4 d5 e5 Bf5 Nf3": "The Short system: Nf3, Be2, O-O and c3 or Nbd2-b3. Quiet, but Black's ...c5 break needs care.",
    "e4 c6 d4 d5 e5 c5 dxc5": "Take on c5. The pawn is hard for Black to win back cleanly, and Nf3, Be3 or Bb5+ help keep it."
  }
};
export default spec;
