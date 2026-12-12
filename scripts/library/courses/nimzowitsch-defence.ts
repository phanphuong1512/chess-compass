import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_nimzowitsch_defence",
  "title": "Nimzowitsch Defence",
  "color": "black",
  "root": [
    "e4",
    "Nc6"
  ],
  "description": "1...Nc6 hits d4 and e5 and keeps Black's choices wide: ...d5, ...e5 or ...d6.",
  "summary": "Against 2.d4 you play ...d5; after e5 the bishop goes to f5 and ...e6 and ...f6 hit the chain, like a French with the light bishop outside. Against 2.Nf3 you choose ...d6 and a Pirc-like set-up. Other second moves are covered as masters meet them.",
  "params": {
    "minReach": 0.005,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 Nc6 d4": "d5",
    "e4 Nc6 Nf3": "d6",
    "e4 Nc6 d4 d5 e5": "Bf5"
  },
  "ideas": {
    "e4 Nc6": "1...Nc6 hits d4 and e5 and keeps Black's options wide: ...d5, ...e5 or ...d6.",
    "e4 Nc6 d4 d5": "Hit the centre. After e5, ...Bf5, ...e6 and ...f6 give a French with the light bishop outside the chain.",
    "e4 Nc6 Nf3 d6": "Against 2.Nf3, ...d6 and ...Nf6 with a Pirc-like set-up, or ...e5 to return to open games."
  }
};
export default spec;
