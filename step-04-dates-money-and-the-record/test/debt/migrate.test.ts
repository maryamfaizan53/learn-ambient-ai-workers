// D6 (step 28, the founder's "50 agree", 14 Dec 2026): a record of which migrations ran on which database.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { migrate, type MigrationFile } from "../../src/db/migrate.ts";

const dir = new URL("../../migrations/", import.meta.url);
const files = (): MigrationFile[] => readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().map((name) => ({ name, sql: readFileSync(new URL(name, dir), "utf8") }));
const db = async () => { const pg = await PGlite.create({ extensions: { vector } }); return { pg, q: (t: string, p?: unknown[]) => pg.query(t, p as any[]) as any, exec: (sql: string) => pg.exec(sql).then(() => undefined) }; };

describe("migrate", () => {
  it("applies every migration once, in order, and records each", async () => {
    const d = await db();
    const r1 = await migrate(d, files());
    expect(r1.applied).toEqual(files().map((f) => f.name));
    const r2 = await migrate(d, files());
    expect(r2.applied).toEqual([]);
    expect((await d.q("SELECT count(*)::int AS n FROM schema_migrations")).rows[0].n).toBe(files().length);
  });
  it("refuses when a migration that already ran was edited afterwards", async () => {
    const d = await db();
    await migrate(d, files());
    const edited = files().map((f, i) => (i === 0 ? { ...f, sql: f.sql + "\n-- edited" } : f));
    await expect(migrate(d, edited)).rejects.toThrow(/001_udhaar.sql was changed after it ran/);
  });
  it("a failing migration changes nothing and is not recorded", async () => {
    const d = await db();
    await migrate(d, files());
    await expect(migrate(d, [...files(), { name: "999_bad.sql", sql: "CREATE TABLE ok_part (x int); SELECT nope FROM nowhere;" }])).rejects.toThrow();
    expect((await d.q("SELECT to_regclass('ok_part') AS t")).rows[0].t).toBeNull();
    expect((await d.q("SELECT count(*)::int AS n FROM schema_migrations WHERE name = '999_bad.sql'")).rows[0].n).toBe(0);
  });
  it("baseline records migrations applied by hand earlier, without running them", async () => {
    const d = await db();
    const r = await migrate(d, files().slice(0, 2), { baselineThrough: "002_app_role.sql" });
    expect(r.baselined).toEqual(["001_udhaar.sql", "002_app_role.sql"]);
    expect((await d.q("SELECT to_regclass('customers') AS t")).rows[0].t).toBeNull(); // not run
  });
});
