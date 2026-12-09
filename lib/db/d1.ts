export interface D1PreparedStatement {
  bind(...args: unknown[]): D1PreparedStatement;
  all<T = unknown>(): Promise<{ results: T[]; success: boolean }>;
  run<T = unknown>(): Promise<{ success: boolean; meta?: unknown }>;
  first<T = unknown>(colName?: string): Promise<T | null>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
  exec(query: string): Promise<unknown>;
}

import { wrapNodeSqlite } from './sqliteAdapter';

let localNodeSqliteDb: unknown = null;

function getLocalNodeSqlite(): D1DatabaseLike | null {
  if (typeof window !== 'undefined') return null;

  try {
    if (!localNodeSqliteDb) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { DatabaseSync } = require('node:sqlite');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fs = require('fs');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const path = require('path');

      const d1Dir = path.join(process.cwd(), '.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
      if (fs.existsSync(d1Dir)) {
        const files: string[] = fs
          .readdirSync(d1Dir)
          .filter((f: string) => f.endsWith('.sqlite') && f !== 'metadata.sqlite');

        const mtimeFor = (f: string): number => {
          const base = path.join(d1Dir, f);
          let best = fs.statSync(base).mtimeMs;
          const wal = `${base}-wal`;
          if (fs.existsSync(wal)) {
            best = Math.max(best, fs.statSync(wal).mtimeMs);
          }
          return best;
        };

        files.sort((a, b) => mtimeFor(b) - mtimeFor(a));

        for (const f of files) {
          const dbPath = path.join(d1Dir, f);
          const candidate = new DatabaseSync(dbPath);
          try {
            const cols = candidate.prepare('PRAGMA table_info(study_repertoires)').all() as Array<{
              name?: string;
            }>;
            if (cols.some((c) => c.name === 'user_id')) {
              localNodeSqliteDb = candidate;
              break;
            }
          } catch {
            // Table may not exist in an uninitialized SQLite file
          }
          candidate.close();
        }

        if (!localNodeSqliteDb && files.length > 0) {
          localNodeSqliteDb = new DatabaseSync(path.join(d1Dir, files[0]));
        }
      }
    }

    if (!localNodeSqliteDb) return null;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return wrapNodeSqlite(localNodeSqliteDb as any);
  } catch (err) {
    console.error('Failed to initialize local node:sqlite wrapper:', err);
    return null;
  }
}

import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * Returns the Cloudflare D1 Database instance, supporting both:
 * 1. Cloudflare Workers environment (@opennextjs/cloudflare getCloudflareContext().env.DB)
 * 2. Local Next.js dev server with Miniflare D1 SQLite
 */
export async function getD1Database(): Promise<D1DatabaseLike | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d1 = (env as any)?.DB as D1DatabaseLike | undefined;
    if (d1) return d1;
  } catch {
    // Running outside Cloudflare context (e.g. Next.js dev server, Node, Vercel)
  }

  return getLocalNodeSqlite();
}
