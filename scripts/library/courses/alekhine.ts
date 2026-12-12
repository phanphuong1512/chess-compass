import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_alekhine",
  "title": "Alekhine Defence",
  "color": "black",
  "root": [
    "e4",
    "Nf6"
  ],
  "description": "Invite White's pawns forward, then attack them: a provocative defence with clear targets.",
  "summary": "After 2.e5 Nd5 3.d4 you hit e5 at once with ...d6. Against the Modern 4.Nf3 you pin with ...Bg4; against the Four Pawns and Exchange lines the course shows how to attack the big centre. Other second moves are covered as masters meet them.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 22,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 Nf6 e5": "Nd5",
    "e4 Nf6 e5 Nd5 d4": "d6",
    "e4 Nf6 e5 Nd5 d4 d6 Nf3": "Bg4"
  },
  "ideas": {
    "e4 Nf6": "The Alekhine invites White's pawns forward so they can be attacked. The knight gets chased, but the e5-pawn becomes a target.",
    "e4 Nf6 e5 Nd5 d4 d6": "Hit e5 at once. If White overextends with c4 and f4 (Four Pawns), ...dxe5, ...Bf5 and ...Nc6 attack the centre.",
    "e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4": "Pin the knight that defends e5. ...e6, ...Be7 and ...Nc6 add pressure while Black stays solid."
  }
};
export default spec;
