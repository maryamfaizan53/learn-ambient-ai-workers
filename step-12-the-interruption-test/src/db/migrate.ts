// D6 (step 28): which migrations ran on this database, and that none was edited after it ran.
// Each new migration runs in its own transaction with its record, so a failing one changes nothing.
// `baselineThrough` records the migrations that were applied by hand before this existed (dev: 001 to 012),
// without running them again: use it once per database, after checking they really are there.
export type MigrationFile = { name: string; sql: string };
type Db = { q: (text: string, params?: unknown[]) => Promise<{ rows: any[] }>; exec: (sql: string) => Promise<void> };

async function sha256(text: string): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.replace(/\r\n/g, "\n"))); // Windows line endings don't count as an edit
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function migrate(db: Db, files: MigrationFile[], opts: { baselineThrough?: string } = {}) {
  await db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT clock_timestamp(), how text NOT NULL CHECK (how IN ('ran', 'baseline')))`);
  const done = new Map<string, string>((await db.q("SELECT name, checksum FROM schema_migrations")).rows.map((r) => [r.name, r.checksum]));
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name));
  const applied: string[] = [], baselined: string[] = [];
  for (const f of sorted) {
    const sum = await sha256(f.sql);
    const before = done.get(f.name);
    if (before) {
      if (before !== sum) throw new Error(`${f.name} was changed after it ran: write a new migration instead`);
      continue;
    }
    if (opts.baselineThrough && f.name <= opts.baselineThrough) {
      await db.q("INSERT INTO schema_migrations (name, checksum, how) VALUES ($1, $2, 'baseline')", [f.name, sum]);
      baselined.push(f.name);
      continue;
    }
    const esc = sum.replace(/'/g, "");
    const name = f.name.replace(/'/g, "''");
    await db.exec(`BEGIN;\n${f.sql}\n;INSERT INTO schema_migrations (name, checksum, how) VALUES ('${name}', '${esc}', 'ran');\nCOMMIT;`).catch(async (e) => {
      await db.exec("ROLLBACK").catch(() => {});
      throw new Error(`${f.name} failed and was rolled back: ${(e as Error).message}`);
    });
    applied.push(f.name);
  }
  return { applied, baselined };
}
