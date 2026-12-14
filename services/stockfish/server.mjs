import http from 'node:http';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

const PORT = Number(process.env.PORT || 8080);
const WORKERS = Math.max(1, Number(process.env.STOCKFISH_WORKERS || 2));
const THREADS = Math.max(1, Number(process.env.STOCKFISH_THREADS || 2));
const HASH_MB = Math.max(16, Number(process.env.STOCKFISH_HASH_MB || 256));
const API_KEY = process.env.STOCKFISH_API_KEY || '';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

class StockfishWorker {
  constructor(id) {
    this.id = id;
    this.busy = false;
    this.proc = spawn('stockfish', [], { stdio: ['pipe', 'pipe', 'pipe'] });
    this.rl = createInterface({ input: this.proc.stdout });
    this.ready = this.init();
  }

  send(cmd) {
    this.proc.stdin.write(`${cmd}\n`);
  }

  init() {
    return new Promise((resolve) => {
      const onLine = (line) => {
        if (line === 'readyok') {
          this.rl.off('line', onLine);
          resolve();
        }
      };
      this.rl.on('line', onLine);
      this.send('uci');
      this.send(`setoption name Threads value ${THREADS}`);
      this.send(`setoption name Hash value ${HASH_MB}`);
      this.send('isready');
    });
  }

  async evaluate(fen, depth = 18, multiPv = 3) {
    await this.ready;
    return new Promise((resolve, reject) => {
      const linesByPv = new Map();
      let maxDepth = 0;

      const timeout = setTimeout(() => {
        this.rl.off('line', onLine);
        this.send('stop');
        reject(new Error('Stockfish evaluation timeout'));
      }, 25_000);

      const onLine = (line) => {
        if (line.startsWith('info ') && line.includes(' pv ')) {
          const dMatch = line.match(/\bdepth (\d+)/);
          const pvMatch = line.match(/\bmultipv (\d+)/);
          const cpMatch = line.match(/\bscore cp (-?\d+)/);
          const mateMatch = line.match(/\bscore mate (-?\d+)/);
          const pvIdx = line.indexOf(' pv ');
          if (dMatch && pvIdx !== -1) {
            const d = Number(dMatch[1]);
            const pvIndex = pvMatch ? Number(pvMatch[1]) : 1;
            const pvUci = line.slice(pvIdx + 4).trim().split(/\s+/);
            const moveUci = pvUci[0] || '';
            const cp = cpMatch ? Number(cpMatch[1]) : null;
            const mate = mateMatch ? Number(mateMatch[1]) : null;
            if (d >= maxDepth) maxDepth = d;
            linesByPv.set(pvIndex, { pvIndex, moveUci, pvUci, cp, mate, depth: d });
          }
        } else if (line.startsWith('bestmove ')) {
          clearTimeout(timeout);
          this.rl.off('line', onLine);
          const bestMoveUci = line.split(/\s+/)[1] || '';
          const topLines = [...linesByPv.values()].sort((a, b) => a.pvIndex - b.pvIndex);
          const top1 = topLines[0];
          resolve({
            fen,
            depth: maxDepth || depth,
            bestMoveUci: top1?.moveUci || bestMoveUci,
            cp: top1?.cp ?? null,
            mate: top1?.mate ?? null,
            topLines: topLines.map(({ pvIndex, moveUci, pvUci, cp, mate }) => ({
              pvIndex,
              moveUci,
              pvUci,
              cp,
              mate,
            })),
          });
        }
      };

      this.rl.on('line', onLine);
      this.send(`setoption name MultiPV value ${Math.max(1, Math.min(5, multiPv))}`);
      this.send(`position fen ${fen}`);
      this.send(`go depth ${Math.max(8, Math.min(24, depth))}`);
    });
  }
}

const pool = Array.from({ length: WORKERS }, (_, i) => new StockfishWorker(i));
const queue = [];

function runWithPool(fn) {
  return new Promise((resolve, reject) => {
    const tryRun = () => {
      const worker = pool.find((w) => !w.busy);
      if (!worker) {
        queue.push(tryRun);
        return;
      }
      worker.busy = true;
      fn(worker)
        .then(resolve, reject)
        .finally(() => {
          worker.busy = false;
          const next = queue.shift();
          if (next) next();
        });
    };
    tryRun();
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    return res.end();
  }

  if (req.url === '/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, engine: 'Stockfish 17 NNUE', workers: WORKERS, threads: THREADS });
  }

  if (API_KEY && req.headers.authorization !== `Bearer ${API_KEY}`) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  if (req.url === '/eval' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      if (typeof body.fen !== 'string' || !body.fen.trim()) {
        return sendJson(res, 400, { error: 'Missing fen' });
      }
      const depth = Number(body.depth) || 18;
      const multiPv = Number(body.multiPv) || 3;
      const result = await runWithPool((w) => w.evaluate(body.fen.trim(), depth, multiPv));
      return sendJson(res, 200, { success: true, data: result });
    } catch (err) {
      return sendJson(res, 500, { error: err instanceof Error ? err.message : 'Eval failed' });
    }
  }

  if (req.url === '/eval-batch' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      if (!Array.isArray(body.fens) || body.fens.length === 0 || body.fens.length > 120) {
        return sendJson(res, 400, { error: 'fens must be an array of 1..120 FENs' });
      }
      const depth = Number(body.depth) || 16;
      const multiPv = Number(body.multiPv) || 2;
      const results = await Promise.all(
        body.fens.map((fen) => runWithPool((w) => w.evaluate(String(fen).trim(), depth, multiPv)))
      );
      return sendJson(res, 200, { success: true, data: results });
    } catch (err) {
      return sendJson(res, 500, { error: err instanceof Error ? err.message : 'Batch eval failed' });
    }
  }

  return sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`Stockfish server listening on :${PORT} (workers=${WORKERS}, threads=${THREADS}, hash=${HASH_MB}MB)`);
});
