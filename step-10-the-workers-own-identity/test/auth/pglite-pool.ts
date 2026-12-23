// Test-only: a pg-Pool-shaped wrapper around PGlite, so Better Auth (which accepts a Postgres pool) runs against the
// real migrations in tests. Queries run as the database owner, as Better Auth does in the Worker.
import type { PGlite } from "@electric-sql/pglite";

function result(sql: string, r: { rows: any[]; affectedRows?: number }) {
  const command = sql.trim().split(/\s+/)[0]?.toUpperCase() ?? "";
  return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length, command };
}

export function pglitePool(pg: PGlite) {
  const query = async (sql: string, params?: unknown[]) => result(sql, await pg.query(sql, params as any[]));
  return {
    query,
    connect: async () => ({ query, release() {} }),
    end: async () => {},
  };
}
