// Step 13: the take-over page, the company files, the session's options, the schedule and the email that starts a visit.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { browserFileOf, CompanyBrowser } from "../../src/browser/company-file.ts";
import { BROWSER_RULES } from "../../src/browser/rules.ts";
import { handleTakeOver, type TakeOver } from "../../src/browser/takeover.ts";
import type { BrowserRun } from "../../src/browser/store.ts";
import { statementPosted } from "../../src/browser/wire.ts";
import { DEFAULTS, DutySpec, readBack } from "../../src/duties/schema.ts";
import { STATEMENT_DUTY } from "../../src/duties/nadia.ts";
import { ticks } from "../../src/triggers/schedule.ts";

const ID = `br-${"a".repeat(24)}`;
const LIVE = "https://live.browser.example.com/secret-link";
const world = (status: BrowserRun["status"] = "waiting") => {
  const did: string[] = [];
  const run = { id: ID, status, reason: "it asks for the one-time code <b>", waitUntil: "2027-03-04T04:05:00.000Z" } as BrowserRun;
  const d: TakeOver = {
    run: async (id) => (id === ID ? run : undefined),
    takeOver: async (_i, p) => { did.push(`take ${p}`); return run.status === "waiting" ? LIVE : undefined; },
    handBack: async (_i, p) => { did.push(`back ${p}`); run.status = "done"; return run; },
  };
  return { d, did };
};
const req = (what?: string, o: { origin?: string; id?: string } = {}) =>
  new Request(`https://desk.example.com/takeover/${o.id ?? ID}`, what ? { method: "POST", headers: { origin: o.origin ?? "https://desk.example.com", "content-type": "application/x-www-form-urlencoded" }, body: `do=${what}` } : {});
const OWNER = { userId: "u-nadia", role: "owner" };

describe("the take-over page", () => {
  it("shows the live link only after a named person's own click", async () => {
    const w = world();
    const first = await handleTakeOver(req(), w.d, OWNER);
    const shown = await first.text();
    expect(shown).not.toContain(LIVE);
    expect(shown).toContain("&lt;b&gt;");
    expect(first.headers.get("cache-control")).toBe("no-store");
    expect(first.headers.get("referrer-policy")).toBe("no-referrer");
    const taken = await (await handleTakeOver(req("take"), w.d, OWNER)).text();
    expect(taken).toContain(LIVE);
    expect(w.did).toEqual(["take u-nadia"]);
    expect(await (await handleTakeOver(req("back"), w.d, OWNER)).text()).toContain("Done.");
    expect(w.did).toEqual(["take u-nadia", "back u-nadia"]);
  });
  it("refuses a viewer, another site's form, a run that isn't theirs and a closed one", async () => {
    const w = world();
    expect((await handleTakeOver(req("take"), w.d, { userId: "u-bilal", role: "viewer" })).status).toBe(403);
    expect((await handleTakeOver(req("take", { origin: "https://other.example.com" }), w.d, OWNER)).status).toBe(403);
    expect((await handleTakeOver(req("take", { id: `br-${"b".repeat(24)}` }), w.d, OWNER)).status).toBe(404);
    expect(w.did).toEqual([]);
    expect(await (await handleTakeOver(req("take"), world("stopped").d, OWNER)).text()).not.toContain(LIVE);
  });
});

describe("the company files", () => {
  const base = browserFileOf("sunrise-bakery");
  it("refuse a wildcard, a scheme, a portal off the list, and hold no secret", () => {
    for (const bad of ["*.example.com", "https://a.example.com", "a.example.com:8443", "localhost", "10.0.0.1"]) expect(CompanyBrowser.safeParse({ ...base, allowedDomains: [...base.allowedDomains, bad] }).success, bad).toBe(false);
    expect(CompanyBrowser.safeParse({ ...base, allowedDomains: [] }).success).toBe(false);
    for (const f of ["sunrise-bakery", "crescent-sweets"]) expect(readFileSync(new URL(`../../src/browser/companies/${f}.ts`, import.meta.url), "utf8")).not.toMatch(/password/i);
  });
  it("differ in account and mail", () => expect(browserFileOf("crescent-sweets").portals[0].account).not.toBe(base.portals[0].account));
});

describe("when a visit starts", () => {
  it("every Thursday at 08:00 Karachi time, and is read back so", () => {
    const f = STATEMENT_DUTY.change.fields;
    const at = ticks(f.schedule!, { tenant: "sunrise-bakery", timeZone: "Asia/Karachi", workingDays: ["Mon"] }, Date.parse("2027-03-01T00:00:00+05:00"), Date.parse("2027-03-15T00:00:00+05:00"));
    expect(at.map((t) => new Date(t).toISOString())).toEqual(["2027-03-04T03:00:00.000Z", "2027-03-11T03:00:00.000Z"]);
    const spec = DutySpec.parse({ ...DEFAULTS, ...f, id: "fetch-supplier-statement", owner: "u-nadia" });
    expect(readBack(spec)).toContain("I run every Thursday at 08:00.");
  });
  it("on the supplier's own email about a statement, and no other", () => {
    const posted = (from: string, summary: string) => statementPosted("sunrise-bakery", { from, summary });
    expect(posted("Metro Flour <accounts@metroflour.example.com>", "Your statement is ready")).toEqual(["metro-flour"]);
    expect(posted("accounts@metroflour.example.com", "Holiday hours")).toEqual([]);
    expect(posted("accounts@metroflour.example.com.evil.example", "Your statement is ready")).toEqual([]);
    expect(posted("accounts@metroflour-khi.example.com", "Your statement is ready")).toEqual([]);
  });
  it("a person has longer than the wait to finish, inside the platform's twenty minutes", () => {
    const s = readFileSync(new URL("../../src/browser/session-options.ts", import.meta.url), "utf8");
    expect(s).toContain("recording: true");
    expect(s).toContain("allowedDomains: [...file.allowedDomains]");
    expect(BROWSER_RULES.wait_minutes + 5).toBeLessThanOrEqual(20);
  });
});
