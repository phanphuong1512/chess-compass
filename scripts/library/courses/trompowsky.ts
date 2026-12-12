import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_trompowsky",
  "title": "Trompowsky Attack",
  "color": "white",
  "root": [
    "d4",
    "Nf6",
    "Bg5"
  ],
  "description": "Hit the f6-knight on move two and take Black out of the usual Indian structures.",
  "summary": "Against 2...Ne4 the bishop drops to f4 and f3 chases the knight. Against 2...e6 you take the centre with e4. Against 2...c5 and 2...d5 the course follows the master main lines, often with Bxf6 to damage Black's pawns.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "d4 Nf6 Bg5 Ne4": "Bf4",
    "d4 Nf6 Bg5 e6": "e4"
  },
  "ideas": {
    "d4 Nf6 Bg5": "The Trompowsky hits the knight before Black can settle into ...e6 or ...g6. Bxf6 damages Black's pawns; ...Ne4 gets the knight chased.",
    "d4 Nf6 Bg5 Ne4 Bf4": "The bishop steps aside; f3 next chases the knight from e4, and e4 builds a centre.",
    "d4 Nf6 Bg5 e6 e4": "Take the centre. After ...h6 Bxf6 Qxf6, White has a pawn centre and quick development for the bishop pair."
  }
};
export default spec;
