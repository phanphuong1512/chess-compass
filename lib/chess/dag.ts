import { Chess } from 'chess.js';
import type { Repertoire, RepertoireNode, RepertoireEdge, MoveAnnotation, NAGSymbol } from '@/types/chess';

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

  // Export an entire repertoire to standard PGN with variations (RAV) and comments/NAGs
  exportToPgn(repertoire: Repertoire): string {
    const rootId = fenToNodeId(STARTING_FEN);
    const visited = new Set<string>();

    const formatBranch = (
      nodeId: string,
      ply: number,
      forceMoveNumber: boolean
    ): string => {
      if (visited.has(`${nodeId}:${ply}`) || ply > 80) return '';
      visited.add(`${nodeId}:${ply}`);

      const edges = this.getEdgesFrom(nodeId, repertoire.id);
      if (edges.length === 0) return '';

      const parts: string[] = [];
      const mainEdge = edges[0];
      const moveNum = Math.floor(ply / 2) + 1;
      const isWhite = ply % 2 === 0;

      const formatMoveText = (edge: RepertoireEdge, needNum: boolean): string => {
        const prefix = isWhite ? `${moveNum}. ` : needNum ? `${moveNum}... ` : '';
        const nag = edge.annotation?.nag ? ` $${NAG_TO_CODE[edge.annotation.nag] ?? 1}` : '';
        const comment = edge.annotation?.comment?.trim()
          ? ` {${edge.annotation.comment.trim().replace(/[{}]/g, '')}}`
          : '';
        return `${prefix}${edge.san}${nag}${comment}`;
      };

      parts.push(formatMoveText(mainEdge, forceMoveNumber));

      // Sidelines in parentheses after the main move at the same ply
      for (let i = 1; i < edges.length; i++) {
        const alt = edges[i];
        const altMoveText = formatMoveText(alt, true);
        const altCont = formatBranch(alt.toNodeId, ply + 1, !isWhite);
        parts.push(`(${altMoveText}${altCont ? ` ${altCont}` : ''})`);
      }

      const mainCont = formatBranch(
        mainEdge.toNodeId,
        ply + 1,
        edges.length > 1 || !isWhite ? (edges.length > 1 ? true : false) : false
      );
      if (mainCont) parts.push(mainCont);

      return parts.join(' ');
    };

    const body = formatBranch(rootId, 0, true);
    const headers = [
      `[Event "${repertoire.name.replace(/"/g, "'")}"]`,
      `[Site "ChessCompass"]`,
      `[Date "${new Date(repertoire.createdAt || Date.now()).toISOString().slice(0, 10).replace(/-/g, '.')}"]`,
      `[White "${repertoire.color === 'white' ? 'Player' : 'Opponent'}"]`,
      `[Black "${repertoire.color === 'black' ? 'Player' : 'Opponent'}"]`,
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
