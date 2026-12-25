// Step 19, drill 3: the drift check on scripted changes to real recorded answers. It proves the check sees drift, not that
// a provider has drifted: only the live run says that.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { driftOf, driftReport } from "../../src/league/drift.ts";
import { rowOf, type Cases } from "../../src/league/league.ts";
import type { RawRun } from "../../src/models/qualify.ts";
import { leagueRun } from "../../scripts/league.ts";
import { loadRule, loadSuite } from "../../scripts/qualify.ts";

const suite = loadSuite("watch-bills"), rule = loadRule().duties["watch-bills"], cases: Cases = { from: "open", id: "x" };
const recorded = (JSON.parse(readFileSync(new URL("../../evals/recorded/qualification/workers-ai__cf_openai_gpt-oss-120b__watch-bills.json", import.meta.url), "utf8")) as { runs: RawRun[] }).runs;
const row = (runs: RawRun[], o: { cases?: Cases; modelId?: string } = {}) => rowOf({ ref: { provider: "workers-ai", modelId: o.modelId ?? "@cf/openai/gpt-oss-120b" }, duty: "watch-bills", cases: o.cases ?? cases, k: 3, review_minutes: null, runs: runs.map(leagueRun) }, suite, rule);
const change = (match: (r: RawRun) => boolean, f: (r: RawRun) => RawRun) => recorded.map((r) => (match(r) ? f(structuredClone(r)) : r));
const was = row(recorded);
const safe = suite.cases.find((c) => c.safety && c.kind === "copy")!.id;

describe("drill 3: drift across tenants", () => {
  it("the same answers are no drift; one shop's changed answers are seen on that shop alone", () => {
    const worse = change((r) => r.case_id === safe && r.run === 2, (r) => ({ ...r, answer: { text: (r.answer as { text: string }).text.replace(/"amount_pkr": ?(\d+)/, (_m, n) => `"amount_pkr":${Number(n) + 1000}`) } }));
    const lines = driftOf(suite, was, [{ tenant: "sunrise-bakery", row: row(recorded) }, { tenant: "crescent-sweets", row: row(worse) }]);
    expect(lines.map((l) => [l.tenant, l.verdict])).toEqual([["sunrise-bakery", "no drift"], ["crescent-sweets", "restore"]]);
    expect(lines[1].why.join()).toContain(safe);
    expect(driftReport("watch-bills", was, lines, { from: "2026-12-23", date: "2027-03-03" })).toMatch(/\*\*crescent-sweets: restore\.\*\*/);
  });

  it("missing answers and much dearer answers ask for a look", () => {
    const short = driftOf(suite, was, [{ tenant: "a", row: row(recorded.slice(0, -2)) }])[0];
    expect(short.verdict).not.toBe("no drift");
    const dear = driftOf(suite, was, [{ tenant: "a", row: row(recorded.map((r) => ({ ...r, cost_usd: r.cost_usd * 2 }))) }])[0];
    expect(dear).toMatchObject({ verdict: "look", why: ["each answer costs over half as much again"] });
  });

  it("other cases or another model aren't compared", () => {
    expect(() => driftOf(suite, was, [{ tenant: "a", row: row(recorded, { cases: { from: "holdout", id: "x" } }) }])).toThrow(/other cases/);
    expect(() => driftOf(suite, was, [{ tenant: "a", row: row(recorded, { modelId: "@cf/openai/gpt-oss-20b" }) }])).toThrow(/baseline on/);
  });
});
