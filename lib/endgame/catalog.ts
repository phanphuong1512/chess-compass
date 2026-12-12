/**
 * Endgame curriculum: families of positions, each a drill with a goal (win or hold the
 * draw) against perfect tablebase defence, and a short lesson shown first.
 *
 * Every text is an English i18n key (see lib/i18n/vi.ts). Every position has at most
 * seven pieces so the Lichess tablebase can judge it; `scripts/endgame/verify.ts`
 * checks that each start position has the stated result and that every move named
 * in a lesson keeps it.
 */
import type { Goal } from './judge';

export interface LessonStep {
  text: string;
  /** Squares to highlight. */
  squares?: string[];
  /** Arrows, e.g. ['a1a8']. */
  arrows?: string[];
}

export interface EndgamePosition {
  id: string;
  family: FamilyId;
  title: string;
  goal: Goal;
  fen: string;
  intro: string;
  lesson: LessonStep[];
}

export type FamilyId =
  | 'mates'
  | 'knight-pawn'
  | 'queen-pawn'
  | 'rook-pawn'
  | 'same-bishops'
  | 'opposite-bishops'
  | 'bishop-knight'
  | 'pawns'
  | 'rooks'
  | 'rook-two-pawns'
  | 'rook-minor'
  | 'queens';

export interface Family {
  id: FamilyId;
  title: string;
  blurb: string;
}

/**
 * Chapters in the order of the classic endgame syllabus: the basic material balances first
 * (piece against pawn, bishops, bishop against knight), then pawn endings, rook endings and
 * the rarer piece balances. Basic mates come first as the warm-up.
 */
export const FAMILIES: Family[] = [
  { id: 'mates', title: 'Basic checkmates', blurb: 'Force mate with queen, rook, two rooks, two bishops, or bishop and knight.' },
  { id: 'knight-pawn', title: 'Knight against pawn', blurb: 'How a knight catches a pawn, and why a rook pawn on the seventh is the exception.' },
  { id: 'queen-pawn', title: 'Queen against pawn', blurb: 'The queen wins against a centre or knight pawn on the seventh; bishop and rook pawns hold by stalemate unless the king is close.' },
  { id: 'rook-pawn', title: 'Rook against pawn', blurb: 'Cutting off the king, shouldering, and when the pawn and king hold the rook.' },
  { id: 'same-bishops', title: 'Bishops of the same colour', blurb: 'Bishop and pawn against bishop, and the bishop of the wrong colour.' },
  { id: 'opposite-bishops', title: 'Opposite-coloured bishops', blurb: 'Blockade on the right colour; two pawns win only when they are far enough apart.' },
  { id: 'bishop-knight', title: 'Bishop against knight', blurb: 'Basic positions with one pawn: who stops it and who wins.' },
  { id: 'pawns', title: 'King and pawn endings', blurb: 'Opposition, key squares, the rule of the square, triangulation and passed pawns.' },
  { id: 'rooks', title: 'Rook and pawn against rook', blurb: 'Lucena, Philidor, Vancura, the short side and cutting off the king.' },
  { id: 'rook-two-pawns', title: 'Rook and two pawns against rook', blurb: 'Connected pawns win; some separated pairs, like f- and h-pawns, often do not.' },
  { id: 'rook-minor', title: 'Rook against minor piece', blurb: 'The safe corner against a bishop, and keeping the knight next to its king.' },
  { id: 'queens', title: 'Queen against rook', blurb: 'The Philidor position: separating rook and king with checks and zugzwang.' },
];

const ENTRIES: EndgamePosition[] = [
  // ── Basic checkmates ──────────────────────────────────────────────
  {
    id: 'queen-mate',
    family: 'mates',
    title: 'Mate with king and queen',
    goal: 'win',
    fen: '8/8/8/3k4/8/8/8/4K1Q1 w - - 0 1',
    intro: 'The queen alone cannot mate. Use it to box the king in, push it to the edge, then bring your own king to help.',
    lesson: [
      {
        text: 'Put the queen a knight’s move away from the enemy king. The king keeps a few squares, but each queen move shrinks its box.',
        squares: ['d5'],
      },
      {
        text: 'Beware of stalemate: a king with no legal move that is not in check means a draw. Always leave it one square until your king arrives.',
      },
      {
        text: 'Once the king is on the edge, walk your king up next to it, then mate with the queen protected by the king.',
      },
    ],
  },
  {
    id: 'rook-mate',
    family: 'mates',
    title: 'Mate with king and rook',
    goal: 'win',
    fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1',
    intro: 'The rook cuts the king off along a file or rank; your king does the pushing. Checking only when the kings face each other gains a rank each time.',
    lesson: [
      {
        text: 'First cut the king off. Rh5+ drives it up the board, or quiet moves such as Rh4 keep the fence while your king comes up.',
        arrows: ['h1h5'],
      },
      {
        text: 'Bring your king opposite the enemy king. When the kings stand face to face, a rook check pushes the king back one rank.',
      },
      {
        text: 'If the kings are not facing each other, make a waiting move with the rook along its rank to pass the move.',
      },
    ],
  },
  {
    id: 'two-rooks-mate',
    family: 'mates',
    title: 'The ladder mate with two rooks',
    goal: 'win',
    fen: '8/8/4k3/8/8/8/8/RR2K3 w - - 0 1',
    intro: 'Two rooks mate without the king’s help: one guards a rank, the other checks on the next, and the king climbs down the ladder to the edge.',
    lesson: [
      {
        text: 'One rook takes away a rank, the other gives check on the rank beyond. Then they swap roles, one rank at a time.',
        arrows: ['b1b6'],
      },
      {
        text: 'If the king walks up to a rook, move that rook to the far side of the board on the same rank, out of reach, and carry on.',
      },
    ],
  },
  {
    id: 'two-bishops-mate',
    family: 'mates',
    title: 'Mate with two bishops',
    goal: 'win',
    fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1',
    intro: 'Side by side, the two bishops build a wall on two diagonals. With your king close behind it, drive the defender into any corner.',
    lesson: [
      {
        text: 'Keep the bishops next to each other: together they cover a band of squares the king cannot cross.',
        squares: ['c1', 'f1'],
      },
      {
        text: 'Your king must join in. Without it the bishops alone only check and lose ground.',
      },
      {
        text: 'In the corner, watch for stalemate: give the king one free square until the final check.',
      },
    ],
  },
  {
    id: 'bishop-knight-mate',
    family: 'mates',
    title: 'Mate with bishop and knight',
    goal: 'win',
    fen: '8/8/8/4k3/8/8/8/1N2KB2 w - - 0 1',
    intro: 'The hardest basic mate. It is only possible in a corner of the bishop’s colour, and it can take more than thirty moves, so there is no time to wander.',
    lesson: [
      {
        text: 'Your bishop runs on light squares, so the mating corners are h1 and a8.',
        squares: ['h1', 'a8'],
      },
      {
        text: 'First push the king to the edge with all three pieces working together.',
      },
      {
        text: 'If it escapes to a dark corner, drive it along the edge towards the light corner: the knight and bishop take turns covering the squares it needs.',
      },
    ],
  },
  // ── King and pawn ──────────────────────────────────────────────────
  {
    id: 'king-sixth-rank',
    family: 'pawns',
    title: 'King on the sixth rank',
    goal: 'win',
    fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    intro: 'With your king on the sixth rank in front of a centre pawn, the win does not depend on who has the move.',
    lesson: [
      {
        text: 'Step to the side with Kd6 or Kf6. Your king keeps control of the squares in front of the pawn.',
        arrows: ['e6d6', 'e6f6'],
      },
      {
        text: 'Push the pawn only when your king guards its next square. A pawn push that gives up the opposition can let the black king back in front.',
      },
    ],
  },
  {
    id: 'key-squares',
    family: 'pawns',
    title: 'Key squares: the road to the win',
    goal: 'win',
    fen: '8/8/3k4/8/8/4K3/4P3/8 w - - 0 1',
    intro: 'For a pawn that has not crossed the middle, the key squares are two ranks in front of it. If your king reaches one, the pawn queens.',
    lesson: [
      {
        text: 'For the e2 pawn the key squares are d4, e4 and f4. Reach one of them with your king before you push.',
        squares: ['d4', 'e4', 'f4'],
      },
      {
        text: 'King first, pawn later. An early pawn push only makes the key squares harder to reach.',
      },
    ],
  },
  {
    id: 'square-of-the-pawn',
    family: 'pawns',
    title: 'The square of the pawn',
    goal: 'draw',
    fen: '8/8/8/8/1P3k2/8/8/K7 b - - 0 1',
    intro: 'A passed pawn is running and your king has to catch it. No need to count: picture the square from the pawn to its queening square.',
    lesson: [
      {
        text: 'The pawn on b4 has a square with corners b4, b8, f8 and f4. Your king stands on its corner f4.',
        squares: ['b4', 'b8', 'f8', 'f4'],
      },
      {
        text: 'Step inside the square and stay inside: only Ke4 and Ke5 do it. Every other move loses the race.',
        arrows: ['f4e4', 'f4e5'],
      },
      {
        text: 'Each pawn push shrinks the square, and your king follows it, all the way to the pawn.',
      },
    ],
  },
  {
    id: 'defend-king-pawn',
    family: 'pawns',
    title: 'Defending king against king and pawn',
    goal: 'draw',
    fen: '8/8/8/3k4/8/8/4P3/4K3 b - - 0 1',
    intro: 'Stay in front of the pawn and take the opposition when the white king comes close. Then it cannot reach a key square.',
    lesson: [
      {
        text: 'Head for the squares in front of the pawn. Kd4, Ke4 and Ke5 are all fine now.',
        arrows: ['d5e4', 'd5e5'],
      },
      {
        text: 'When the pawn reaches the sixth rank, keep your king on the queening square or right next to it. Against the pawn on the seventh, step back so that White must stalemate you or give up the pawn.',
      },
    ],
  },
  {
    id: 'rook-pawn-corner',
    family: 'pawns',
    title: 'The rook pawn corner',
    goal: 'draw',
    fen: '7k/8/8/8/8/8/6KP/8 b - - 0 1',
    intro: 'Against a rook pawn the defender only needs to reach the queening corner. The king cannot be driven out of it.',
    lesson: [
      {
        text: 'Keep your king in the h8 corner or right next to it: Kg7, Kh7 and Kg8 all hold.',
        squares: ['h8', 'g8', 'g7', 'h7'],
      },
      {
        text: 'White can only shuttle or stalemate you. A rook pawn and a king alone never win against a king in the corner.',
      },
    ],
  },
  {
    id: 'reti-manoeuvre',
    family: 'pawns',
    title: 'The Réti manoeuvre',
    goal: 'draw',
    fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1',
    intro: 'A famous study: White’s king looks hopelessly far from both pawns, yet one diagonal path chases two goals at once.',
    lesson: [
      {
        text: 'Kg7 is the only move. Going diagonally, the king heads for the h-pawn’s square and towards its own pawn at the same time.',
        arrows: ['h8g7'],
      },
      {
        text: 'If Black chases the h-pawn, your king supports c6 and promotes it. If Black takes c6, your king has stepped into the h-pawn’s square.',
      },
    ],
  },
  {
    id: 'outside-passed-pawn',
    family: 'pawns',
    title: 'The outside passed pawn',
    goal: 'win',
    fen: '8/8/8/1k3p2/8/5P2/P7/4K3 w - - 0 1',
    intro: 'A passed pawn far from the other pawns is a decoy. The enemy king has to chase it, and your king takes the pawns it left behind.',
    lesson: [
      {
        text: 'Your a-pawn is passed. Bring your king towards the kingside pawns while the a-pawn waits.',
        squares: ['a2', 'f5'],
      },
      {
        text: 'When the black king is busy with the a-pawn, your king eats f5 and walks in with the f-pawn.',
      },
    ],
  },
  {
    id: 'protected-passed-pawn',
    family: 'pawns',
    title: 'The protected passed pawn',
    goal: 'win',
    fen: '8/8/8/2k5/1pP5/1P6/8/3K4 w - - 0 1',
    intro: 'A passed pawn protected by another pawn ties the enemy king down: it can never leave the pawn’s square, and your king is free to roam.',
    lesson: [
      {
        text: 'The black king must keep an eye on the c4 pawn. Meanwhile your king walks over to the b4 pawn and wins it.',
        squares: ['c4', 'b4'],
      },
      {
        text: 'Every king move keeps the win here; what matters is where the king goes next. Never leave c4 hanging.',
      },
    ],
  },
  {
    id: 'connected-passed-pawns',
    family: 'pawns',
    title: 'Two connected passed pawns',
    goal: 'win',
    fen: '8/2k5/8/1PP5/8/8/8/K7 w - - 0 1',
    intro: 'Two connected passed pawns protect each other. When the king blocks one, the other advances with support.',
    lesson: [
      {
        text: 'Pawns side by side are strongest. When the king attacks one, push the other so that they protect each other.',
        arrows: ['c5c6', 'b5b6'],
      },
      {
        text: 'Your king can walk up too, but the pawns hold on their own: the black king cannot take either without letting the other queen.',
      },
    ],
  },
  // ── Rook endings ──────────────────────────────────────────────────
  {
    id: 'lucena',
    family: 'rooks',
    title: 'The Lucena position',
    goal: 'win',
    fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
    intro: 'The most important winning position in rook endings. Your king is stuck in front of its pawn; the plan is to free it and shield it from checks by building a bridge.',
    lesson: [
      {
        text: 'Check the black king one file further away: Rd1+ cuts it off from the pawn.',
        arrows: ['c1d1'],
      },
      {
        text: 'Then bring your rook to the fourth rank. When the king walks out and the checks begin, the rook blocks them: that is the bridge.',
        squares: ['b8', 'b7'],
      },
    ],
  },
  {
    id: 'philidor',
    family: 'rooks',
    title: 'The Philidor position',
    goal: 'draw',
    fen: '4k3/1R6/r7/4PK2/8/8/8/8 b - - 0 1',
    intro: 'The basic draw with rook against rook and pawn. Keep your rook on the third rank from the defender’s side until the pawn advances, then check from behind.',
    lesson: [
      {
        text: 'Your rook on the sixth rank stops the white king from coming forward.',
        squares: ['a6', 'b6', 'c6', 'd6', 'e6', 'f6', 'g6', 'h6'],
      },
      {
        text: 'As soon as the pawn steps to e6, the white king has no shelter left: swing your rook to the first rank and check it from behind.',
      },
    ],
  },
  {
    id: 'cut-off-king',
    family: 'rooks',
    title: 'Cutting off the king',
    goal: 'win',
    fen: '8/8/8/8/3k4/8/4PK2/7R w - - 0 1',
    intro: 'Cutting the defending king off from your pawn by a file is often enough to win. The rook takes the file, and the king and pawn advance behind it.',
    lesson: [
      {
        text: 'Keep the black king away from the e-pawn. Rh5, Rd1+ and quiet rook moves along the first rank all keep the win.',
        arrows: ['h1d1'],
      },
      {
        text: 'Escort the pawn with your king; push it once the king protects the squares in front.',
      },
    ],
  },
  {
    id: 'vancura',
    family: 'rooks',
    title: 'The Vancura position',
    goal: 'draw',
    fen: '8/8/R7/P5k1/8/8/6K1/r7 b - - 0 1',
    intro: 'Against a rook pawn with its rook in front, the defence keeps the white rook tied to the pawn and the white king exposed to checks.',
    lesson: [
      {
        text: 'Keep the white rook tied to the a-pawn. Rb1, Rc1, Rd1, Re1 or a check such as Ra2+ all hold now.',
        squares: ['a5', 'a6'],
      },
      {
        text: 'Attack the pawn from the side so the white rook cannot leave it, and check the white king from behind as soon as it comes to help.',
      },
    ],
  },
  {
    id: 'rook-vs-pawn',
    family: 'rook-pawn',
    title: 'Rook against an advanced pawn',
    goal: 'win',
    fen: '8/8/8/8/1pk5/8/8/6KR w - - 0 1',
    intro: 'A rook beats a lone pawn only when the attacking king arrives in time. Count the tempi: your king must race towards the pawn now.',
    lesson: [
      {
        text: 'Only Kf2 and Kf1 win. Rook moves waste the one tempo your king needs.',
        arrows: ['g1f2', 'g1f1'],
      },
      {
        text: 'Then the rook stops the pawn from behind or from the side while your king closes in.',
      },
    ],
  },
  // ── Queen endings ─────────────────────────────────────────────────
  {
    id: 'queen-vs-pawn',
    family: 'queen-pawn',
    title: 'Queen against a pawn on the seventh',
    goal: 'win',
    fen: '7K/8/8/8/8/8/1pk5/6Q1 w - - 0 1',
    intro: 'Against a knight or centre pawn on the seventh, the queen wins with checks that force the king in front of its pawn. Each time it blocks the pawn, your king steps closer.',
    lesson: [
      {
        text: 'Check, or pin the pawn, so that the black king has to stand on b1, in front of its own pawn.',
        squares: ['b1', 'b2'],
      },
      {
        text: 'While the king blocks the pawn, use the free tempo to bring your king one step nearer. Repeat until your king helps take the pawn.',
      },
    ],
  },
  {
    id: 'queen-vs-rook',
    family: 'queens',
    title: 'Queen against rook',
    goal: 'win',
    fen: '8/8/8/8/8/2k5/2r5/K6Q w - - 0 1',
    intro: 'The queen wins, but it takes technique: drive the king to the edge, separate the rook from it, and win the rook with a fork or a mate.',
    lesson: [
      {
        text: 'Watch for rook checks that set up stalemate or a skewer. Keep your king and queen coordinated.',
      },
      {
        text: 'Drive the king to the edge; when the rook has to leave the king, a queen fork wins it.',
      },
    ],
  },
  // ── Minor pieces ───────────────────────────────────────────────────
  {
    id: 'wrong-bishop',
    family: 'same-bishops',
    title: 'The wrong bishop',
    goal: 'draw',
    fen: '8/6k1/8/7P/5K2/8/8/5B2 b - - 0 1',
    intro: 'With a rook pawn and a bishop that does not control the queening square, the defender draws by reaching the corner.',
    lesson: [
      {
        text: 'h8 is a dark square and the white bishop is light-squared: it can never drive your king out of the corner.',
        squares: ['h8'],
      },
      {
        text: 'Head for h8 and stay there. Any king move now keeps the draw; later, never let the white king shut you out of the corner.',
      },
    ],
  },
  {
    id: 'knight-vs-rook-pawn',
    family: 'knight-pawn',
    title: 'Knight against a rook pawn',
    goal: 'draw',
    fen: '8/8/8/8/1k6/p7/8/2N4K w - - 0 1',
    intro: 'A knight can stop a rook pawn if it reaches a square in front of it. Checks gain the tempo the knight needs.',
    lesson: [
      {
        text: 'Na2+ or Nd3+ comes with check, so the knight reaches the pawn’s path in time.',
        arrows: ['c1a2', 'c1d3'],
      },
      {
        text: 'Keep the knight on squares that cover a2 or a1. Bring your king over as well.',
      },
    ],
  },
  {
    id: 'opposite-bishops',
    family: 'opposite-bishops',
    title: 'Opposite-coloured bishops fortress',
    goal: 'draw',
    fen: '8/8/4k3/3pb3/8/3K4/8/5B2 w - - 0 1',
    intro: 'With bishops of opposite colours, a pawn up is often not enough. Blockade the pawn on squares of your bishop’s colour and it can never pass.',
    lesson: [
      {
        text: 'The d-pawn must cross d4, a dark square, then the light squares d3 and d1. Your bishop controls the light squares.',
        squares: ['d3', 'd1'],
      },
      {
        text: 'Keep your king in front of the pawn and your bishop on the light diagonals; the black bishop cannot challenge it.',
      },
    ],
  },
  // ── Rook against minor piece ─────────────────────────────────────
  {
    id: 'rook-vs-bishop',
    family: 'rook-minor',
    title: 'Rook against bishop: the safe corner',
    goal: 'draw',
    fen: '8/8/8/8/8/3k4/3b4/R2K4 b - - 0 1',
    intro: 'Rook against bishop is usually a draw. The defending king goes to the corner that the bishop does not control, where mating threats turn into stalemate.',
    lesson: [
      {
        text: 'Your bishop is dark-squared, so the safe corners are a8 and h1, the light ones.',
        squares: ['a8', 'h1'],
      },
      {
        text: 'Keep the bishop safe from forks and skewers, close to your king. Bishop moves such as Bc3 and Be3 are fine now.',
      },
    ],
  },
];

/** Every position, in chapter order; the 1-based index is the position's number. */
export const POSITIONS: EndgamePosition[] = FAMILIES.flatMap((f) => ENTRIES.filter((p) => p.family === f.id));

/** 1-based number of a position in the syllabus. */
export function positionNumber(id: string): number {
  return POSITIONS.findIndex((p) => p.id === id) + 1;
}

export function positionById(id: string): EndgamePosition | undefined {
  return POSITIONS.find((p) => p.id === id);
}

export function positionsOf(family: FamilyId): EndgamePosition[] {
  return POSITIONS.filter((p) => p.family === family);
}

/** Every catalog text, for the translation coverage test. */
export function catalogTexts(): string[] {
  return [
    ...FAMILIES.flatMap((f) => [f.title, f.blurb]),
    ...POSITIONS.flatMap((p) => [p.title, p.intro, ...p.lesson.map((s) => s.text)]),
  ];
}
