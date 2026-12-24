// npm run migrate                                   -> runs every migration this database hasn't run, in order
// npm run migrate -- --baseline-through 012_deletion.sql   -> ONCE per database: records 001..012 as already
//                                                      applied by hand (dev, 12 to 14 Dec 2026) without running them
// npm run migrate -- --database <name>              -> the same, on another database of the same Neon branch
// Uses DATABASE_URL from .env. Run it on the dev branch first, then production with the founder's yes.
import { readFileSync, readdirSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { onDatabase } from "../src/db/database-name.ts";
import { migrate } from "../src/db/migrate.ts";

if (!process.env.DATABASE_URL) console.log("DATABASE_URL is missing from .env");
else {
  const dir = new URL("../migrations/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).map((name) => ({ name, sql: readFileSync(new URL(name, dir), "utf8") }));
  const i = process.argv.indexOf("--baseline-through");
  const pool = new Pool({ connectionString: onDatabase(process.env.DATABASE_URL, process.argv) });
  const client = await pool.connect(); // one connection, so BEGIN and COMMIT share it
  try {
    const r = await migrate({ q: (t, p) => client.query(t, p as any[]), exec: async (sql) => { await client.query(sql); } }, files, i > 0 ? { baselineThrough: process.argv[i + 1] } : {});
    console.log(`Baselined (recorded, not run): ${r.baselined.join(", ") || "none"}`);
    console.log(`Ran now: ${r.applied.join(", ") || "none"}`);
  } catch (e) {
    console.log(`Stopped: ${(e as Error).message}`);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}
