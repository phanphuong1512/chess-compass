import type { D1DatabaseLike, D1PreparedStatement } from './d1';

interface NodeSqliteStatement {
  all(...args: unknown[]): unknown[];
  run(...args: unknown[]): unknown;
  get(...args: unknown[]): unknown;
}

interface NodeSqliteDatabase {
  prepare(sql: string): NodeSqliteStatement;
  exec(sql: string): void;
}

/** Wraps a node:sqlite DatabaseSync in the subset of the D1 API the app uses. */
export function wrapNodeSqlite(rawDb: NodeSqliteDatabase): D1DatabaseLike {
  return {
    prepare(query: string): D1PreparedStatement {
      let boundArgs: unknown[] = [];
      const stmt: D1PreparedStatement = {
        bind(...args: unknown[]) {
          boundArgs = args;
          return stmt;
        },
        async all<T = unknown>() {
          const rows = rawDb.prepare(query).all(...boundArgs);
          return { results: rows as T[], success: true };
        },
        async run() {
          const info = rawDb.prepare(query).run(...boundArgs) as { changes?: number | bigint } | undefined;
          return { success: true, meta: { changes: Number(info?.changes ?? 0) } };
        },
        async first<T = unknown>(colName?: string) {
          const row = rawDb.prepare(query).get(...boundArgs) as Record<string, unknown> | undefined;
          if (!row) return null;
          if (colName) return (row[colName] ?? null) as T;
          return row as T;
        },
      };
      return stmt;
    },
    async batch(statements: D1PreparedStatement[]) {
      const results = [];
      for (const s of statements) results.push(await s.all());
      return results;
    },
    async exec(query: string) {
      return rawDb.exec(query);
    },
  };
}
