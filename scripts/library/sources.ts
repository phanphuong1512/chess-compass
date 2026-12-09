/**
 * Lichess Masters explorer + cloud eval clients for the library builder.
 * Every response is cached on disk (scripts/library/.cache, git-ignored), so a rebuild with
 * unchanged specs makes no network calls and gives the same result.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { availableParallelism } from 'node:os';

const CACHE_DIR = join(import.meta.dirname, '.cache');
mkdirSync(CACHE_DIR, { recursive: true });

export interface MastersMove {
  uci: string;
  san: string;
  white: number;
  draws: number;
  black: number;
  opening: { eco: string; name: string } | null;
}

export interface MastersResult {
  white: number;
  draws: number;
  black: number;
  moves: MastersMove[];
  opening: { eco: string; name: string } | null;
}

export interface CloudPv {
  moves: string;
  cp?: number;
  mate?: number;
}

export interface CloudEval {
  fen: string;
  depth: number;
  pvs: CloudPv[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function cachePath(kind: string, key: string): string {
  return join(CACHE_DIR, `${kind}-${createHash('sha1').update(key).digest('hex')}.json`);
}

const lastRequest = new Map<string, number>();
async function getJson<T>(kind: string, url: string, minGapMs: number): Promise<T | null> {
  const file = cachePath(kind, url);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as T | null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const wait = (lastRequest.get(kind) ?? 0) + minGapMs - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest.set(kind, Date.now());
    let res: Response;
    try {
      res = await fetch(url, { headers: { Accept: 'application/json' } });
    } catch {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (res.status === 429) {
      process.stderr.write(`  429 from ${kind}, waiting 60s\n`);
      lastRequest.set(kind, Date.now() + 61_000);
      await sleep(61_000);
      continue;
    }
    if (res.status === 404) {
      writeFileSync(file, 'null');
      return null;
    }
    if (!res.ok) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    const data = (await res.json()) as T;
    writeFileSync(file, JSON.stringify(data));
    return data;
  }
  throw new Error(`Failed to fetch ${url}`);
}

export function masters(fen: string): Promise<MastersResult | null> {
  const url = `https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(fen)}&moves=20&topGames=0`;
  return getJson<MastersResult>('masters', url, 350);
}

/**
 * Engine view of a position, scores from White's side like Lichess cloud eval.
 * Uses a cached Lichess cloud evaluation when one was fetched earlier; otherwise runs local
 * Stockfish (STOCKFISH_PATH, default /usr/games/stockfish) for 1 s per position, MultiPV 5.
 * Lichess rate-limits cloud eval hard, so new positions always go to the local engine.
 */
export async function cloudEval(fen: string): Promise<CloudEval | null> {
  const url = `https://lichess.org/api/cloud-eval?fen=${encodeURIComponent(fen)}&multiPv=5`;
  const cloudFile = cachePath('cloud', url);
  if (existsSync(cloudFile)) {
    const hit = JSON.parse(readFileSync(cloudFile, 'utf8')) as CloudEval | null;
    if (hit) return hit;
  }
  for (const ms of [2000, ENGINE_MS]) {
    const f = cachePath('sf', `${fen}|t${ms}|mpv5`);
    if (existsSync(f)) return JSON.parse(readFileSync(f, 'utf8')) as CloudEval | null;
  }
  const file = cachePath('sf', `${fen}|t${ENGINE_MS}|mpv5`);
  const res = await localEval(fen);
  writeFileSync(file, JSON.stringify(res));
  return res;
}

/** Think time per position; on this hardware that reaches depth ~15–18. */
const ENGINE_MS = 1000;
let engine: ChildProcessWithoutNullStreams | null = null;
let buffer = '';
let waiter: ((line: string) => void) | null = null;

function startEngine(): ChildProcessWithoutNullStreams {
  const sf = spawn(process.env.STOCKFISH_PATH ?? '/usr/games/stockfish');
  sf.stdout.setEncoding('utf8');
  sf.stdout.on('data', (chunk: string) => {
    buffer += chunk;
    let i: number;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      waiter?.(line);
    }
  });
  const threads = Math.max(1, availableParallelism());
  sf.stdin.write(`uci\nsetoption name Threads value ${threads}\nsetoption name Hash value 256\nsetoption name MultiPV value 5\nisready\n`);
  return sf;
}

function localEval(fen: string): Promise<CloudEval | null> {
  if (!engine) engine = startEngine();
  const turn = fen.split(' ')[1] === 'w' ? 1 : -1;
  return new Promise((resolve) => {
    const pvs = new Map<number, CloudPv>();
    let depth = 0;
    waiter = (line) => {
      if (line.startsWith('info ') && line.includes(' pv ') && line.includes(' multipv ')) {
        const d = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
        const k = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1);
        const cp = /score cp (-?\d+)/.exec(line);
        const mate = /score mate (-?\d+)/.exec(line);
        if (/ (lowerbound|upperbound)/.test(line)) return;
        const moves = line.slice(line.indexOf(' pv ') + 4).trim().split(' ').slice(0, 10).join(' ');
        if (k === 1 && d > depth) {
          depth = d;
          pvs.clear();
        }
        if (d === depth) pvs.set(k, cp ? { moves, cp: turn * Number(cp[1]) } : { moves, mate: turn * Number(mate![1]) });
      } else if (line.startsWith('bestmove')) {
        waiter = null;
        if (line.includes('(none)') || pvs.size === 0) return resolve(null);
        resolve({ fen, depth, pvs: [...pvs.entries()].sort((a, b) => a[0] - b[0]).map(([, pv]) => pv) });
      }
    };
    engine!.stdin.write(`ucinewgame\nposition fen ${fen}\ngo movetime ${ENGINE_MS}\n`);
  });
}

export function stopEngine() {
  engine?.stdin.write('quit\n');
  engine = null;
}

/** Centipawns from White's side; mates as ±(10000 − distance). */
export function pvScore(pv: CloudPv): number {
  if (typeof pv.mate === 'number') return pv.mate > 0 ? 10_000 - pv.mate : -10_000 - pv.mate;
  return pv.cp ?? 0;
}
