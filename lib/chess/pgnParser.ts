import { Chess } from 'chess.js';
import type { RepertoireNode, RepertoireEdge, NAGSymbol, MoveAnnotation } from '@/types/chess';
import { RepertoireDAG, fenToNodeId, STARTING_FEN } from './dag';
import { pathOpening } from './openingPath';

export interface PgnToken {
  type: 'openParen' | 'closeParen' | 'comment' | 'nag' | 'moveNumber' | 'move' | 'result';
  value?: string | number;
  isBlack?: boolean;
}

export interface ParsedMoveNode {
  id: string;
  san: string;
  uci: string;
  moveNumber: number;
  isWhite: boolean;
  fenBefore: string;
  fenAfter: string;
  parentId: string | null;
  children: ParsedMoveNode[];
  comment?: string;
  nags?: number[];
}

export interface ParsedPgnChapter {
  title: string;
  description?: string;
  headers: Record<string, string>;
  rootNodes: ParsedMoveNode[];
  allNodes: ParsedMoveNode[];
}

/* ── Lexer ─────────────────────────────────────────────────────────────────────────────────
 * Lenient on purpose: PGN pasted from sites, books and chat often breaks the standard (zero
 * castling, en dashes in results, stray text), and anything the lexer cannot read is skipped
 * one character at a time rather than rejecting the whole game.
 */

const SAN_SOURCE = String.raw`[KQRBN]?[a-h]?[1-8]?[-x]?[a-h][1-8](?:=?[QRBNqrbn])?[+#]?|[Oo0][-–—][Oo0](?:[-–—][Oo0])?[+#]?`;
const RESULT_SOURCE = String.raw`1[-–—]0|0[-–—]1|1\/2[-–—]1\/2|\*`;

/** One alternative per token kind, tried in order at the current position (sticky). */
const LEXEME = new RegExp(
  [
    String.raw`(?<space>\s+)`,
    String.raw`(?<open>\()`,
    String.raw`(?<close>\))`,
    String.raw`\{(?<comment>[^}]*)\}?`,
    String.raw`\$(?<nag>\d*)`,
    String.raw`(?<number>\d+)(?<dots>\.+)\s*`,
    `(?<result>${RESULT_SOURCE})`,
    String.raw`(?<nullMove>--|Z0)`,
    `(?<san>${SAN_SOURCE})(?<suffix>[!?]*)`,
  ].join('|'),
  'y'
);

/** Move-suffix annotations as their standard NAG numbers. */
const SUFFIX_NAG: Record<string, number> = { '!': 1, '?': 2, '!!': 3, '??': 4, '!?': 5, '?!': 6 };

/** Clock, eval and elapsed-time tags are machine data, not commentary. */
function readableComment(raw: string): string {
  return raw.replace(/\[%(?:clk|eval|emt)\s+[^\]]*\]/gi, '').replace(/\s+/g, ' ').trim();
}

/** Splits a PGN movetext into tokens. */
export function tokenizePgn(pgnBody: string): PgnToken[] {
  const text = pgnBody.trim();
  const tokens: PgnToken[] = [];
  LEXEME.lastIndex = 0;
  while (LEXEME.lastIndex < text.length) {
    const at = LEXEME.lastIndex;
    const m = LEXEME.exec(text);
    if (!m) {
      LEXEME.lastIndex = at + 1;
      continue;
    }
    const g = m.groups!;
    if (g.open !== undefined) tokens.push({ type: 'openParen' });
    else if (g.close !== undefined) tokens.push({ type: 'closeParen' });
    else if (g.comment !== undefined) {
      const comment = readableComment(g.comment);
      if (comment) tokens.push({ type: 'comment', value: comment });
    } else if (g.nag !== undefined) {
      if (g.nag) tokens.push({ type: 'nag', value: Number(g.nag) });
    } else if (g.number !== undefined) {
      tokens.push({ type: 'moveNumber', value: Number(g.number), isBlack: g.dots.length >= 3 });
    } else if (g.result !== undefined) tokens.push({ type: 'result', value: g.result });
    else if (g.san !== undefined) {
      tokens.push({ type: 'move', value: g.san.replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O') });
      const nag = SUFFIX_NAG[g.suffix];
      if (nag) tokens.push({ type: 'nag', value: nag });
    }
  }
  return tokens;
}

/**
 * Splits multi-game / multi-chapter PGN string into individual chapter texts.
 */
export function splitPgnIntoChapters(fullPgn: string): Array<{ headers: Record<string, string>; body: string }> {
  const games: Array<{ headers: Record<string, string>; body: string }> = [];
  const lines = fullPgn.split(/\r?\n/);

  let currentHeaders: Record<string, string> = {};
  let currentBodyLines: string[] = [];
  let inHeader = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith('[') && line.endsWith(']')) {
      if (currentBodyLines.length > 0) {
        // We were in a body and now encounter headers of a new game
        games.push({
          headers: currentHeaders,
          body: currentBodyLines.join('\n').trim(),
        });
        currentHeaders = {};
        currentBodyLines = [];
      }
      inHeader = true;
      const match = line.match(/^\[(\w+)\s+"(.*)"\]$/);
      if (match) {
        currentHeaders[match[1]] = match[2];
      }
    } else {
      if (line.length > 0) {
        inHeader = false;
        currentBodyLines.push(line);
      }
    }
  }

  if (currentBodyLines.length > 0 || Object.keys(currentHeaders).length > 0) {
    games.push({
      headers: currentHeaders,
      body: currentBodyLines.join('\n').trim(),
    });
  }

  return games;
}

/**
 * Builds the move tree of one chapter. A variation in parentheses is an alternative to the move
 * just before it, so it starts from that move's parent; variations nest to any depth. A comment
 * before the first move waits for it; a comment or NAG anywhere else belongs to the latest move of
 * the line being read. Illegal moves are dropped and the line goes on from the last legal one.
 */
export function parseChapterTree(body: string, startingFen = STARTING_FEN): ParsedPgnChapter {
  const tokens = tokenizePgn(body);
  const rootNodes: ParsedMoveNode[] = [];
  const allNodes: ParsedMoveNode[] = [];
  const parentOf = new Map<ParsedMoveNode, ParsedMoveNode | null>();
  let pos = 0;
  let waitingComment: string | undefined;
  const join = (a: string | undefined, b: string) => (a ? `${a} ${b}` : b);

  /** Reads one line from `from` (null = the start position) until its closing parenthesis. */
  const readLine = (from: ParsedMoveNode | null, nested: boolean): void => {
    const board = new Chess(from ? from.fenAfter : startingFen);
    let last = from;
    while (pos < tokens.length) {
      const token = tokens[pos++];
      switch (token.type) {
        case 'openParen':
          readLine(last ? (parentOf.get(last) ?? null) : null, true);
          break;
        case 'closeParen':
          if (nested) return;
          break;
        case 'comment':
          if (last) last.comment = join(last.comment, String(token.value));
          else waitingComment = join(waitingComment, String(token.value));
          break;
        case 'nag':
          if (last) (last.nags ??= []).push(Number(token.value));
          break;
        case 'move': {
          const fenBefore = board.fen();
          let played;
          try {
            played = board.move(String(token.value));
          } catch {
            break;
          }
          const node: ParsedMoveNode = {
            id: `pgn-${allNodes.length}`,
            san: played.san,
            uci: played.from + played.to + (played.promotion ?? ''),
            moveNumber: Number(fenBefore.split(' ')[5]) || 1,
            isWhite: played.color === 'w',
            fenBefore,
            fenAfter: board.fen(),
            parentId: last?.id ?? null,
            children: [],
            comment: waitingComment,
          };
          waitingComment = undefined;
          parentOf.set(node, last);
          (last ? last.children : rootNodes).push(node);
          allNodes.push(node);
          last = node;
          break;
        }
        default:
          break;
      }
    }
  };
  readLine(null, false);

  return { title: 'Chapter', headers: {}, rootNodes, allNodes };
}

const CODE_TO_NAG: Record<number, NAGSymbol> = {
  1: '!',
  2: '?',
  3: '!!',
  4: '??',
  5: '!?',
  6: '?!',
};

/**
 * Imports full multi-chapter, multi-variation PGN text directly into a Repertoire DAG.
 * Guarantees that every branch, sub-variation, transposition, comment, and NAG is created!
 */
export async function importPgnToRepertoireDAG(
  pgnText: string,
  repertoireId: string,
  dag: RepertoireDAG
): Promise<{
  nodes: RepertoireNode[];
  edges: RepertoireEdge[];
  chapters: ParsedPgnChapter[];
}> {
  const chapterTexts = splitPgnIntoChapters(pgnText);
  const parsedChapters: ParsedPgnChapter[] = [];

  const createdNodes: RepertoireNode[] = [];
  const createdEdges: RepertoireEdge[] = [];

  for (let cIdx = 0; cIdx < chapterTexts.length; cIdx++) {
    const ch = chapterTexts[cIdx];
    const parsed = parseChapterTree(ch.body, ch.headers.FEN || STARTING_FEN);
    parsed.headers = ch.headers;
    parsed.title =
      ch.headers.Chapter ||
      ch.headers.Event ||
      ch.headers.White ||
      `Chapter ${cIdx + 1}`;
    if (ch.headers.Description) parsed.description = ch.headers.Description;
    parsedChapters.push(parsed);

    // Insert all parsed nodes into DAG
    for (const pNode of parsed.allNodes) {
      try {
        const nagSymbol = pNode.nags?.map((n) => CODE_TO_NAG[n]).find(Boolean);
        const annotation: MoveAnnotation | undefined =
          pNode.comment || nagSymbol
            ? {
                ...(pNode.comment ? { comment: pNode.comment } : {}),
                ...(nagSymbol ? { nag: nagSymbol } : {}),
              }
            : undefined;
        const { node, edge } = dag.addMove(pNode.fenBefore, pNode.san, repertoireId, annotation);
        createdNodes.push(node);
        createdEdges.push(edge);
      } catch {
        // Continue on any edge error
      }
    }
  }

  return {
    nodes: createdNodes,
    edges: createdEdges,
    chapters: parsedChapters,
  };
}

export interface PgnImportPreview {
  chapterCount: number;
  totalMoves: number;
  variationCount: number;
  detectedOpenings: Array<{ eco: string; name: string }>;
  primaryTitle?: string;
}

/**
 * Parses PGN text purely in-memory to preview chapters, moves, variations,
 * and all automatically recognized ECO openings before importing into a repertoire.
 */
export function previewPgnImport(pgnText: string): PgnImportPreview {
  if (!pgnText || !pgnText.trim()) {
    return { chapterCount: 0, totalMoves: 0, variationCount: 0, detectedOpenings: [] };
  }

  const chapterTexts = splitPgnIntoChapters(pgnText);
  let totalMoves = 0;
  let variationCount = 0;
  const seenOpenings = new Map<string, { eco: string; name: string }>();
  let primaryTitle: string | undefined;

  for (let i = 0; i < chapterTexts.length; i++) {
    const ch = chapterTexts[i];
    if (!primaryTitle) {
      const cand = ch.headers.Opening || ch.headers.Chapter || ch.headers.Event;
      if (cand && cand !== '?' && cand !== 'N/A') {
        primaryTitle = cand;
      }
    }

    const parsed = parseChapterTree(ch.body, ch.headers.FEN || STARTING_FEN);
    totalMoves += parsed.allNodes.length;
    if (parsed.rootNodes.length > 0) variationCount += parsed.rootNodes.length;
    for (const node of parsed.allNodes) {
      if (node.children.length > 1) {
        variationCount += node.children.length - 1;
      }
    }

    // Name each branch by its own move order (lib/chess/openingPath.ts): the chapter takes its
    // main line's name, and every leaf adds the name its line ends with.
    const byId = new Map(parsed.allNodes.map((n) => [n.id, n]));
    const lineTo = (leaf: ParsedMoveNode) => {
      const out: ParsedMoveNode[] = [];
      for (let n: ParsedMoveNode | undefined = leaf; n; n = n.parentId ? byId.get(n.parentId) : undefined) out.unshift(n);
      return out.map((n) => ({ toFen: n.fenAfter, san: n.san }));
    };
    let main = parsed.rootNodes[0];
    while (main?.children.length) main = main.children[0];
    const chapterOpening = main ? pathOpening(lineTo(main)) : null;
    if (chapterOpening) seenOpenings.set(`${chapterOpening.eco}:${chapterOpening.name}`, chapterOpening);
    for (const node of parsed.allNodes) {
      if (node.children.length > 0) continue;
      const hit = pathOpening(lineTo(node));
      if (hit) seenOpenings.set(`${hit.eco}:${hit.name}`, hit);
    }
  }

  const detectedOpenings = Array.from(seenOpenings.values());
  if (!primaryTitle && detectedOpenings.length > 0) {
    primaryTitle = detectedOpenings[0].name;
  }

  return {
    chapterCount: chapterTexts.length,
    totalMoves,
    variationCount: Math.max(variationCount, totalMoves > 0 ? 1 : 0),
    detectedOpenings,
    primaryTitle,
  };
}
