/**
 * Candidate-move figures for the builder: rating buckets, share of games, reply coverage,
 * engine quality, a badge and a one-line explanation per move, and engine labels on the board.
 */
import { tk } from '@/lib/i18n';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { ChessColor, ExplorerResult } from '@/types/chess';
import { RepertoireDAG, fenToNodeId } from './dag';
import { getMasterBookData, lookupOpeningByFen, lookupOpeningAfterMove } from './openings';
import type { PositionEngineEval } from './stockfish';
import type { CandidateMoveRecommendation } from './chessbookBuilder';
import type { LiveEngineLine } from './useStockfishLive';
import type { MoveClassification } from './gameReview';

export interface EloRange {
  id: string;
  minElo: number;
  maxElo: number;
  label: string;
  chessbookBracket: string;
  lichessRatings: number[];
}

export const ELO_RANGES: EloRange[] = [
  {
    id: '500-899',
    minElo: 500,
    maxElo: 899,
    label: '500–899',
    chessbookBracket: '1000-1400',
    lichessRatings: [1000, 1200],
  },
  {
    id: '900-1199',
    minElo: 900,
    maxElo: 1199,
    label: '900–1199',
    chessbookBracket: '1000-1400',
    lichessRatings: [1000, 1200, 1400],
  },
  {
    id: '1200-1599',
    minElo: 1200,
    maxElo: 1599,
    label: '1200–1599',
    chessbookBracket: '1400-1600',
    lichessRatings: [1200, 1400, 1600],
  },
  {
    id: '1600-1999',
    minElo: 1600,
    maxElo: 1999,
    label: '1600–1999',
    chessbookBracket: '1600-1800',
    lichessRatings: [1600, 1800, 2000],
  },
  {
    id: '2000-2499',
    minElo: 2000,
    maxElo: 2499,
    label: '2000–2499',
    chessbookBracket: '2000-2200',
    lichessRatings: [2000, 2200, 2500],
  },
  {
    id: '2500+',
    minElo: 2500,
    maxElo: 4000,
    label: '2500+',
    chessbookBracket: '2200+',
    lichessRatings: [2200, 2500],
  },
];

export const USER_ELO_STORAGE_KEY = 'cc_user_elo';
export const DEFAULT_USER_ELO = 1800;

export function buildUserEloRange(elo: number): { minElo: number; maxElo: number; label: string } {
  const safe = Number.isFinite(elo) ? Math.round(elo) : DEFAULT_USER_ELO;
  if (safe < 600) return { minElo: 500, maxElo: 899, label: '500–899' };
  const minElo = Math.max(500, safe - 100);
  const maxElo = Math.min(3200, safe + 250);
  return { minElo, maxElo, label: `${minElo}–${maxElo}` };
}

export function eloToChessbookBracket(elo: number): string {
  if (elo < 1400) return '1000-1400';
  if (elo < 1600) return '1400-1600';
  if (elo < 1800) return '1600-1800';
  if (elo < 2000) return '1800-2000';
  if (elo < 2200) return '2000-2200';
  return '2200+';
}

// ============================================================================
// MOVE BADGES AND SHORT EXPLANATIONS
// ============================================================================

export type MoveBadgeId =
  | 'main-line'
  | 'common-mistake'
  | 'trap-alert'
  | 'only-move'
  | 'practical-choice'
  | 'transposition'
  | 'anti-theory'
  | 'critical-test'
  | 'endgame-friendly'
  | 'time-pressure-weapon'
  | 'model-move'
  | 'sharpest-line'
  | 'hidden-gem';

export interface MoveBadge {
  id: MoveBadgeId;
  label: string;
  description: string;
  color: string;
  quality: MoveClassification;
}

function badge(
  id: MoveBadgeId,
  label: string,
  description: string,
  color: string,
  quality: MoveClassification
): [MoveBadgeId, MoveBadge] {
  return [id, { id, label, description, color, quality }];
}

export const MOVE_BADGES = Object.fromEntries([
  badge('main-line', tk('Main line'), tk('The move most players choose here. Learn it first.'), '#22C55E', 'best'),
  badge('common-mistake', tk('Common mistake'), tk('Players at your level often go wrong like this. Know how to punish it.'), '#F97316', 'mistake'),
  badge('trap-alert', tk('Trap alert'), tk('Sets up a tactical trick. Have the refutation ready.'), '#EF4444', 'blunder'),
  badge('only-move', tk('Only move'), tk('Every other move gives away much of the advantage. Remember this one.'), '#38BDF8', 'great'),
  badge('practical-choice', tk('Practical choice'), tk('Not the engine’s first pick, but safe and easy to play over the board.'), '#5C8BB4', 'great'),
  badge('transposition', tk('Transposition'), tk('Often reaches a known opening by another move order.'), '#96BC4B', 'best'),
  badge('anti-theory', tk('Anti-theory'), tk('Steps out of the usual theory early.'), '#F43F5E', 'inaccuracy'),
  badge('critical-test', tk('Critical test'), tk('Forces the opponent to find precise answers straight away.'), '#EF4444', 'great'),
  badge('endgame-friendly', tk('Endgame-friendly'), tk('Tends to trade down into a good endgame.'), '#81B64C', 'best'),
  badge('time-pressure-weapon', tk('Time-pressure weapon'), tk('Simple to play and awkward to answer when the clock is low.'), '#A855F7', 'great'),
  badge('model-move', tk('Model move'), tk('A textbook move whose idea carries over to many positions.'), '#10B981', 'best'),
  badge('sharpest-line', tk('Sharpest line'), tk('Very forcing; one slip decides the game.'), '#1BACA6', 'brilliant'),
  badge('hidden-gem', tk('Hidden gem'), tk('Rarely played, yet good: knowing the idea gives you chances.'), '#2DD4BF', 'great'),
]) as Record<MoveBadgeId, MoveBadge>;

export interface MoveHeuristicAnalysis {
  /** Engine-based quality; null when there is no engine evaluation for the move. */
  quality: MoveClassification | null;
  badge: MoveBadgeId | null;
  insightTitle: string;
  coachDescription: string;
  /** Placeholders for `coachDescription` (an i18n key). */
  coachParams?: Record<string, string>;
  motifs: string[];
}

/** Upper bound of centipawn loss for each quality; above the last one is a blunder. */
const LOSS_LIMITS: ReadonlyArray<readonly [number, MoveClassification]> = [
  [12, 'best'],
  [38, 'good'],
  [90, 'inaccuracy'],
  [200, 'mistake'],
];

const ONLY_MOVE_GAP = 90;
const OPENING_LAST_MOVE = 12;

const WORTH: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3.25, r: 5, q: 9, k: 0 };

const KNIGHT_POSTS = new Set(['c3', 'f3', 'c6', 'f6', 'd4', 'e4', 'd5', 'e5']);
const BISHOP_POSTS = new Set(['b5', 'c4', 'f4', 'g5', 'b4', 'c5', 'f5', 'g4']);
const CENTRE_PAWN_SQUARES = new Set(['c4', 'd4', 'e4', 'f4', 'c5', 'd5', 'e5', 'f5']);

type Side = 'w' | 'b';
const other = (s: Side): Side => (s === 'w' ? 'b' : 'w');

function minorsOnStartSquares(pos: Chess, side: Side): number {
  const rank = side === 'w' ? 1 : 8;
  let count = 0;
  for (const file of ['b', 'c', 'f', 'g']) {
    const p = pos.get(`${file}${rank}` as Square);
    if (p?.color === side && (p.type === 'n' || p.type === 'b')) count += 1;
  }
  return count;
}

function fileHasNoPawns(pos: Chess, file: string): boolean {
  return [1, 2, 3, 4, 5, 6, 7, 8].every((rank) => pos.get(`${file}${rank}` as Square)?.type !== 'p');
}

/** A friendly pawn stands diagonally next to `sq` (one file over, one rank up or down). */
function diagonalPawnNeighbour(pos: Chess, sq: string, side: Side): boolean {
  const f = sq.charCodeAt(0) - 97;
  const r = Number(sq[1]);
  return [-1, 1].some((df) =>
    [-1, 1].some((dr) => {
      const nf = f + df;
      const nr = r + dr;
      if (nf < 0 || nf > 7 || nr < 1 || nr > 8) return false;
      const p = pos.get(`${'abcdefgh'[nf]}${nr}` as Square);
      return p?.color === side && p.type === 'p';
    })
  );
}

/** What the moved piece hits after the move. */
function hitsFrom(pos: Chess, to: Square, side: Side) {
  const mover = pos.get(to);
  const hits = { pieces: 0, gainsTempo: false, kingPawn: false };
  if (!mover) return hits;
  const enemy = other(side);
  const kingPawn = side === 'w' ? 'f7' : 'f2';
  pos.board().forEach((row, r) =>
    row.forEach((target, c) => {
      if (!target || target.color !== enemy) return;
      const sq = `${'abcdefgh'[c]}${8 - r}` as Square;
      if (!pos.attackers(sq, side).includes(to)) return;
      if (sq === kingPawn) hits.kingPawn = true;
      if (target.type !== 'p' && target.type !== 'k') hits.pieces += 1;
      const undefended = target.type !== 'p' && pos.attackers(sq, enemy).length === 0;
      if (WORTH[target.type] > WORTH[mover.type] || undefended) hits.gainsTempo = true;
    })
  );
  return hits;
}

function playMove(fen: string, sanOrUci: string): { before: Chess; after: Chess; move: Move } | null {
  try {
    const before = new Chess(fen);
    const after = new Chess(fen);
    const uci = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/i.exec(sanOrUci);
    const move = uci
      ? after.move({ from: uci[1] as Square, to: uci[2] as Square, promotion: uci[3] || undefined })
      : after.move(sanOrUci);
    return move ? { before, after, move } : null;
  } catch {
    return null;
  }
}

/** The one positional motif a quiet move shows, if any (first match wins). */
function placementMotif(after: Chess, move: Move): string | null {
  if (move.flags.includes('k') || move.flags.includes('q')) return 'castle';
  if (move.piece === 'n' && KNIGHT_POSTS.has(move.to)) return 'knightCentralization';
  if (move.piece === 'b' && BISHOP_POSTS.has(move.to)) return 'bishopActivity';
  if (move.piece === 'r' && fileHasNoPawns(after, move.to[0])) return 'openFileRook';
  if (move.piece === 'p' && CENTRE_PAWN_SQUARES.has(move.to)) return 'centerBreak';
  if (move.piece === 'p' && diagonalPawnNeighbour(after, move.to, move.color)) return 'pawnChain';
  return null;
}

interface RuleInput {
  rank: number;
  loss: number;
  quality: MoveClassification | null;
  motifs: Set<string>;
  san: string;
  cp: number | null;
  playRatePct: number;
}

/** Badge rules in priority order: the first that holds names the move. */
const BADGE_RULES: ReadonlyArray<readonly [MoveBadgeId, (x: RuleInput) => boolean]> = [
  ['common-mistake', (x) => x.quality === 'mistake' || x.quality === 'blunder' || x.motifs.has('antiPrinciple')],
  ['only-move', (x) => x.motifs.has('onlyMove')],
  ['trap-alert', (x) => x.motifs.has('gambit')],
  ['critical-test', (x) => x.rank === 0 && (x.motifs.has('fork') || x.motifs.has('f7Pressure') || x.san.includes('+'))],
  ['main-line', (x) => x.rank === 0],
  ['hidden-gem', (x) => x.loss <= 30 && (x.cp === null || x.cp >= 15) && x.playRatePct > 0 && x.playRatePct < 8],
  ['anti-theory', (x) => x.motifs.has('earlyQueenMove') && x.loss <= 55],
  ['model-move', (x) => ['castle', 'knightCentralization', 'bishopActivity'].some((m) => x.motifs.has(m))],
  ['practical-choice', (x) => x.loss <= 45],
  ['time-pressure-weapon', (x) => x.loss <= 95],
];

interface Note {
  when: (x: RuleInput) => boolean;
  title: (side: Side) => string;
  text: string;
  params?: (move: Move) => Record<string, string>;
}

/** Explanations in priority order: the first that holds is shown. */
const NOTES: Note[] = [
  { when: (x) => x.motifs.has('missedMate'), title: () => tk('Mating threat'), text: tk('Threatens the king directly; the opponent has to defend at once.') },
  { when: (x) => x.motifs.has('onlyMove'), title: () => tk('Critical only move'), text: tk('The evaluation drops sharply after anything else, so learn this exact reply.') },
  { when: (x) => x.motifs.has('fork'), title: () => tk('Fork motif'), text: tk('Hits two valuable pieces at once to win time or material.') },
  { when: (x) => x.motifs.has('gambit'), title: () => tk('Dynamic gambit'), text: tk('Gives up a pawn for now in exchange for fast development and open lines.') },
  {
    when: (x) => x.motifs.has('f7Pressure'),
    title: (s) => (s === 'w' ? tk('Pressure on f7') : tk('Pressure on f2')),
    text: tk('Goes straight for the weak pawn next to the king and creates tactical chances.'),
  },
  { when: (x) => x.motifs.has('tempoAttack'), title: () => tk('Tempo gain'), text: tk('Develops with a threat, so an enemy piece must move or be guarded.') },
  {
    when: (x) => x.motifs.has('antiPrinciple') || x.quality === 'mistake' || x.quality === 'blunder',
    title: () => tk('Anti-principle / Inaccurate'),
    text: tk('Skips development or king safety; a strong opponent will make you pay quickly.'),
  },
  { when: (x) => x.motifs.has('earlyQueenMove'), title: () => tk('Early queen sortie'), text: tk('The queen comes out early to press, but it can be chased to gain time.') },
  { when: (x) => x.motifs.has('castle'), title: () => tk('King safety'), text: tk('Puts the king in safety early and lets the rooks reach the centre.') },
  {
    when: (x) => x.motifs.has('knightCentralization'),
    title: () => tk('Central knight'),
    text: tk('The knight on {square} controls important central squares.'),
    params: (m) => ({ square: m.to }),
  },
  {
    when: (x) => x.motifs.has('bishopActivity'),
    title: () => tk('Active bishop'),
    text: tk('The bishop on {square} takes up an active diagonal.'),
    params: (m) => ({ square: m.to }),
  },
  {
    when: (x) => x.motifs.has('openFileRook'),
    title: () => tk('Open file rook'),
    text: tk('The rook takes the open {file}-file.'),
    params: (m) => ({ file: m.to[0] }),
  },
  {
    when: (x) => x.motifs.has('centerBreak'),
    title: () => tk('Center control'),
    text: tk('{move} fights directly for the central squares.'),
    params: (m) => ({ move: m.san }),
  },
  { when: (x) => x.motifs.has('pawnChain'), title: () => tk('Pawn chain'), text: tk('Builds a chain of pawns that protect each other.') },
  {
    when: (x) => x.rank >= 1 && x.loss <= 25,
    title: () => tk('Solid secondary option'),
    text: tk('Almost as good as the engine’s top line while avoiding the main theory.'),
  },
];

const DEFAULT_NOTE = { title: tk('Sound continuation'), text: tk('Keeps a balanced position with flexible piece play.') };

/**
 * Describes one candidate move: engine quality, a badge and a one-line explanation.
 * Quality comes only from engine data, never from the order of the list.
 */
export function analyzeMoveHeuristics(params: {
  fen: string;
  sanOrUci: string;
  rankIndex: number; // 0-based
  cpFromSide?: number | null;
  bestCpFromSide?: number | null;
  secondBestCpFromSide?: number | null;
  mateFromSide?: number | null;
  playRatePct?: number;
  /** The move is Stockfish's best move (known even without a score). */
  isEngineBest?: boolean;
}): MoveHeuristicAnalysis {
  const cp = params.cpFromSide ?? null;
  const best = params.bestCpFromSide ?? null;
  const second = params.secondBestCpFromSide ?? null;
  const mate = params.mateFromSide ?? null;
  const rank = params.rankIndex;

  const scored = cp !== null && best !== null;
  // Unknown loss is infinite, so no badge that needs an accurate move is given without scores.
  const loss = scored ? Math.max(0, best - cp) : Number.POSITIVE_INFINITY;

  const motifs: string[] = [];
  let quality: MoveClassification | null = params.isEngineBest ? 'best' : null;
  if (mate !== null && mate > 0) {
    quality = 'great';
    motifs.push('missedMate');
  } else if (scored) {
    quality = LOSS_LIMITS.find(([limit]) => loss <= limit)?.[1] ?? 'blunder';
  }

  const played = playMove(params.fen, params.sanOrUci);
  if (!played) {
    return {
      quality,
      badge: rank === 0 ? 'main-line' : null,
      insightTitle: rank === 0 ? tk('Main line') : tk('Playable alternative'),
      coachDescription: tk('A normal way to continue here.'),
      motifs,
    };
  }

  const { before, after, move } = played;
  const side = move.color;
  const opening = before.moveNumber() <= OPENING_LAST_MOVE;
  const minorsHome = minorsOnStartSquares(before, side);
  const hits = hitsFrom(after, move.to as Square, side);

  if (rank === 0 && best !== null && second !== null && best - second >= ONLY_MOVE_GAP) motifs.push('onlyMove');
  if (/[+#]/.test(move.san)) motifs.push('check');
  if (hits.pieces >= 2) motifs.push('fork');
  if (hits.kingPawn) motifs.push('f7Pressure');
  if (hits.gainsTempo && !move.captured) motifs.push('tempoAttack');
  const placement = placementMotif(after, move);
  if (placement) motifs.push(placement);

  const to = move.to as Square;
  const pawnOffered =
    opening &&
    move.piece === 'p' &&
    CENTRE_PAWN_SQUARES.has(move.to) &&
    before.attackers(to, other(side)).length > before.attackers(to, side).length &&
    (cp === null || cp >= -75);
  if (pawnOffered) motifs.push('gambit');
  if (move.piece === 'q' && opening && minorsHome >= 2) motifs.push('earlyQueenMove');
  const wingPawnTooSoon =
    move.piece === 'p' && /^[abgh]/.test(move.to) && opening && minorsHome >= 3 && !move.captured;
  if (wingPawnTooSoon && scored && loss > 40) motifs.push('antiPrinciple');

  const input: RuleInput = {
    rank,
    loss,
    quality,
    motifs: new Set(motifs),
    san: move.san,
    cp,
    playRatePct: params.playRatePct ?? 0,
  };
  const chosenBadge = BADGE_RULES.find(([, holds]) => holds(input))?.[0] ?? null;
  const note = NOTES.find((n) => n.when(input));

  return {
    quality,
    badge: chosenBadge,
    insightTitle: note ? note.title(side) : DEFAULT_NOTE.title,
    coachDescription: note ? note.text : DEFAULT_NOTE.text,
    coachParams: note?.params?.(move),
    motifs,
  };
}

export interface EnrichedCandidate extends CandidateMoveRecommendation {
  /** Share of games at this position (at the chosen rating) that went this way; null without games. */
  humanProbabilityPct: number | null;
  /** 0..100 of the next opponent replies (by games) you have prepared; null when there is no game data. */
  replyCoveragePct: number | null;
  replyCoverageState: 'none' | 'partial' | 'ready';
  openingLabel: string | null;
  ecoCode: string | null;
  isBookMove: boolean;
  heuristic: MoveHeuristicAnalysis;
}

/**
 * Adds to each candidate move:
 * 1) the share of games at the chosen rating that went this way ("Probability")
 * 2) how many of the opponent's next replies (by games) the repertoire answers ("Coverage")
 * 3) engine quality, badge and explanation from `analyzeMoveHeuristics`
 */
export function enrichCandidates(
  candidates: CandidateMoveRecommendation[],
  currentFen: string,
  targetElo: number,
  dag: RepertoireDAG,
  repertoireId: string,
  repertoireColor: ChessColor,
  engineEval?: PositionEngineEval | null,
  customExplorer?: ExplorerResult | null
): EnrichedCandidate[] {
  if (candidates.length === 0) return [];

  let turn: 'w' | 'b' = 'w';
  try {
    turn = new Chess(currentFen).turn();
  } catch {}
  const turnSign = turn === 'w' ? 1 : -1;
  const chessbookBracket = eloToChessbookBracket(targetElo);

  // Extract engine lines mapped from side-to-move perspective
  const engineScoreBySan = new Map<string, { cp: number | null; mate: number | null }>();
  let bestEngineCp: number | null = null;
  let secondBestEngineCp: number | null = null;
  let bestEngineSan: string | null = null;

  if (engineEval?.topLines && engineEval.topLines.length > 0) {
    const sorted = [...engineEval.topLines].sort((a, b) => a.pvIndex - b.pvIndex);
    for (let i = 0; i < sorted.length; i++) {
      const l = sorted[i];
      const cpFromSide = l.scoreCp * turnSign;
      if (i === 0) {
        bestEngineCp = cpFromSide;
        bestEngineSan = l.moveSan ?? null;
      }
      if (i === 1) secondBestEngineCp = cpFromSide;
      if (l.moveSan) {
        engineScoreBySan.set(l.moveSan, {
          cp: cpFromSide,
          mate: l.mate !== null ? l.mate * turnSign : null,
        });
      }
    }
  }

  // Fallback best score from candidates
  const candidateCps = candidates
    .map((c) => (c.evalCp !== undefined ? c.evalCp * turnSign : null))
    .filter((v): v is number => v !== null);
  const fallbackBestCp =
    bestEngineCp ?? (candidateCps.length > 0 ? Math.max(...candidateCps) : null);

  // Probability is the real share of games at the selected rating (the explorer data the
  // candidates were ranked with). Moves without games have no known probability.
  const withGames = candidates.filter((m) => m.totalGames > 0);
  const gamesSum = withGames.reduce((acc, m) => acc + m.totalGames, 0);

  return candidates.map((m, idx) => {
    const humanProbabilityPct =
      m.totalGames > 0 && gamesSum > 0 ? Number(((m.totalGames / gamesSum) * 100).toFixed(1)) : null;
    const engineInfo = engineScoreBySan.get(m.san);
    const cpSide =
      engineInfo?.cp ?? (m.evalCp !== undefined ? m.evalCp * turnSign : null);

    // Compute subtree coverage + universal 3,865-line ECO book recognition
    let replyCoveragePct: number | null = 0;
    let replyCoverageState: 'none' | 'partial' | 'ready' = 'none';
    const bookHit = lookupOpeningAfterMove(currentFen, m.san);
    let openingLabel: string | null = bookHit?.name ?? null;
    let ecoCode: string | null = bookHit?.eco ?? null;
    let isBookMove = Boolean(bookHit);

    try {
      const childBoard = new Chess(currentFen);
      const mv = childBoard.move(m.san);
      if (mv) {
        const afterFen = childBoard.fen();
        const afterNodeId = fenToNodeId(afterFen);
        if (!openingLabel) {
          const openingAfter = lookupOpeningByFen(afterFen);
          if (openingAfter) {
            openingLabel = openingAfter.name;
            ecoCode = openingAfter.eco;
            isBookMove = true;
          }
        }

        const isCurrentUserTurn = (turn === 'w' ? 'white' : 'black') === repertoireColor;
        const childEdges = dag.getEdgesFrom(afterNodeId, repertoireId);

        if (!isCurrentUserTurn) {
          // Opponent moved -> check the prepared reply and the opponent's replies one move deeper
          if (childEdges.length > 0) {
            replyCoverageState = 'partial';
            const userReplyEdge = childEdges[0];
            try {
              const grandBoard = new Chess(afterFen);
              const replyMove = grandBoard.move(userReplyEdge.san);
              if (replyMove) {
                const afterReplyFen = grandBoard.fen();
                const afterReplyNodeId = fenToNodeId(afterReplyFen);
                const oppNextBook = getMasterBookData(afterReplyFen, chessbookBracket);

                if (oppNextBook && oppNextBook.moves.length > 0) {
                  const totalNext = Math.max(
                    1,
                    oppNextBook.moves.reduce((acc, bm) => acc + bm.white + bm.draws + bm.black, 0)
                  );
                  const grandChildren = dag.getEdgesFrom(afterReplyNodeId, repertoireId);
                  let coveredGames = 0;
                  for (const bm of oppNextBook.moves) {
                    const oppBranchEdge = grandChildren.find((e) => e.san === bm.san);
                    if (oppBranchEdge) {
                      const hasCounter =
                        dag.getEdgesFrom(oppBranchEdge.toNodeId, repertoireId).length > 0;
                      if (hasCounter) {
                        coveredGames += bm.white + bm.draws + bm.black;
                      }
                    }
                  }
                  const deepPct = Math.round((coveredGames / totalNext) * 100);
                  replyCoveragePct = deepPct;
                  replyCoverageState = deepPct >= 85 ? 'ready' : 'partial';
                } else {
                  // Your reply is saved; there is no game data to measure what comes next.
                  replyCoveragePct = null;
                  replyCoverageState = 'partial';
                }
              } else {
                replyCoveragePct = null;
              }
            } catch {
              replyCoveragePct = null;
            }
          }
        } else {
          // User's own move -> check if saved in repertoire and how many opponent replies are covered
          if (m.isSavedInRepertoire) {
            const oppBook = getMasterBookData(afterFen, chessbookBracket);
            if (oppBook && oppBook.moves.length > 0) {
              const total = Math.max(
                1,
                oppBook.moves.reduce((acc, bm) => acc + bm.white + bm.draws + bm.black, 0)
              );
              let covered = 0;
              for (const bm of oppBook.moves) {
                const branch = childEdges.find((e) => e.san === bm.san);
                if (branch && dag.getEdgesFrom(branch.toNodeId, repertoireId).length > 0) {
                  covered += bm.white + bm.draws + bm.black;
                }
              }
              replyCoveragePct = Math.round((covered / total) * 100);
              replyCoverageState = replyCoveragePct >= 85 ? 'ready' : replyCoveragePct > 0 ? 'partial' : 'none';
            } else {
              replyCoveragePct = null;
              replyCoverageState = 'partial';
            }
          }
        }
      }
    } catch {}

    const heuristic = analyzeMoveHeuristics({
      fen: currentFen,
      sanOrUci: m.san,
      rankIndex: idx,
      cpFromSide: cpSide,
      bestCpFromSide: fallbackBestCp,
      secondBestCpFromSide: secondBestEngineCp,
      mateFromSide: engineInfo?.mate ?? (m.mate !== undefined && m.mate !== null ? m.mate * turnSign : null),
      playRatePct: m.playRatePct,
      isEngineBest: bestEngineSan !== null && bestEngineSan === m.san,
    });

    return {
      ...m,
      humanProbabilityPct,
      replyCoveragePct,
      replyCoverageState,
      openingLabel,
      ecoCode,
      isBookMove,
      heuristic,
    };
  });
}

// ============================================================================
// ON-BOARD EVALUATION LABELS
// ============================================================================

export interface HeatmapSquareTag {
  square: string;
  label: string;
  color: string;
  scorePawns: number;
}

/** Red (worst of the shown moves) → yellow → green (best). */
const HEAT_STOPS: Array<[number, [number, number, number]]> = [
  [0, [220, 38, 38]],
  [0.5, [202, 175, 22]],
  [1, [22, 163, 74]],
];

function heatColor(t: number): string {
  const x = Math.max(0, Math.min(1, t));
  let i = 0;
  while (i < HEAT_STOPS.length - 2 && x > HEAT_STOPS[i + 1][0]) i++;
  const [x0, c0] = HEAT_STOPS[i];
  const [x1, c1] = HEAT_STOPS[i + 1];
  const k = (x - x0) / (x1 - x0);
  const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${c0.map((v, j) => hex(v + (c1[j] - v) * k)).join('')}`;
}

/** Colours a list of scores relative to each other; all equal → the middle colour. */
function relativeColors(scores: number[]): (score: number) => string {
  const lo = Math.min(...scores);
  const hi = Math.max(...scores);
  if (!(hi - lo > 1e-6)) return () => heatColor(0.5);
  return (s) => heatColor((s - lo) / (hi - lo));
}

function pawnsLabel(whiteCp: number): string {
  const pawns = whiteCp / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/**
 * Engine scores written on the board:
 * - nothing selected → on each piece, the score of its best analysed move
 * - a piece selected → on each square it can go to, the score of that move
 * Only moves Stockfish analysed (or that mate at once) get a label; nothing is estimated.
 */
export function computeHeatmapSquares(
  fen: string,
  selectedSquare: string | null,
  engineEval?: PositionEngineEval | null,
  liveLines?: LiveEngineLine[]
): HeatmapSquareTag[] {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return [];
  }
  const legal = chess.moves({ verbose: true }) as Move[];
  if (legal.length === 0) return [];

  const sign = chess.turn() === 'w' ? 1 : -1;
  const whiteCpByUci = new Map<string, number>();
  for (const l of liveLines ?? []) if (l.pv[0]) whiteCpByUci.set(l.pv[0], l.scoreCp);
  for (const l of engineEval?.topLines ?? []) {
    if (l.moveUci && !whiteCpByUci.has(l.moveUci)) whiteCpByUci.set(l.moveUci, l.scoreCp);
  }

  type Scored = { from: string; to: string; whiteCp: number; mine: number };
  const scored: Scored[] = [];
  for (const m of legal) {
    let whiteCp = whiteCpByUci.get(`${m.from}${m.to}${m.promotion ?? ''}`);
    if (whiteCp === undefined) {
      const next = new Chess(fen);
      next.move(m);
      if (next.isCheckmate()) whiteCp = 2900 * sign;
    }
    if (whiteCp !== undefined) scored.push({ from: m.from, to: m.to, whiteCp, mine: whiteCp * sign });
  }
  if (scored.length === 0) return [];

  const bestBy = (items: Scored[], key: 'from' | 'to') => {
    const best = new Map<string, Scored>();
    for (const it of items) {
      const prev = best.get(it[key]);
      if (!prev || it.mine > prev.mine) best.set(it[key], it);
    }
    return [...best.values()];
  };

  const fromSelected = selectedSquare ? scored.filter((s) => s.from === selectedSquare) : [];
  const key: 'from' | 'to' = fromSelected.length > 0 ? 'to' : 'from';
  const list = bestBy(fromSelected.length > 0 ? fromSelected : scored, key);
  const color = relativeColors(list.map((i) => i.mine));
  return list.map((i) => ({
    square: i[key],
    label: pawnsLabel(i.whiteCp),
    color: color(i.mine),
    scorePawns: i.whiteCp / 100,
  }));
}
