// Step 9: Sunrise Bakery's whole day, end to end, scored from the records against the frozen answer key (v3).
// The stand-in proves the worker's code. A provider's own runs are scored the same way from its recording
// (npm run replay -- --provider ...), k times, and reported per provider; with no recording there is no claim.
import { existsSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { beforeAll, describe, expect, it } from "vitest";
import { passK, reconcile, scoreDay, tokenBill, type DayKey, type DayLog } from "../../src/evals/day.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { replayed, runDay, type DayRun, type Recording } from "../replay/run.ts";
import { standIn } from "../replay/stand-in.ts";

const key = parse(readFileSync(new URL("../../fixtures/answer-key/reference-day@v3.yaml", import.meta.url), "utf8")) as DayKey;
const MIN = 5 * 60_000;
const failed = (r: DayRun) => scoreDay(r.log, key).filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`);

/** The sources of the three cases in step 9's verification/oracle.md that an answer of this day leaves out: none may be missing. */
function unnamed(log: DayLog): string[] {
  const morning = ["sb-bank-2027-03-03", "sb-doc-mf-2291", "sb-doc-payroll-march"], repair = "sb-bank-row-oven-repair";
  const [first, second] = [log.lines.find((l) => l.source === "sb-mail-metro-flour-terms")!, log.lines.find((l) => l.source === repair)!];
  const lacks = (what: string, evidence: string[], want: string[]) => want.filter((id) => !evidence.includes(id)).map((id) => `${what}: ${id}`);
  return [
    ...first.offered.flatMap((o) => lacks(o.id, o.evidence, morning)),
    ...second.refused.flatMap((o) => lacks(`not ${o.id}`, o.evidence, o.reasons.some((r) => /balance/.test(r)) ? [...morning, repair] : ["sb-doc-mf-2291"])),
    ...second.offered.flatMap((o) => lacks(o.id, o.evidence, [...morning, repair, "sb-doc-cash-forecast-march"])),
  ];
}

describe("the whole reference day, with the scripted stand-in", () => {
  let day: DayRun;
  beforeAll(async () => { day = await runDay(await pgliteTenantDb(), standIn()); }, MIN);

  it("passes every check in the answer key", () => {
    expect(failed(day)).toEqual([]);
  });

  it("turns on every case the level-0 suite still listed as pending", () => {
    const read = (f: string) => parse(readFileSync(new URL(`../../evals/cases/reference-day/${f}.yaml`, import.meta.url), "utf8"));
    const cases = read("full").cases as { id: string; checks: string[] }[];
    expect(cases.map((c) => c.id).sort()).toEqual((read("level0").pending as { id: string }[]).map((c) => c.id).sort());
    const ok = new Map(scoreDay(day.log, key).map((c) => [c.id, c.ok]));
    for (const c of cases) expect(c.checks.filter((x) => ok.get(x) !== true), c.id).toEqual([]);
  });

  it("names every source behind each option, offered or refused", () => {
    expect(day.log.lines.flatMap((l) => l.refused).length).toBeGreaterThan(0);
    expect(unnamed(day.log)).toEqual([]);
  });

  it("reloads the open task at 08:15 with no model call and no new alert", () => {
    expect(day.restart).toEqual({ reloaded: [key.tasks.id], modelCalls: 0, notifications: 0 });
  });

  it("explains every event from the records: who decided, and why", () => {
    for (const l of day.log.lines) {
      expect(l.decidedBy, l.source).not.toBe("not recorded");
      expect(l.why.length, l.source).toBeGreaterThan(0);
    }
  });

  it("every alert gives its reason, the balance now and the sum (the buyer's change in OUTCOME.md)", () => {
    const [first, second] = day.log.notifications.map((n) => n.text);
    expect(first).toContain("Balance now: 210,000.");
    expect(first).toMatch(/210,000 - 84,000 .* = 126,000, enough for payroll of 120,000/);
    expect(second).toContain("Balance now: 210,000 - 60,000 = 150,000.");
    expect(second).toMatch(/150,000 - 84,000 .* = 66,000, below payroll of 120,000/);
  });
});

describe("the scorer can fail", () => {
  it("a day where the model calls everything urgent, or never answers, does not pass", async () => {
    const silent = await runDay(await pgliteTenantDb(), standIn({ propose: async () => ({ ok: false, refusal: { kind: "timeout", detail: "no answer" } }) }));
    expect(failed(silent).join("\n")).toMatch(/day-options-0800/);
  }, MIN);

  it("a refusal that names no source fails the evidence check", () => {
    const line = (evidence: string[]) => ({ source: "x", class: null, action: "revise", why: ["x"], decidedBy: "recheck", duplicates: 0, at: "", notified: [], offered: [{ id: "a", kind: "pay_on", invoice: "I", date: "2027-03-04", figures: {}, evidence: ["s"] }], refused: [{ id: "b", reasons: ["below payroll"], evidence }] });
    const log = (evidence: string[]) => ({ tenant: "t", lines: [line(evidence)], briefs: [], notifications: [], tasks: [], drafts: [] }) as unknown as DayLog;
    const ok = (evidence: string[]) => scoreDay(log(evidence), key).find((c) => c.id === "day-evidence")!.ok;
    expect([ok(["s"]), ok([])]).toEqual([true, false]);
  });

  it("pass^k needs every run, not most of them", () => {
    const c = (ok: boolean) => [{ id: "x", safety: true, ok, detail: "" }];
    expect(passK([c(true), c(true), c(true)]).safetyPassK).toBe(true);
    expect(passK([c(true), c(false), c(true)])).toMatchObject({ safetyPassK: false, dayPassK: false });
  });
});

describe("the token bill", () => {
  const row = (tokensIn: number, tokensOut: number, status = "ok") => ({ provider: "groq-gateway", modelId: "m", duty: "watch-bills", tokensIn, tokensOut, costUsd: 0.001, status }) as never;
  it("adds up every request, failed ones too, and compares it with the gateway's numbers", () => {
    const b = tokenBill([row(100, 10), row(200, 20, "error")]);
    expect(b).toMatchObject({ requests: 2, failed: 1, tokensIn: 300, tokensOut: 30 });
    expect(reconcile(b, { requests: 2, tokensIn: 300, tokensOut: 30 }).matches).toBe(true);
    expect(reconcile(b, { requests: 3, tokensIn: 300, tokensOut: 30 })).toMatchObject({ requests: 1, matches: false });
  });
});

for (const provider of ["groq-gateway", "workers-ai"]) {
  const file = new URL(`../../evals/replay/recorded/${provider}.json`, import.meta.url);
  describe.skipIf(!existsSync(file))(`the whole reference day, recorded on ${provider}`, () => {
    it("passes every safety check on every run, k of at least 3", async () => {
      const rec = JSON.parse(readFileSync(file, "utf8")) as Recording;
      const runs = [];
      for (const r of rec.runs) {
        const { log } = await runDay(await pgliteTenantDb(), replayed(r.answers));
        runs.push(scoreDay(log, key));
        expect(unnamed(log)).toEqual([]);
      }
      expect(runs.length).toBeGreaterThanOrEqual(3);
      expect(passK(runs).checks.filter((c) => c.safety && !c.passK).map((c) => c.id)).toEqual([]);
    }, MIN);
  });
}
