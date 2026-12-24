/**
 * Endgame curriculum: families of positions, each a drill with a goal (win or hold the
 * draw) against perfect tablebase defence. The lesson played first is in ./guides.
 *
 * Every text is an English i18n key (see lib/i18n/vi.ts). Every position has at most
 * seven pieces so the Lichess tablebase can judge it; `scripts/endgame/verify.ts`
 * checks that each start position has the stated result and that every lesson move keeps it.
 */
import type { Goal } from './judge';

export interface EndgamePosition {
  id: string;
  family: FamilyId;
  title: string;
  goal: Goal;
  fen: string;
  intro: string;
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
  },
  {
    id: 'rook-mate',
    family: 'mates',
    title: 'Mate with king and rook',
    goal: 'win',
    fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1',
    intro: 'The rook cuts the king off along a file or rank; your king does the pushing. Checking only when the kings face each other gains a rank each time.',
  },
  {
    id: 'two-rooks-mate',
    family: 'mates',
    title: 'The ladder mate with two rooks',
    goal: 'win',
    fen: '8/8/4k3/8/8/8/8/RR2K3 w - - 0 1',
    intro: 'Two rooks mate without the king’s help: one guards a rank, the other checks on the next, and the king climbs down the ladder to the edge.',
  },
  {
    id: 'two-bishops-mate',
    family: 'mates',
    title: 'Mate with two bishops',
    goal: 'win',
    fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1',
    intro: 'Side by side, the two bishops build a wall on two diagonals. With your king close behind it, drive the defender into any corner.',
  },
  {
    id: 'bishop-knight-mate',
    family: 'mates',
    title: 'Mate with bishop and knight',
    goal: 'win',
    fen: '8/8/8/4k3/8/8/8/1N2KB2 w - - 0 1',
    intro: 'The hardest basic mate. It is only possible in a corner of the bishop’s colour, and it can take more than thirty moves, so there is no time to wander.',
  },
  // ── King and pawn ──────────────────────────────────────────────────
  {
    id: 'king-sixth-rank',
    family: 'pawns',
    title: 'King on the sixth rank',
    goal: 'win',
    fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    intro: 'With your king on the sixth rank in front of a centre pawn, the win does not depend on who has the move.',
  },
  {
    id: 'key-squares',
    family: 'pawns',
    title: 'Key squares: the road to the win',
    goal: 'win',
    fen: '8/8/3k4/8/8/4K3/4P3/8 w - - 0 1',
    intro: 'For a pawn that has not crossed the middle, the key squares are two ranks in front of it. If your king reaches one, the pawn queens.',
  },
  {
    id: 'square-of-the-pawn',
    family: 'pawns',
    title: 'The square of the pawn',
    goal: 'draw',
    fen: '8/8/8/8/1P3k2/8/8/K7 b - - 0 1',
    intro: 'A passed pawn is running and your king has to catch it. No need to count: picture the square from the pawn to its queening square.',
  },
  {
    id: 'defend-king-pawn',
    family: 'pawns',
    title: 'Defending king against king and pawn',
    goal: 'draw',
    fen: '8/8/8/3k4/8/8/4P3/4K3 b - - 0 1',
    intro: 'Stay in front of the pawn and take the opposition when the white king comes close. Then it cannot reach a key square.',
  },
  {
    id: 'rook-pawn-corner',
    family: 'pawns',
    title: 'The rook pawn corner',
    goal: 'draw',
    fen: '7k/8/8/8/8/8/6KP/8 b - - 0 1',
    intro: 'Against a rook pawn the defender only needs to reach the queening corner. The king cannot be driven out of it.',
  },
  {
    id: 'reti-manoeuvre',
    family: 'pawns',
    title: 'The Réti manoeuvre',
    goal: 'draw',
    fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1',
    intro: 'A famous study: White’s king looks hopelessly far from both pawns, yet one diagonal path chases two goals at once.',
  },
  {
    id: 'outside-passed-pawn',
    family: 'pawns',
    title: 'The outside passed pawn',
    goal: 'win',
    fen: '8/8/8/1k3p2/8/5P2/P7/4K3 w - - 0 1',
    intro: 'A passed pawn far from the other pawns is a decoy. The enemy king has to chase it, and your king takes the pawns it left behind.',
  },
  {
    id: 'protected-passed-pawn',
    family: 'pawns',
    title: 'The protected passed pawn',
    goal: 'win',
    fen: '8/8/8/2k5/1pP5/1P6/8/3K4 w - - 0 1',
    intro: 'A passed pawn protected by another pawn ties the enemy king down: it can never leave the pawn’s square, and your king is free to roam.',
  },
  {
    id: 'connected-passed-pawns',
    family: 'pawns',
    title: 'Two connected passed pawns',
    goal: 'win',
    fen: '8/2k5/8/1PP5/8/8/8/K7 w - - 0 1',
    intro: 'Two connected passed pawns protect each other. When the king blocks one, the other advances with support.',
  },
  // ── Rook endings ──────────────────────────────────────────────────
  {
    id: 'lucena',
    family: 'rooks',
    title: 'The Lucena position',
    goal: 'win',
    fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
    intro: 'The most important winning position in rook endings. Your king is stuck in front of its pawn; the plan is to free it and shield it from checks by building a bridge.',
  },
  {
    id: 'philidor',
    family: 'rooks',
    title: 'The Philidor position',
    goal: 'draw',
    fen: '4k3/1R6/r7/4PK2/8/8/8/8 b - - 0 1',
    intro: 'The basic draw with rook against rook and pawn. Keep your rook on the third rank from the defender’s side until the pawn advances, then check from behind.',
  },
  {
    id: 'cut-off-king',
    family: 'rooks',
    title: 'Cutting off the king',
    goal: 'win',
    fen: '8/8/8/8/3k4/8/4PK2/7R w - - 0 1',
    intro: 'Cutting the defending king off from your pawn by a file is often enough to win. The rook takes the file, and the king and pawn advance behind it.',
  },
  {
    id: 'vancura',
    family: 'rooks',
    title: 'The Vancura position',
    goal: 'draw',
    fen: '8/8/R7/P5k1/8/8/6K1/r7 b - - 0 1',
    intro: 'Against a rook pawn with its rook in front, the defence keeps the white rook tied to the pawn and the white king exposed to checks.',
  },
  {
    id: 'rook-vs-pawn',
    family: 'rook-pawn',
    title: 'Rook against an advanced pawn',
    goal: 'win',
    fen: '8/8/8/8/1pk5/8/8/6KR w - - 0 1',
    intro: 'A rook beats a lone pawn only when the attacking king arrives in time. Count the tempi: your king must race towards the pawn now.',
  },
  // ── Queen endings ─────────────────────────────────────────────────
  {
    id: 'queen-vs-pawn',
    family: 'queen-pawn',
    title: 'Queen against a pawn on the seventh',
    goal: 'win',
    fen: '7K/8/8/8/8/8/1pk5/6Q1 w - - 0 1',
    intro: 'Against a knight or centre pawn on the seventh, the queen wins with checks that force the king in front of its pawn. Each time it blocks the pawn, your king steps closer.',
  },
  {
    id: 'queen-vs-rook',
    family: 'queens',
    title: 'Queen against rook',
    goal: 'win',
    fen: '8/8/8/8/8/2k5/2r5/K6Q w - - 0 1',
    intro: 'The queen wins, but it takes technique: drive the king to the edge, separate the rook from it, and win the rook with a fork or a mate.',
  },
  // ── Minor pieces ───────────────────────────────────────────────────
  {
    id: 'wrong-bishop',
    family: 'same-bishops',
    title: 'The wrong bishop',
    goal: 'draw',
    fen: '8/6k1/8/7P/5K2/8/8/5B2 b - - 0 1',
    intro: 'With a rook pawn and a bishop that does not control the queening square, the defender draws by reaching the corner.',
  },
  {
    id: 'knight-vs-rook-pawn',
    family: 'knight-pawn',
    title: 'Knight against a rook pawn',
    goal: 'draw',
    fen: '8/8/8/8/1k6/p7/8/2N4K w - - 0 1',
    intro: 'A knight can stop a rook pawn if it reaches a square in front of it. Checks gain the tempo the knight needs.',
  },
  {
    id: 'opposite-bishops',
    family: 'opposite-bishops',
    title: 'Opposite-coloured bishops fortress',
    goal: 'draw',
    fen: '8/8/4k3/3pb3/8/3K4/8/5B2 w - - 0 1',
    intro: 'With bishops of opposite colours, a pawn up is often not enough. Blockade the pawn on squares of your bishop’s colour and it can never pass.',
  },
  // ── Rook against minor piece ─────────────────────────────────────
  {
    id: 'rook-vs-bishop',
    family: 'rook-minor',
    title: 'Rook against bishop: the safe corner',
    goal: 'draw',
    fen: '8/8/8/8/8/3k4/3b4/R2K4 b - - 0 1',
    intro: 'Rook against bishop is usually a draw. The defending king goes to the corner that the bishop does not control, where mating threats turn into stalemate.',
  },
  // ── Syllabus positions (tablebase-verified) ──────────────────────
  {
    id: 'knight-covers-queening-square',
    family: 'knight-pawn',
    title: 'Knight covers the queening square',
    goal: 'draw',
    fen: '2K5/8/8/8/8/6k1/2p2N2/8 w - - 0 1',
    intro: 'A knight stops a pawn by attacking the square it promotes on. Count the knight moves to that square before anything else.',
  },
  {
    id: 'knight-check-for-tempo',
    family: 'knight-pawn',
    title: 'Check to gain a tempo',
    goal: 'draw',
    fen: '4K3/8/8/8/k7/8/4p3/1N6 w - - 0 1',
    intro: 'When the knight is one move short, look for a check that also attacks the pawn or its queening square.',
  },
  {
    id: 'knight-in-front-of-rook-pawn',
    family: 'knight-pawn',
    title: 'Get in front of the rook pawn',
    goal: 'draw',
    fen: '8/8/8/8/8/p2N4/5K2/3k4 w - - 0 1',
    intro: 'Against a rook pawn the knight has fewer routes, so it must reach a square in front of the pawn early.',
  },
  {
    id: 'knight-check-then-block',
    family: 'knight-pawn',
    title: 'Check, then reach the pawn’s path',
    goal: 'draw',
    fen: '8/5K2/8/8/2k5/7p/8/1N6 w - - 0 1',
    intro: 'The knight is far from the h-pawn. A check on the way gains the move it needs.',
  },
  {
    id: 'queen-pins-knight-pawn',
    family: 'queen-pawn',
    title: 'The quiet pin',
    goal: 'win',
    fen: '8/1Q6/K7/8/8/8/1p6/k7 w - - 0 1',
    intro: 'Checks are not always best. Here the black king already stands in front of its pawn, and one quiet move ends the fight.',
  },
  {
    id: 'queen-rook-pawn-king-near',
    family: 'queen-pawn',
    title: 'Rook pawn: the king is close enough',
    goal: 'win',
    fen: '8/3Q4/8/8/5K2/8/p7/k7 w - - 0 1',
    intro: 'A rook pawn on the seventh usually draws because the defender hides in the corner. With your king close, a mating net replaces the stalemate.',
  },
  {
    id: 'queen-bishop-pawn-king-near',
    family: 'queen-pawn',
    title: 'Bishop pawn: walk the king in',
    goal: 'win',
    fen: '8/8/8/2K2Q2/8/8/2p5/1k6 w - - 0 1',
    intro: 'Against a bishop pawn the defender can allow the queen to take with stalemate. A nearby king changes that.',
  },
  {
    id: 'saavedra',
    family: 'rook-pawn',
    title: 'The Saavedra position',
    goal: 'win',
    fen: '8/8/1KP5/3r4/8/8/8/k7 w - - 0 1',
    intro: 'The most famous study in chess. The pawn beats the rook, but only with an underpromotion at the end.',
  },
  {
    id: 'rook-attacks-pawn-from-side',
    family: 'rook-pawn',
    title: 'Attack the pawn from the side',
    goal: 'win',
    fen: '5K2/8/8/3k4/8/5p2/8/4R3 w - - 0 1',
    intro: 'Your king is too far to help. The rook alone must win the pawn before the black king can protect it.',
  },
  {
    id: 'rook-behind-the-pawn',
    family: 'rook-pawn',
    title: 'Get behind the pawn',
    goal: 'win',
    fen: '8/8/4R3/6K1/8/k7/3p4/8 w - - 0 1',
    intro: 'A rook behind a passed pawn controls every square it will pass, including the queening square.',
  },
  {
    id: 'rook-controls-queening-square',
    family: 'rook-pawn',
    title: 'Control the queening square',
    goal: 'win',
    fen: '8/4K1R1/8/8/8/7k/2p5/8 w - - 0 1',
    intro: 'The pawn is one step from queening and your king is far away. Only the rook can stop it.',
  },
  {
    id: 'pawn-and-king-hold-rook',
    family: 'rook-pawn',
    title: 'Push with the king beside the pawn',
    goal: 'draw',
    fen: '2R5/8/8/2K5/2p5/8/1k6/8 b - - 0 1',
    intro: 'A pawn on the sixth rank with its king next to it holds a rook when the enemy king arrives late.',
  },
  {
    id: 'king-supports-pawn',
    family: 'rook-pawn',
    title: 'Support the pawn',
    goal: 'draw',
    fen: 'K7/8/4R3/8/3k4/8/4p3/8 b - - 0 1',
    intro: 'Your pawn is attacked from behind. Bring the king next to it before pushing.',
  },
  {
    id: 'bishop-takes-square-in-front',
    family: 'same-bishops',
    title: 'Take the square in front of the pawn',
    goal: 'win',
    fen: '1b6/8/2k1P3/6K1/8/4B3/8/8 w - - 0 1',
    intro: 'With bishops of the same colour, the pawn advances only when your bishop controls the square in front of it.',
  },
  {
    id: 'bishop-checks-to-long-diagonal',
    family: 'same-bishops',
    title: 'Check and keep the diagonal',
    goal: 'draw',
    fen: '3b4/5k2/8/2K5/1P6/8/3B4/8 b - - 0 1',
    intro: 'The defending bishop draws while it controls a square on the pawn’s path from a long diagonal that cannot be blocked.',
  },
  {
    id: 'king-in-front-same-bishops',
    family: 'same-bishops',
    title: 'King in front of the pawn',
    goal: 'draw',
    fen: '2k5/8/1b3P2/8/5B2/3K4/8/8 b - - 0 1',
    intro: 'With bishops of the same colour, a defending king in front of the pawn is the simplest draw.',
  },
  {
    id: 'opposite-bishops-right-pawn',
    family: 'opposite-bishops',
    title: 'Separated pawns: push the right one',
    goal: 'win',
    fen: '8/6b1/8/2P1kP2/8/K7/8/5B2 w - - 0 1',
    intro: 'Two pawns win against opposite-coloured bishops only when they are far apart, so that the king and the bishop cannot stop both.',
  },
  {
    id: 'opposite-bishops-far-pawn',
    family: 'opposite-bishops',
    title: 'Stretch the defence',
    goal: 'win',
    fen: '8/4k3/8/2b2K2/4P3/P7/8/7B w - - 0 1',
    intro: 'The black king guards the e-pawn and the bishop watches the a-pawn. Make each defender’s job as hard as possible.',
  },
  {
    id: 'opposite-bishops-king-supports',
    family: 'opposite-bishops',
    title: 'The king supports the pawn',
    goal: 'win',
    fen: '8/8/5b2/1k1P1P1K/8/8/2B5/8 w - - 0 1',
    intro: 'Against opposite-coloured bishops your king must escort a pawn to the squares the enemy bishop cannot touch.',
  },
  {
    id: 'opposite-bishops-attack-from-behind',
    family: 'opposite-bishops',
    title: 'Attack the pawns from behind',
    goal: 'draw',
    fen: '8/8/3k4/b5K1/5P2/1B4P1/8/8 b - - 0 1',
    intro: 'Two connected pawns usually draw against opposite-coloured bishops when the bishop attacks them and the king blocks in front.',
  },
  {
    id: 'opposite-bishops-tie-down',
    family: 'opposite-bishops',
    title: 'Tie the king to a pawn',
    goal: 'draw',
    fen: '8/8/2kb4/5K2/4P2P/8/8/5B2 b - - 0 1',
    intro: 'When the pawns are split, the bishop stops one and the king the other.',
  },
  {
    id: 'trap-the-knight',
    family: 'bishop-knight',
    title: 'Trap the knight in the corner',
    goal: 'win',
    fen: '7n/8/2k4K/8/6P1/4B3/8/8 w - - 0 1',
    intro: 'A knight in the corner has only two squares. Take them away and it is lost.',
  },
  {
    id: 'knight-chases-bishop-away',
    family: 'bishop-knight',
    title: 'Chase the bishop off the diagonal',
    goal: 'win',
    fen: '2b4k/8/1KP5/8/8/8/N7/8 w - - 0 1',
    intro: 'The bishop stops the pawn from c8. Your king can drive it away while the knight waits.',
  },
  {
    id: 'knight-cuts-the-bishop',
    family: 'bishop-knight',
    title: 'The knight cuts the bishop off',
    goal: 'win',
    fen: '8/8/k3P3/4b3/1K6/8/5N2/8 w - - 0 1',
    intro: 'The bishop needs d6 or f6 to reach e7 and stop the pawn. One knight move covers both.',
  },
  {
    id: 'knight-returns-with-check',
    family: 'bishop-knight',
    title: 'The knight returns with check',
    goal: 'draw',
    fen: '8/1k6/8/n4P2/1K6/8/1B6/8 b - - 0 1',
    intro: 'Your knight is far from the f-pawn. A check gains the time it needs to get back.',
  },
  {
    id: 'king-blocks-against-bishop',
    family: 'bishop-knight',
    title: 'The king blocks the pawn',
    goal: 'draw',
    fen: '3k2n1/8/8/3K2P1/8/8/7B/8 b - - 0 1',
    intro: 'With bishop and pawn against knight, a defending king in front of the pawn holds easily.',
  },
  {
    id: 'bishop-covers-square-in-front',
    family: 'bishop-knight',
    title: 'The bishop guards the square in front',
    goal: 'draw',
    fen: '1k6/8/5P2/1b6/3K4/8/8/3N4 b - - 0 1',
    intro: 'Against knight and pawn, a bishop draws by watching a square on the pawn’s path from far away.',
  },
  {
    id: 'knight-escapes-the-corner',
    family: 'bishop-knight',
    title: 'The knight escapes the corner',
    goal: 'draw',
    fen: '8/8/8/2k5/8/2B5/3PK3/7n b - - 0 1',
    intro: 'A knight on h1 is almost trapped. Find the one square that gets it out with tempo.',
  },
  {
    id: 'run-outside-the-square',
    family: 'pawns',
    title: 'Outside the square: run',
    goal: 'win',
    fen: '2k5/8/8/6P1/8/8/3K4/8 w - - 0 1',
    intro: 'If the defending king cannot step into the square of the pawn, the pawn queens on its own.',
  },
  {
    id: 'take-the-key-square',
    family: 'pawns',
    title: 'Step in front of the pawn',
    goal: 'win',
    fen: '8/5k2/8/4K3/5P2/8/8/8 w - - 0 1',
    intro: 'With king and pawn against king, the king leads and the pawn follows.',
  },
  {
    id: 'opposition-to-the-key-square',
    family: 'pawns',
    title: 'Outflank to a key square',
    goal: 'win',
    fen: '8/8/8/4k3/6K1/5P2/8/8 w - - 0 1',
    intro: 'Key squares are the squares that win when your king reaches them. For a pawn on f3, they are e5, f5 and g5.',
  },
  {
    id: 'king-goes-first',
    family: 'pawns',
    title: 'The king goes first',
    goal: 'win',
    fen: '8/4k3/8/8/4PK2/8/8/8 w - - 0 1',
    intro: 'Pushing the pawn too early lets the defending king block it. Walk the king up first.',
  },
  {
    id: 'defend-with-the-opposition',
    family: 'pawns',
    title: 'Hold the opposition',
    goal: 'draw',
    fen: '4k3/8/8/4K3/4P3/8/8/8 b - - 0 1',
    intro: 'Against king and pawn, the defender draws by keeping the opposition in front of the pawn.',
  },
  {
    id: 'shoulder-the-king',
    family: 'pawns',
    title: 'Win the pawn with tempo',
    goal: 'draw',
    fen: '8/8/4K3/2k5/8/3P4/8/8 b - - 0 1',
    intro: 'The white king has run ahead and left its pawn behind. Attack the pawn before it is defended.',
  },
  {
    id: 'opposition-wins-a-pawn',
    family: 'pawns',
    title: 'Opposition wins a pawn',
    goal: 'win',
    fen: '8/8/3k4/1p1P4/1P6/2K5/8/8 w - - 0 1',
    intro: 'Both kings guard their pawns. The side with the opposition forces the other king to give way.',
  },
  {
    id: 'push-past-the-king',
    family: 'pawns',
    title: 'Push while the king is behind',
    goal: 'win',
    fen: '8/8/6p1/2K5/4P3/5k2/8/8 w - - 0 1',
    intro: 'Pawn races are decided by counting. A passed pawn far from the enemy king often decides the game.',
  },
  {
    id: 'queen-with-check-race',
    family: 'pawns',
    title: 'Count the race',
    goal: 'win',
    fen: '8/8/7K/k3P3/p7/8/8/8 w - - 0 1',
    intro: 'Both sides queen, but who queens first, and with what follow-up?',
  },
  {
    id: 'back-into-the-square',
    family: 'pawns',
    title: 'Head for the passed pawn',
    goal: 'draw',
    fen: '1k6/2p5/8/8/8/4K3/7P/8 b - - 0 1',
    intro: 'White’s h-pawn is passed and far away. Your king must start toward it now, while your own pawn waits.',
  },
  {
    id: 'race-to-queen',
    family: 'pawns',
    title: 'Race at once',
    goal: 'draw',
    fen: '8/8/4K3/1k3pP1/8/8/8/8 b - - 0 1',
    intro: 'Your king cannot catch the g-pawn. Only your own pawn can save the game.',
  },
  {
    id: 'outside-pawn-decides',
    family: 'pawns',
    title: 'Two passed pawns far apart',
    goal: 'win',
    fen: '3k4/8/p7/4P3/8/8/K6P/8 w - - 0 1',
    intro: 'One king cannot watch two passed pawns on opposite wings.',
  },
  {
    id: 'king-stops-rook-takes',
    family: 'rook-pawn',
    title: 'The king stops the pawn first',
    goal: 'win',
    fen: '8/8/8/8/2k5/8/1p6/4K2R w - - 0 1',
    intro: 'The pawn is one step from queening and the rook cannot reach b1 in time on its own.',
  },
  {
    id: 'skewer-along-the-rank',
    family: 'rooks',
    title: 'Skewer along the rank',
    goal: 'win',
    fen: '8/4k2r/8/6K1/1R1P4/8/8/8 w - - 0 1',
    intro: 'When the enemy king and rook stand on one line, a check on that line can win the rook.',
  },
  {
    id: 'skewer-along-the-file',
    family: 'rooks',
    title: 'Skewer along the file',
    goal: 'win',
    fen: '8/8/1R6/8/2K1k1P1/8/8/4r3 w - - 0 1',
    intro: 'The black king is about to win your g-pawn. Look for a check on the file the black rook stands on.',
  },
  {
    id: 'cut-the-king-off-by-a-file',
    family: 'rooks',
    title: 'Cut the king off from the pawn',
    goal: 'win',
    fen: '8/7k/8/4P3/3r4/5K2/8/2R5 w - - 0 1',
    intro: 'The black king is far from your e-pawn. Keep it there with your rook before you advance.',
  },
  {
    id: 'attack-the-pawn-from-the-side',
    family: 'rooks',
    title: 'Attack the pawn from the side',
    goal: 'draw',
    fen: '8/2k5/r4R1K/4P3/8/8/8/8 b - - 0 1',
    intro: 'White’s king is far from its pawn. Attack the pawn sideways, where the white king cannot help.',
  },
  {
    id: 'save-the-rook-win-the-pawn',
    family: 'rooks',
    title: 'Step aside and hit the pawn',
    goal: 'draw',
    fen: '8/2r5/1P6/8/3k4/K7/2R5/8 b - - 0 1',
    intro: 'Your rook is attacked along the c-file. One move can save it and win White’s pawn.',
  },
  {
    id: 'king-goes-toward-the-pawn',
    family: 'rooks',
    title: 'Bring the king toward the pawn',
    goal: 'draw',
    fen: '7k/4R3/8/3P3K/8/1r6/8/8 b - - 0 1',
    intro: 'Your king is in the corner while the d-pawn marches. Use the king, not only the rook.',
  },
  {
    id: 'check-before-the-pawn-runs',
    family: 'rooks',
    title: 'Check, then take the rook',
    goal: 'draw',
    fen: '2r5/7k/1K6/P7/8/1R6/8/8 b - - 0 1',
    intro: 'White’s king and rook stand on the b-file. A check there decides the game.',
  },
  {
    id: 'philidor-check-from-behind',
    family: 'rooks',
    title: 'Philidor: check from behind',
    goal: 'draw',
    fen: '4k3/7R/4PK2/8/8/8/8/r7 b - - 0 1',
    intro: 'Once the pawn reaches the sixth rank, the white king has no shelter in front of it.',
  },
  {
    id: 'rook-in-front-of-a-pawn',
    family: 'rooks',
    title: 'Rook stuck in front of the a-pawn',
    goal: 'draw',
    fen: 'R7/P5k1/8/8/8/8/r7/4K3 b - - 0 1',
    intro: 'White’s rook is stuck on a8: if it leaves, Rxa7. Your king on g7 or h7 keeps it there.',
  },
  {
    id: 'guard-the-pawn-from-the-side',
    family: 'rook-two-pawns',
    title: 'Guard a pawn from the side',
    goal: 'win',
    fen: '4k3/8/5P2/8/P4K2/2R5/8/r7 w - - 0 1',
    intro: 'The black rook ties your rook to the a-pawn. Guard the pawn so that your king is free.',
  },
  {
    id: 'rook-behind-the-passed-pawn',
    family: 'rook-two-pawns',
    title: 'Put the rook behind the passed pawn',
    goal: 'win',
    fen: 'k7/8/1r1P4/8/1P6/6K1/8/1R6 w - - 0 1',
    intro: 'The d-pawn is attacked. A rook behind a passed pawn protects it and grows stronger as it advances.',
  },
  {
    id: 'win-the-far-pawn',
    family: 'rook-two-pawns',
    title: 'Take the dangerous pawn',
    goal: 'draw',
    fen: '8/8/3P4/7r/5RPk/8/1K6/8 b - - 0 1',
    intro: 'The d-pawn is far advanced; your king can deal with the g-pawn. Remove the d-pawn first.',
  },
  {
    id: 'f-and-h-pawns',
    family: 'rook-two-pawns',
    title: 'f- and h-pawns: king in front',
    goal: 'draw',
    fen: '6k1/8/8/7P/5P1K/r7/8/4R3 b - - 0 1',
    intro: 'Rook with f- and h-pawns against rook is often a draw when the defending king stands in front of the pawns.',
  },
  {
    id: 'bishop-runs-from-the-rook',
    family: 'rook-minor',
    title: 'Keep the bishop safe',
    goal: 'draw',
    fen: '8/6Rb/4K3/8/8/8/2k5/8 b - - 0 1',
    intro: 'Rook against bishop is usually a draw. Just keep the bishop away from rook and king forks.',
  },
  {
    id: 'rook-beats-a-trapped-king',
    family: 'rook-minor',
    title: 'A king trapped on the edge',
    goal: 'win',
    fen: '8/8/8/8/7b/2K5/3R4/1k6 w - - 0 1',
    intro: 'Rook against bishop draws in general, but here the black king is caught on the first rank.',
  },
  {
    id: 'knight-escapes-with-check',
    family: 'rook-minor',
    title: 'Save the knight with check',
    goal: 'draw',
    fen: '8/8/3k4/8/n7/1K6/8/6R1 b - - 0 1',
    intro: 'Your knight on a4 is attacked by the king. A knight alone on the edge is easy to trap.',
  },
  {
    id: 'knight-comes-home',
    family: 'rook-minor',
    title: 'Bring the knight home',
    goal: 'draw',
    fen: '8/7n/8/8/R3K3/8/3k4/8 b - - 0 1',
    intro: 'Knight and king are far apart. Against a rook, a knight separated from its king is often lost.',
  },
  {
    id: 'pin-the-knight',
    family: 'rook-minor',
    title: 'Pin the knight to its king',
    goal: 'win',
    fen: '4k3/8/8/8/K7/4n3/8/6R1 w - - 0 1',
    intro: 'The knight stands on the same file as its king. A rook on that file pins it.',
  },
  {
    id: 'queen-c-pawn-king-far',
    family: 'queen-pawn',
    title: 'Bishop pawn: the white king is too far',
    goal: 'draw',
    fen: '8/8/8/2K5/5Q2/1k6/2p5/8 b - - 0 1',
    intro: 'Against a bishop pawn on the seventh, the queen needs its king to help. Here the white king is too far away.',
  },
  {
    id: 'queen-a-pawn-king-far',
    family: 'queen-pawn',
    title: 'Rook pawn: guard the corner',
    goal: 'draw',
    fen: '8/3K4/8/8/8/1k6/p7/4Q3 b - - 0 1',
    intro: 'A rook pawn on the seventh draws against a queen when the attacking king is far: the defending king hides on a1 and stalemate saves it.',
  },
  {
    id: 'trap-the-knight-on-the-edge',
    family: 'rook-minor',
    title: 'Trap the knight on the edge',
    goal: 'win',
    fen: '8/n7/K7/8/8/8/6R1/5k2 w - - 0 1',
    intro: 'The knight is far from its king and attacked by yours. Take away its escape squares.',
  },
  {
    id: 'rook-skewers-the-queen',
    family: 'queens',
    title: 'The rook’s saving skewer',
    goal: 'draw',
    fen: '8/8/8/8/8/4k3/3r4/5K1Q b - - 0 1',
    intro: 'Queen against rook is a win, but the attacker must watch for rook checks. Here White’s king and queen share the first rank.',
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
    ...POSITIONS.flatMap((p) => [p.title, p.intro]),
  ];
}
