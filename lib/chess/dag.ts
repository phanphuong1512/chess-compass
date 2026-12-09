import { Chess } from 'chess.js';
import type { Repertoire, RepertoireNode, RepertoireEdge, MoveAnnotation, NAGSymbol } from '@/types/chess';
import { lookupOpeningByFen } from './openings';

// Normalize FEN by stripping half-move clock and full-move number
// This ensures transpositions converge to the same node
export function normalizeFen(fen: string): string {
  const parts = fen.split(' ');
  // Keep only: piece placement, active color, castling, en passant
  return parts.slice(0, 4).join(' ');
}

// Generate a deterministic node ID from a FEN
export function fenToNodeId(fen: string): string {
  return normalizeFen(fen);
}

/**
 * One move per (position, repertoire, SAN). The same move can reach the client twice
 * (seeded twice, stored with differently normalised FENs, merged from two loads); every
 * copy would double each line through it, so only the first copy is kept.
 */
export function dedupeEdges<T extends Pick<RepertoireEdge, 'fromNodeId' | 'repertoireId' | 'san'>>(
  edges: readonly T[]
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const e of edges) {
    const key = `${e.repertoireId}\u0000${e.fromNodeId}\u0000${e.san}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out;
}

const NAG_TO_CODE: Record<NAGSymbol, number> = {
  '!': 1,
  '?': 2,
  '!!': 3,
  '??': 4,
  '!?': 5,
  '?!': 6,
};

// DAG Manager class for repertoire operations
export class RepertoireDAG {
  private nodes: Map<string, RepertoireNode> = new Map();
  private edges: Map<string, RepertoireEdge[]> = new Map(); // fromNodeId -> edges
  private reverseEdges: Map<string, RepertoireEdge[]> = new Map(); // toNodeId -> edges

  constructor(
    initialNodes?: RepertoireNode[],
    initialEdges?: RepertoireEdge[]
  ) {
    if (initialNodes) {
      for (const node of initialNodes) {
        this.nodes.set(node.id, node);
      }
    }
    if (initialEdges) {
      for (const edge of initialEdges) {
        this.addEdgeInternal(edge);
      }
    }
  }

  private addEdgeInternal(edge: RepertoireEdge): void {
    const fromEdges = this.edges.get(edge.fromNodeId) ?? [];
    // The same move stored twice (e.g. seeded twice) must not double every path through it.
    if (fromEdges.some((e) => e.repertoireId === edge.repertoireId && e.san === edge.san)) return;
    fromEdges.push(edge);
    this.edges.set(edge.fromNodeId, fromEdges);

    const toEdges = this.reverseEdges.get(edge.toNodeId) ?? [];
    toEdges.push(edge);
    this.reverseEdges.set(edge.toNodeId, toEdges);
  }

  // Add a move to the repertoire - handles transpositions automatically
  addMove(
    fromFen: string,
    san: string,
    repertoireId: string,
    annotation?: MoveAnnotation
  ): { node: RepertoireNode; edge: RepertoireEdge; isTransposition: boolean } {
    const chess = new Chess(fromFen);
    const move = chess.move(san);
    if (!move) throw new Error(`Invalid move: ${san} from ${fromFen}`);

    const fromNodeId = fenToNodeId(fromFen);
    const resultFen = chess.fen();
    const toNodeId = fenToNodeId(resultFen);

    // Ensure from-node exists
    if (!this.nodes.has(fromNodeId)) {
      this.nodes.set(fromNodeId, {
        id: fromNodeId,
        fen: fromFen,
        comments: '',
        annotations: [],
      });
    }

    // Check if target node already exists (transposition!)
    const isTransposition = this.nodes.has(toNodeId);
    if (!isTransposition) {
      this.nodes.set(toNodeId, {
        id: toNodeId,
        fen: resultFen,
        comments: '',
        annotations: [],
      });
    }

    // Check if this exact edge already exists in THIS repertoire
    const existingEdges = this.edges.get(fromNodeId) ?? [];
    const existingEdge = existingEdges.find(
      (e) =>
        e.toNodeId === toNodeId &&
        e.san === move.san &&
        e.repertoireId === repertoireId
    );
    if (existingEdge) {
      if (annotation) {
        existingEdge.annotation = { ...existingEdge.annotation, ...annotation };
      }
      return { node: this.nodes.get(toNodeId)!, edge: existingEdge, isTransposition };
    }

    const repEdgesCount = existingEdges.filter((e) => e.repertoireId === repertoireId).length;
    const edge: RepertoireEdge = {
      fromNodeId,
      toNodeId,
      san: move.san,
      uci: move.from + move.to + (move.promotion ?? ''),
      repertoireId,
      sortOrder: repEdgesCount,
      ...(annotation && (annotation.comment || annotation.nag || annotation.arrows)
        ? { annotation }
        : {}),
    };

    this.addEdgeInternal(edge);

    return { node: this.nodes.get(toNodeId)!, edge, isTransposition };
  }

  // Get node by ID
  getNode(nodeId: string): RepertoireNode | undefined {
    return this.nodes.get(nodeId);
  }

  // Get all outgoing edges from a node (optionally scoped to repertoireId, sorted by sortOrder)
  getEdgesFrom(nodeId: string, repertoireId?: string): RepertoireEdge[] {
    const raw = this.edges.get(nodeId) ?? [];
    const filtered = repertoireId ? raw.filter((e) => e.repertoireId === repertoireId) : raw;
    return [...filtered].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }

  // Get all incoming edges to a node (optionally scoped to repertoireId)
  getEdgesTo(nodeId: string, repertoireId?: string): RepertoireEdge[] {
    const raw = this.reverseEdges.get(nodeId) ?? [];
    return repertoireId ? raw.filter((e) => e.repertoireId === repertoireId) : raw;
  }

  // Get all nodes
  getAllNodes(): RepertoireNode[] {
    return Array.from(this.nodes.values());
  }

  // Get all edges (optionally scoped to repertoireId)
  getAllEdges(repertoireId?: string): RepertoireEdge[] {
    const allEdges: RepertoireEdge[] = [];
    for (const edges of this.edges.values()) {
      for (const e of edges) {
        if (!repertoireId || e.repertoireId === repertoireId) {
          allEdges.push(e);
        }
      }
    }
    return allEdges;
  }

  // Check if a node is a leaf (no outgoing edges)
  isLeaf(nodeId: string, repertoireId?: string): boolean {
    return this.getEdgesFrom(nodeId, repertoireId).length === 0;
  }

  // Get all leaf nodes
  getLeafNodes(repertoireId?: string): RepertoireNode[] {
    return this.getAllNodes().filter((node) => this.isLeaf(node.id, repertoireId));
  }

  // Get the main line from root to a specific depth
  getMainLine(rootFen: string, maxDepth: number = 50, repertoireId?: string): RepertoireEdge[] {
    const line: RepertoireEdge[] = [];
    let currentId = fenToNodeId(rootFen);
    const visited = new Set<string>();

    for (let i = 0; i < maxDepth; i++) {
      if (visited.has(currentId)) break;
      visited.add(currentId);
      const edges = this.getEdgesFrom(currentId, repertoireId);
      if (edges.length === 0) break;
      const mainEdge = edges.reduce((a, b) => (a.sortOrder < b.sortOrder ? a : b));
      line.push(mainEdge);
      currentId = mainEdge.toNodeId;
    }

    return line;
  }

  // Get all variations from a position
  getVariations(nodeId: string, repertoireId?: string): RepertoireEdge[][] {
    const variations: RepertoireEdge[][] = [];
    const edges = this.getEdgesFrom(nodeId, repertoireId);

    for (const edge of edges) {
      const subLine = this.getMainLine(this.nodes.get(edge.toNodeId)?.fen ?? '', 50, repertoireId);
      variations.push([edge, ...subLine]);
    }

    return variations;
  }

  // Promote a variation edge to Main Line (sortOrder = 0)
  promoteVariation(fromNodeId: string, san: string, repertoireId: string): RepertoireEdge[] {
    const siblings = (this.edges.get(fromNodeId) ?? []).filter(
      (e) => e.repertoireId === repertoireId
    );
    const target = siblings.find((e) => e.san === san);
    if (!target) return [];

    const ordered = [target, ...siblings.filter((e) => e.san !== san).sort((a, b) => a.sortOrder - b.sortOrder)];
    ordered.forEach((edge, idx) => {
      edge.sortOrder = idx;
    });
    return ordered;
  }

  // Update comment / NAG on a specific edge
  updateEdgeAnnotation(
    fromNodeId: string,
    san: string,
    repertoireId: string,
    annotation: MoveAnnotation
  ): RepertoireEdge | null {
    const edges = this.edges.get(fromNodeId) ?? [];
    const target = edges.find((e) => e.san === san && e.repertoireId === repertoireId);
    if (!target) return null;
    target.annotation = annotation;
    return target;
  }

  // Remove a move (edge) and any orphaned descendant subtree (scoped to repertoireId if provided)
  removeEdge(
    fromNodeId: string,
    toNodeId: string,
    san: string,
    repertoireId?: string
  ): RepertoireEdge[] {
    const removed: RepertoireEdge[] = [];
    const matchesTarget = (e: RepertoireEdge) =>
      e.fromNodeId === fromNodeId &&
      e.toNodeId === toNodeId &&
      e.san === san &&
      (!repertoireId || e.repertoireId === repertoireId);

    const fromEdges = this.edges.get(fromNodeId) ?? [];
    for (const e of fromEdges) {
      if (matchesTarget(e)) removed.push(e);
    }
    this.edges.set(fromNodeId, fromEdges.filter((e) => !matchesTarget(e)));

    const revEdges = this.reverseEdges.get(toNodeId) ?? [];
    this.reverseEdges.set(toNodeId, revEdges.filter((e) => !matchesTarget(e)));

    // If target node has no more incoming edges (in that repertoire or overall), clean up subtree
    const remainingIncoming = (this.reverseEdges.get(toNodeId) ?? []).filter(
      (e) => !repertoireId || e.repertoireId === repertoireId
    );
    if (remainingIncoming.length === 0 && toNodeId !== fenToNodeId(STARTING_FEN)) {
      this.removeSubtree(toNodeId, repertoireId, removed);
    }

    return removed;
  }

  // Remove a node's repertoire subtree when orphaned
  private removeSubtree(
    nodeId: string,
    repertoireId?: string,
    removed: RepertoireEdge[] = []
  ): void {
    const outgoing = this.edges.get(nodeId) ?? [];
    const toRemove = outgoing.filter((e) => !repertoireId || e.repertoireId === repertoireId);
    const keepOutgoing = repertoireId
      ? outgoing.filter((e) => e.repertoireId !== repertoireId)
      : [];

    if (keepOutgoing.length === 0) {
      this.edges.delete(nodeId);
    } else {
      this.edges.set(nodeId, keepOutgoing);
    }

    for (const edge of toRemove) {
      removed.push(edge);
      const revEdges = this.reverseEdges.get(edge.toNodeId) ?? [];
      const remainingRev = revEdges.filter(
        (e) => !(e.fromNodeId === nodeId && (!repertoireId || e.repertoireId === repertoireId))
      );
      this.reverseEdges.set(edge.toNodeId, remainingRev);

      const remainingRepIncoming = remainingRev.filter(
        (e) => !repertoireId || e.repertoireId === repertoireId
      );
      if (remainingRepIncoming.length === 0 && edge.toNodeId !== fenToNodeId(STARTING_FEN)) {
        this.removeSubtree(edge.toNodeId, repertoireId, removed);
      }
    }

    if (!repertoireId || (this.edges.get(nodeId)?.length ?? 0) === 0 && (this.reverseEdges.get(nodeId)?.length ?? 0) === 0) {
      this.nodes.delete(nodeId);
    }
  }

  // Export an entire repertoire to standard PGN with Chessbook trim/full transposition handling, RAV variations, and ECO headers
  exportToPgn(
    repertoire: Repertoire,
    options: { format?: 'trim' | 'full'; includeComments?: boolean } = {}
  ): string {
    const format = options.format ?? 'trim';
    const includeComments = options.includeComments ?? true;
    const rootId = fenToNodeId(STARTING_FEN);
    const expandedNodes = new Set<string>();

    const getMergedComment = (edge: RepertoireEdge): string => {
      if (!includeComments) return '';
      const edgeComment = edge.annotation?.comment?.trim() || '';
      const targetNodeComment = this.nodes.get(edge.toNodeId)?.comments?.trim() || '';
      const combined =
        edgeComment && targetNodeComment && edgeComment !== targetNodeComment
          ? `${edgeComment} — ${targetNodeComment}`
          : edgeComment || targetNodeComment;
      return combined.replace(/[{}]/g, '').trim();
    };

    const formatMoveToken = (
      edge: RepertoireEdge,
      ply: number,
      needNum: boolean,
      extraComment?: string
    ): { text: string; hasComment: boolean } => {
      const moveNum = Math.floor(ply / 2) + 1;
      const isWhite = ply % 2 === 0;
      const prefix = isWhite ? `${moveNum}. ` : needNum ? `${moveNum}... ` : '';
      const nag =
        includeComments && edge.annotation?.nag
          ? ` $${NAG_TO_CODE[edge.annotation.nag] ?? 1}`
          : '';
      const baseComment = getMergedComment(edge);
      const commentText = extraComment
        ? baseComment
          ? `${baseComment} (${extraComment})`
          : extraComment
        : baseComment;
      const comment = commentText ? ` {${commentText}}` : '';
      return {
        text: `${prefix}${edge.san}${nag}${comment}`,
        hasComment: Boolean(commentText),
      };
    };

    const formatBranch = (
      nodeId: string,
      ply: number,
      forceMoveNumber: boolean,
      pathVisited: Set<string>
    ): string => {
      if (ply > 80) return '';

      const edges = this.getEdgesFrom(nodeId, repertoire.id);
      if (edges.length === 0) return '';

      const [mainEdge, ...sidelines] = edges;
      const parts: string[] = [];

      const mainIsCycle = pathVisited.has(mainEdge.toNodeId);
      const mainAlreadyExpanded =
        format === 'trim' && expandedNodes.has(mainEdge.toNodeId);
      const mainTok = formatMoveToken(
        mainEdge,
        ply,
        forceMoveNumber,
        mainAlreadyExpanded ? 'Transposes' : undefined
      );
      parts.push(mainTok.text);

      let hadSideline = false;
      for (const alt of sidelines) {
        if (pathVisited.has(alt.toNodeId)) continue;
        const altAlreadyExpanded = format === 'trim' && expandedNodes.has(alt.toNodeId);
        const altTok = formatMoveToken(
          alt,
          ply,
          true,
          altAlreadyExpanded ? 'Transposes' : undefined
        );

        let altCont = '';
        if (!altAlreadyExpanded) {
          const altPath = new Set(pathVisited);
          altPath.add(alt.toNodeId);
          expandedNodes.add(alt.toNodeId);
          altCont = formatBranch(alt.toNodeId, ply + 1, altTok.hasComment, altPath);
        }

        parts.push(`(${altTok.text}${altCont ? ` ${altCont}` : ''})`);
        hadSideline = true;
      }

      if (!mainIsCycle && !mainAlreadyExpanded) {
        const nextPath = new Set(pathVisited);
        nextPath.add(mainEdge.toNodeId);
        expandedNodes.add(mainEdge.toNodeId);
        // After a comment or RAV variation, Black's next move requires `N...` numbering
        const nextNeedsNumber = mainTok.hasComment || hadSideline;
        const mainCont = formatBranch(
          mainEdge.toNodeId,
          ply + 1,
          nextNeedsNumber,
          nextPath
        );
        if (mainCont) parts.push(mainCont);
      }

      return parts.join(' ');
    };

    const rootVisited = new Set<string>([rootId]);
    expandedNodes.add(rootId);
    const body = formatBranch(rootId, 0, true, rootVisited);

    // Detect deepest ECO opening along mainline
    let detectedEco: { eco: string; name: string } | null = null;
    const mainline = this.getMainLine(STARTING_FEN, 40, repertoire.id);
    for (let i = mainline.length - 1; i >= 0; i--) {
      const node = this.nodes.get(mainline[i].toNodeId);
      if (node) {
        const hit = lookupOpeningByFen(node.fen);
        if (hit) {
          detectedEco = hit;
          break;
        }
      }
    }

    const headers = [
      `[Event "${repertoire.name.replace(/"/g, "'")}"]`,
      `[Site "ChessCompass"]`,
      `[Date "${new Date(repertoire.createdAt || Date.now()).toISOString().slice(0, 10).replace(/-/g, '.')}"]`,
      `[White "${repertoire.color === 'white' ? 'Player' : 'Opponent'}"]`,
      `[Black "${repertoire.color === 'black' ? 'Player' : 'Opponent'}"]`,
      ...(detectedEco
        ? [
            `[ECO "${detectedEco.eco}"]`,
            `[Opening "${detectedEco.name.replace(/"/g, "'")}"]`,
          ]
        : []),
      `[Result "*"]`,
    ];

    return `${headers.join('\n')}\n\n${body ? `${body} ` : ''}*`;
  }

  // Count total positions
  get nodeCount(): number {
    return this.nodes.size;
  }

  // Count total moves
  get edgeCount(): number {
    let count = 0;
    for (const edges of this.edges.values()) {
      count += edges.length;
    }
    return count;
  }
}

// Starting FEN for standard chess
export const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
