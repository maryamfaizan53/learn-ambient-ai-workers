// The demo's helper refuses every other database and Worker, never repeats a password, and leaves no door open.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { demoConfig, demoSecrets, wrongDatabase } from "../../scripts/inbox-demo-access.ts";

const address = (host: string, db: string, password = "made-up") => `postgresql://owner:${password}@${host}.c-5.ap-southeast-1.aws.neon.tech/${db}?sslmode=require`;

it("only the demo's own database is accepted, and the reason never shows the address", () => {
  expect(wrongDatabase(address("ep-lucky-mode-bicnrwdg", "inbox_demo"))).toBeUndefined();
  expect(wrongDatabase(address("ep-lucky-mode-bicnrwdg-pooler", "inbox_demo"))).toBeUndefined();
  for (const bad of [undefined, "", "not an address", address("ep-other-one", "inbox_demo"), address("ep-lucky-mode-bicnrwdgx", "inbox_demo"),
    address("ep-lucky-mode-bicnrwdg", "ledger_desk"), address("ep-lucky-mode-bicnrwdg", "inbox_demo", "****")]) {
    const why = wrongDatabase(bad);
    expect(why, String(bad)).toMatch(/DATABASE_URL/);
    expect(why).not.toContain("made-up");
  }
});

it("the demo's config names the demo Worker, its own address and step 1's sources", () => {
  const text = readFileSync(new URL("../../wrangler.demo.jsonc", import.meta.url), "utf8");
  const c = demoConfig(text);
  expect(c.name).toBe("ambient-step-08-inbox-demo");
  expect(c.url).toMatch(/^https:\/\/ambient-step-08-inbox-demo\./);
  expect(c.sources).toMatch(/^https:\/\/ambient-step-01-sources\..*\/mcp$/);
  expect(text).toMatch(/"compatibility_flags": \[.*"global_fetch_strictly_public".*\]/); // the sources are a Worker on the same account
});

it("the sources token is for the bakery only, and every other secret is new each time", () => {
  const a = demoSecrets("db", "t"), b = demoSecrets("db", "t");
  expect(JSON.parse(a.SOURCES_TOKENS_BY_TENANT)).toEqual({ "sunrise-bakery": "t" });
  for (const k of ["BETTER_AUTH_SECRET", "APPROVAL_LINK_SECRET", "WALLET_WEBHOOK_SECRET", "WHATSAPP_APP_SECRET"]) {
    expect(a[k]).toMatch(/^[0-9a-f]{64}$/);
    expect(a[k]).not.toBe(b[k]);
  }
});
