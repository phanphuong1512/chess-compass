import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_alapin",
  "title": "Alapin Sicilian",
  "color": "white",
  "root": [
    "e4",
    "c5",
    "c3"
  ],
  "description": "Prepare d4 with c3 so you can recapture with a pawn and keep a full centre. Little theory, clear plans.",
  "summary": "Black must hit the centre at once with 2...d5 or 2...Nf6. After 2...d5 exd5 Qxd5 d4 the queen is exposed and White often gets an isolated pawn with active pieces. After 2...Nf6 e5 Nd5 d4 White has space. Other replies are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 c5 c3 d5": "exd5",
    "e4 c5 c3 d5 exd5 Qxd5": "d4",
    "e4 c5 c3 Nf6": "e5",
    "e4 c5 c3 Nf6 e5 Nd5": "d4"
  },
  "ideas": {
    "e4 c5 c3": "The Alapin prepares d4 so White can recapture with a pawn. Black must hit the centre at once with ...d5 or ...Nf6.",
    "e4 c5 c3 d5 exd5 Qxd5 d4": "The queen on d5 is exposed. Nf3, Be2 and O-O follow; after ...cxd4 cxd4 White has an isolated pawn but active pieces.",
    "e4 c5 c3 Nf6 e5 Nd5 d4": "Gain space with tempo. The d5-knight is well placed, but after ...cxd4 cxd4 White keeps e5 and a firm centre."
  }
};
export default spec;
