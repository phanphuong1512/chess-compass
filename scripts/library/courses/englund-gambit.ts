import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_englund_gambit",
  "title": "Englund Gambit",
  "color": "black",
  "root": [
    "d4",
    "e5"
  ],
  "allowDubious": true,
  "description": "A trap-laden pawn sacrifice against 1.d4. Objectively bad, but dangerous for the unprepared.",
  "summary": "After 2.dxe5 Nc6 3.Nf3 Qe7 Black sets the ...Qb4+ trap against Bf4. White's correct defences come from the engine where masters have no games, so you learn both the traps and how much Black risks.",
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
  "choices": {
    "d4 e5 dxe5": "Nc6",
    "d4 e5 dxe5 Nc6 Nf3": "Qe7"
  },
  "ideas": {
    "d4 e5": "The Englund Gambit gives a pawn for traps. Objectively bad, but White can fall into ...Qe7, ...Qb4+ and ...Qxb2 tricks.",
    "d4 e5 dxe5 Nc6 Nf3 Qe7": "The main trap: after Bf4? Qb4+ hits b2 and f4 at once. White should defend with Qd5 or Nc3."
  }
};
export default spec;
