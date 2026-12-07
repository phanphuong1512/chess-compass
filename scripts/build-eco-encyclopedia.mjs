import fs from 'node:fs';
import path from 'node:path';
import { Chess } from 'chess.js';

const VOLUMES = ['a', 'b', 'c', 'd', 'e'];
const BASE_URL = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master';
const ROOT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function normalizeFen(fen) {
  return fen.split(' ').slice(0, 4).join(' ');
}

const ROOT_EPD = normalizeFen(ROOT_FEN);

async function main() {
  const rows = [];
  for (const vol of VOLUMES) {
    const url = `${BASE_URL}/${vol}.tsv`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
    }
    const text = await res.text();
    const lines = text.trim().split('\n').slice(1);
    for (const line of lines) {
      const [eco, name, pgn] = line.split('\t');
      if (eco && name && pgn) {
        rows.push({ eco: eco.trim(), name: name.trim(), pgn: pgn.trim() });
      }
    }
  }

  /** @type {Map<string, { epd: string; fullFen: string; eco: string; name: string; exact: number; minPly: number; moves: Map<string, { san: string; uci: string; targetEpd: string; weight: number }> }>} */
  const nodeMap = new Map();

  const ensureNode = (fullFen) => {
    const epd = normalizeFen(fullFen);
    let existing = nodeMap.get(epd);
    if (!existing) {
      existing = {
        epd,
        fullFen,
        eco: '',
        name: '',
        exact: 0,
        minPly: Infinity,
        moves: new Map(),
      };
      nodeMap.set(epd, existing);
    }
    return existing;
  };

  const rootNode = ensureNode(ROOT_FEN);
  rootNode.eco = 'A00';
  rootNode.name = 'Starting Position';
  rootNode.minPly = 0;

  let validCount = 0;
  for (const row of rows) {
    const chess = new Chess();
    const sans = row.pgn
      .replace(/\d+\.+\s*/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    let ok = true;
    for (const san of sans) {
      const fenBefore = chess.fen();
      let mv;
      try {
        mv = chess.move(san);
      } catch {
        ok = false;
        break;
      }
      if (!mv) {
        ok = false;
        break;
      }
      const parent = ensureNode(fenBefore);
      const afterFen = chess.fen();
      const child = ensureNode(afterFen);
      const uci = mv.from + mv.to + (mv.promotion || '');
      if (!parent.moves.has(mv.san)) {
        parent.moves.set(mv.san, {
          san: mv.san,
          uci,
          targetEpd: child.epd,
          weight: 1,
        });
      }
    }

    if (ok) {
      validCount++;
      const leaf = ensureNode(chess.fen());
      // Keep first official entry or more specific longer name if collision on identical EPD
      if (!leaf.exact || row.name.length > leaf.name.length) {
        leaf.eco = row.eco;
        leaf.name = row.name;
        leaf.exact = 1;
      }
    }
  }

  // Full transposition closure across all known book positions
  let transpositionEdgesAdded = 0;
  for (const node of nodeMap.values()) {
    const chess = new Chess(node.fullFen);
    const legalMoves = chess.moves({ verbose: true });
    for (const mv of legalMoves) {
      const targetEpd = normalizeFen(mv.after);
      if (targetEpd !== node.epd && nodeMap.has(targetEpd) && !node.moves.has(mv.san)) {
        node.moves.set(mv.san, {
          san: mv.san,
          uci: mv.from + mv.to + (mv.promotion || ''),
          targetEpd,
          weight: 1,
        });
        transpositionEdgesAdded++;
      }
    }
  }

  // BFS from root: compute shortest ply & inherit ECO/name downward to unnamed intermediate positions
  const queue = [ROOT_EPD];
  let qIdx = 0;
  while (qIdx < queue.length) {
    const curEpd = queue[qIdx++];
    const cur = nodeMap.get(curEpd);
    if (!cur) continue;

    for (const edge of cur.moves.values()) {
      const child = nodeMap.get(edge.targetEpd);
      if (!child) continue;

      if (!child.name && cur.name) {
        child.eco = cur.eco;
        child.name = cur.name;
      }

      if (cur.minPly + 1 < child.minPly) {
        child.minPly = cur.minPly + 1;
        queue.push(child.epd);
      }
    }
  }

  // Compute DAG subtree weights bottom-up by descending minPly
  const allNodes = Array.from(nodeMap.values());
  const byDescPly = [...allNodes].sort((a, b) => b.minPly - a.minPly);
  const weightMap = new Map();
  for (const node of byDescPly) {
    let w = node.exact ? 1 : 0;
    for (const edge of node.moves.values()) {
      const child = nodeMap.get(edge.targetEpd);
      if (child && child.minPly > node.minPly) {
        const cw = weightMap.get(child.epd) ?? 1;
        w += cw;
        edge.weight = Math.max(1, cw);
      } else if (child) {
        edge.weight = Math.max(1, Math.round((weightMap.get(child.epd) ?? 1) * 0.25));
      }
    }
    weightMap.set(node.epd, Math.max(1, w));
  }

  // Order nodes cleanly (root first, then ascending minPly, then epd)
  allNodes.sort((a, b) => {
    if (a.epd === ROOT_EPD) return -1;
    if (b.epd === ROOT_EPD) return 1;
    return a.minPly - b.minPly || a.epd.localeCompare(b.epd);
  });

  const nodeIdxMap = new Map();
  allNodes.forEach((n, idx) => nodeIdxMap.set(n.epd, idx));

  const names = [];
  const nameKeyToIdx = new Map();
  const getNameIdx = (eco, name) => {
    const e = eco || 'A00';
    const n = name || 'Book Position';
    const key = `${e}\t${n}`;
    let idx = nameKeyToIdx.get(key);
    if (idx === undefined) {
      idx = names.length;
      names.push([e, n]);
      nameKeyToIdx.set(key, idx);
    }
    return idx;
  };

  const encodedNodes = allNodes.map((n) => {
    const nameIdx = getNameIdx(n.eco, n.name);
    const sortedEdges = Array.from(n.moves.values())
      .sort((a, b) => b.weight - a.weight || a.san.localeCompare(b.san))
      .map((edge) => [edge.san, edge.uci, nodeIdxMap.get(edge.targetEpd), edge.weight]);
    return [n.epd, nameIdx, n.exact, sortedEdges];
  });

  const outPath = path.resolve(process.cwd(), 'lib/chess/ecoEncyclopedia.json');
  const payload = { names, nodes: encodedNodes };
  fs.writeFileSync(outPath, JSON.stringify(payload));
  const stats = fs.statSync(outPath);

  console.log(
    JSON.stringify({
      tsvRows: rows.length,
      validLines: validCount,
      uniquePositions: encodedNodes.length,
      uniqueOpeningNames: names.length,
      transpositionEdgesAdded,
      outputBytes: stats.size,
      outPath,
    })
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
