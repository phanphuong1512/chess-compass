import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_e4_e5_black",
  "title": "1.e4 e5 for Black",
  "color": "black",
  "root": [
    "e4",
    "e5"
  ],
  "description": "A complete classical answer to 1.e4: the Closed Spanish, the Giuoco Piano, and replies to the Scotch, Vienna and gambits.",
  "summary": "You play 2...Nc6 against 2.Nf3. Against the Ruy Lopez you choose 3...a6 and the Closed Spanish; against the Italian 3...Bc5; against the Scotch you take and hit e4 with ...Nf6. The Vienna, King's Gambit and other second moves are covered as masters meet them.",
  "params": {
    "minReach": 0.007,
    "minMoveGames": 15,
    "minGames": 40,
    "maxPly": 20,
    "chapterPly": 14,
    "minChapterLines": 5
  },
  "choices": {
    "e4 e5 Nf3": "Nc6",
    "e4 e5 Nf3 Nc6 Bb5": "a6",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4": "Nf6",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O": "Be7",
    "e4 e5 Nf3 Nc6 Bc4": "Bc5",
    "e4 e5 Nf3 Nc6 d4": "exd4",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4": "Nf6",
    "e4 e5 Nc3": "Nf6"
  },
  "ideas": {
    "e4 e5": "1...e5 claims the same central space as White. The aims: quick development, castling, and the ...d5 break whenever it works.",
    "e4 e5 Nf3 Nc6 Bb5 a6": "Ask the bishop at once. Bxc6 gives up the bishop pair; after Ba4 Black keeps ...b5 in reserve.",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7": "The Closed Spanish: ...b5, ...d6 and ...O-O, then ...Na5 and ...c5, or ...Re8 and ...Bf8 to hold e5.",
    "e4 e5 Nf3 Nc6 Bc4 Bc5": "Against the Italian, the bishop mirrors White's. After c3 and d3, ...Nf6, ...d6, ...a6 and ...Ba7 keep it safe from d4 and b4.",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6": "Against the Scotch, take and hit e4 at once; ...Bb4 and ...d5 often follow."
  }
};
export default spec;
