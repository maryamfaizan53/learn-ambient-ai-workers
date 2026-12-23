// The founder runs these scripts with `node --experimental-strip-types` (see package.json), which refuses
// TypeScript that needs compiling (parameter properties, enums, namespaces). 19 Dec 2026: qbo-sandbox failed
// on her laptop for that reason. Each script must at least load and reach its own "missing .env" check.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const run = (script: string) =>
  spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", script], {
    cwd: new URL("../..", import.meta.url), encoding: "utf8", env: { PATH: process.env.PATH ?? "" }, timeout: 30_000,
  });

describe("scripts load in Node's strip-only TypeScript mode", () => {
  it("qbo-sandbox reaches its .env check instead of a syntax error", () => {
    const r = run("scripts/qbo-sandbox.ts");
    expect(r.stderr).not.toMatch(/ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX/);
    expect(r.stderr).toMatch(/Set QBO_SANDBOX_REALM/);
  });
  it("bills-day (step 4's live run) reaches its database check", () => {
    const r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "scripts/bills-day.ts", "--part", "before"], { cwd: new URL("../..", import.meta.url), encoding: "utf8", env: { PATH: process.env.PATH ?? "" }, timeout: 30_000 });
    expect(r.stderr).not.toMatch(/ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX/);
    expect(r.stderr).toMatch(/DATABASE_URL is not set/);
  });
});
