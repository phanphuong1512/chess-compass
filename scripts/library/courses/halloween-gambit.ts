import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_halloween_gambit",
  "title": "Halloween Gambit",
  "color": "white",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "Nc6",
    "Nc3",
    "Nf6",
    "Nxe5"
  ],
  "allowDubious": true,
  "description": "A knight for two central pawns: d4 and e5 drive Black's pieces back. Unsound, but a surprise weapon in fast games.",
  "summary": "From the Four Knights, White gives a knight on e5 and chases Black's pieces with d4 and e5. Objectively Black should be better, so the course follows the engine's best defences where masters have no games, and you learn which retreats keep White's attack going.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 8,
    "minGames": 25,
    "maxPly": 18,
    "chapterPly": 12,
    "minChapterLines": 3,
    "engineReplies": {
      "count": 3,
      "withinCp": 90
    }
  },
  "choices": {
    "e4 e5 Nf3 Nc6 Nc3 Nf6 Nxe5 Nxe5": "d4"
  },
  "ideas": {
    "e4 e5 Nf3 Nc6 Nc3 Nf6 Nxe5": "The Halloween Gambit: a knight for a pawn now and a second pawn soon. d4 and e5 will chase both black knights.",
    "e4 e5 Nf3 Nc6 Nc3 Nf6 Nxe5 Nxe5 d4": "The second pawn with tempo. e5 next drives the f6-knight back; White's compensation is space and a lead in development."
  }
};
export default spec;
