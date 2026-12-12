import type { CourseSpec } from '../types';

const spec: CourseSpec = {
  "id": "course_scotch",
  "title": "Scotch Game and Scotch Gambit",
  "color": "white",
  "root": [
    "e4",
    "e5",
    "Nf3",
    "Nc6",
    "d4"
  ],
  "description": "Open the centre on move three. Two systems in one course: the Scotch Game (4.Nxd4) and the Scotch Gambit (4.Bc4).",
  "summary": "After 3...exd4 the course teaches both recaptures. The Scotch Game takes back with the knight and fights against ...Bc5 and ...Nf6 with Be3, c3 or Nxc6 and e5. The Scotch Gambit develops first and leaves the pawn, aiming at f7 and fast attacks. Each system is its own chapter.",
  "params": {
    "minReach": 0.004,
    "minMoveGames": 10,
    "minGames": 30,
    "maxPly": 20,
    "chapterPly": 12,
    "minChapterLines": 4
  },
  "choices": {
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6": "Nxc6",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5": "Be3"
  },
  "systems": {
    "e4 e5 Nf3 Nc6 d4 exd4": [
      "Nxd4",
      "Bc4"
    ]
  },
  "ideas": {
    "e4 e5 Nf3 Nc6 d4": "The Scotch opens the centre at once. After ...exd4 there is no slow manoeuvring: White's pieces get free squares straight away.",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4": "Scotch Game. White keeps a pawn on e4 against none in the centre. Black hits back with ...Bc5 or ...Nf6.",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6": "The Mieses line: after ...bxc6 e5 chases the knight and White gains space; Black's queen often goes to e7 to pin the e-pawn.",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3": "Support the knight. After ...Qf6, c3 holds d4 and Nc2 or Bc4 follows.",
    "e4 e5 Nf3 Nc6 d4 exd4 Bc4": "Scotch Gambit. Development before material: after ...Nf6, e5 or O-O gives open play; after ...Bc5, c3 offers another pawn."
  }
};
export default spec;
