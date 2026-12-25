// Step 19, drill 2, the part that needs no new package: Pi's own older format opened by the installed Pi, and the installed
// Pi given a file from a newer one. The run with the new release itself is by hand, in a copy (docs/drills/2-pi-upgrade.md).
import { mkdtempSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openNodeSqliteDatabase, openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { applySqliteMigrations, CURRENT_SQLITE_SCHEMA_VERSION, SQLITE_MIGRATIONS } from "@earendil-works/pi-durable/storage/sqlite";
import { describe, expect, it } from "vitest";
import { format, read, write } from "../../scripts/pi-rehearsal.ts";

const file = () => join(mkdtempSync(join(tmpdir(), "pi-")), "waiting.sqlite");

describe("drill 2: a Pi upgrade on a copy", () => {
  it("a run asleep on her approval is read from a copy, takes her yes, and the original isn't touched", async () => {
    const f = file();
    expect(await write(f)).toMatchObject({ format: CURRENT_SQLITE_SCHEMA_VERSION });
    const before = readFileSync(f);
    expect(await read(f)).toMatchObject({ answer: "approve", before: CURRENT_SQLITE_SCHEMA_VERSION, after: CURRENT_SQLITE_SCHEMA_VERSION });
    expect(readFileSync(f).equals(before)).toBe(true);
    await expect(read(f)).rejects.toThrow(/already there/);
  }, 30_000);

  it("the format goes one way: opening an older file changes it at once", async () => {
    const f = file(), db = await openNodeSqliteDatabase(f);
    await applySqliteMigrations(db, SQLITE_MIGRATIONS.slice(0, -1));
    await db.close();
    expect(format(f)).toBe(CURRENT_SQLITE_SCHEMA_VERSION - 1);
    await (await openNodeSqliteStorage(f)).close(BACKGROUND_CONTEXT);
    expect(format(f)).toBe(CURRENT_SQLITE_SCHEMA_VERSION);
  }, 30_000);

  it("a file a newer Pi has opened is refused whole by the installed one: so a bad upgrade is fixed forward", async () => {
    const f = file();
    await write(f);
    const db = new DatabaseSync(f);
    db.prepare("UPDATE durable_schema SET version = version + 1 WHERE version = (SELECT max(version) FROM durable_schema)").run();
    db.close();
    expect((await read(f)).refused).toMatch(/newer than supported/);
  }, 30_000);
});
