import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_grand_prix",
  "title": "Grand Prix Attack",
  "color": "white",
  "root": [
    "e4",
    "c5",
    "Nc3"
  ],
  "description": "Nc3 and f4 against the Sicilian: develop quickly, castle and throw the kingside pawns and the queen at Black's king.",
  "summary": "After 2.Nc3 and 3.f4 White plays Nf3, Bc4 or Bb5, O-O and then Qe1-h4 or f4-f5. Black's best plans are ...g6 with ...Bg7, or ...e6 with ...d5, and the course shows both. Other second moves are met the way masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 c5 Nc3 Nc6": "f4",
    "e4 c5 Nc3 d6": "f4",
    "e4 c5 Nc3 Nc6 f4 g6": "Nf3",
    "e4 c5 Nc3 Nc6 f4 e6": "Nf3",
    "e4 c5 Nc3 Nc6 f4 d6": "Nf3"
  },
  "ideas": {
    "e4 c5 Nc3": "The knight comes out first so f2-f4 stays available. White's aim is a kingside attack, not an open centre.",
    "e4 c5 Nc3 Nc6 f4": "The Grand Prix Attack: Nf3, Bc4 or Bb5, O-O, then Qe1-h4 or the f4-f5 break.",
    "e4 c5 Nc3 Nc6 f4 g6 Nf3": "Against the fianchetto, Bb5 or Bc4, castling, d3 and Qe1-h4. The f5 break opens lines toward Black's king."
  }
};
export default spec;
