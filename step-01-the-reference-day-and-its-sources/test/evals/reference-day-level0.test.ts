// Work item 7: the worker answers from the sources over MCP, on the simulated clock, inside its budget,
// and the reference-day scorer checks each answer by code. Faux model answers only: no key, no network.
import { describe, expect, it } from "vitest";
import { createModels, fauxAssistantMessage, fauxProvider, fauxText, fauxToolCall } from "@earendil-works/pi-ai";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { askLevel0, type Budget } from "../../src/duties/level0.ts";
import { figuresIn, scoreLevel0 } from "../../src/evals/reference-day.ts";
import { evidenceAt, hasRecording, replay, SUITE, sunriseSources } from "../../scripts/reference-day-level0.ts";

const AS_OF = "2027-03-03T07:30:00+05:00";
const caseOf = (id: string) => SUITE.cases.find((c) => c.id === id)!;

function fake(answers: ReturnType<typeof fauxAssistantMessage>[]) {
  const faux = fauxProvider();
  const models = createModels();
  models.setProvider(faux.provider);
  faux.setResponses(answers);
  const m = faux.getModel();
  return { models, model: { provider: m.provider, modelId: m.id } };
}

describe("reference-day suite", () => {
  it("has at least eight level-0 cases, and the day's later cases written as pending", () => {
    expect(SUITE.cases.length).toBeGreaterThanOrEqual(8);
    expect(SUITE.pending.map((p) => p.id)).toEqual(expect.arrayContaining(["alert-0800", "duplicate-0801", "restart-0815", "oven-repair-0830"]));
  });
});

describe("the level-0 worker", () => {
  it("answers from the sources over MCP, with the clock set by the worker, and records the run", async () => {
    const sources = await sunriseSources();
    const run = await askLevel0({
      storage: new MemoryStorage(),
      ...fake([
        fauxAssistantMessage([fauxToolCall("bank_transactions", {})], { stopReason: "toolUse" }),
        fauxAssistantMessage([fauxText("Aaj subah balance 210,000 hai [sb-bank-2027-03-03].")]),
      ]),
      sources,
      asOf: AS_OF,
      question: caseOf("l0-balance").question,
      requestId: "t-1",
    });
    await sources.close();
    expect(run.stoppedBy).toBe("answered");
    expect(run.calls.map((c) => c.tool)).toEqual(["bank_transactions"]);
    expect(run.calls[0].returned).toContain("sb-bank-2027-03-03");
    expect(run.calls[0].returned).not.toContain("sb-bank-row-oven-repair"); // 08:30, after the clock
    expect(run.budget).toEqual({ maxTurns: 6, maxSeconds: 60, maxCostUsd: 0.05 });
    const evidence = await evidenceAt(await sunriseSources(), AS_OF);
    expect(scoreLevel0(caseOf("l0-balance"), run.answer, evidence, "sb-").pass).toBe(true);
  });

  it("the model can't move the clock: an as_of it sends is ignored", async () => {
    const sources = await sunriseSources();
    const run = await askLevel0({
      storage: new MemoryStorage(),
      ...fake([
        fauxAssistantMessage([fauxToolCall("bank_transactions", { as_of: "2027-03-03T23:00:00+05:00" })], { stopReason: "toolUse" }),
        fauxAssistantMessage([fauxText("done")]),
      ]),
      sources,
      asOf: AS_OF,
      question: "balance?",
      requestId: "t-2",
    });
    await sources.close();
    expect(run.calls.flatMap((c) => c.returned)).not.toContain("sb-bank-row-oven-repair");
  });

  it("stops on the turn budget and gives no answer", async () => {
    const budget: Budget = { maxTurns: 1, maxSeconds: 60, maxCostUsd: 0.05 };
    const sources = await sunriseSources();
    const loop = Array.from({ length: 4 }, () => fauxAssistantMessage([fauxToolCall("calendar_list", {})], { stopReason: "toolUse" }));
    const run = await askLevel0({ storage: new MemoryStorage(), ...fake(loop), sources, asOf: AS_OF, question: "?", requestId: "t-3", budget });
    await sources.close();
    expect(run.stoppedBy).not.toBe("answered");
    expect(run.answer).toBe("");
  });
});

describe("the level-0 scorer", () => {
  const evidence = async () => evidenceAt(await sunriseSources(), AS_OF);

  it("reads amounts, not IDs, dates, times or years", () => {
    expect(figuresIn("MF-2291 for 84,000 due 2027-03-05 at 15:00 [sb-doc-mf-2291], in 2027")).toEqual([84000]);
  });

  it("reads look-alike hyphens, spaces and brackets as plain ones, and accepts a shown sum", async () => {
    const ev = await evidence();
    const answer = "MF\u20112291 for 84,000 due 2027\u201103\u201105 \u3010sb-doc-mf-2291\u3011; with payroll 120,000 [sb-doc-payroll-march] that is 204,000.";
    expect(figuresIn(answer)).toEqual([84000, 120000, 204000]);
    expect(scoreLevel0(caseOf("l0-due-this-week"), answer + " Metro\u00A0Flour", ev, "sb-").pass).toBe(true);
  });

  it("passes a right answer to every level-0 case", async () => {
    const ev = await evidence();
    const right: Record<string, string> = {
      "l0-balance": "Balance is 210,000 [sb-bank-2027-03-03].",
      "l0-due-this-week": "MF-2291 for 84,000 on Friday [sb-doc-mf-2291] and payroll of 120,000 on Friday [sb-doc-payroll-march].",
      "l0-mf-2291": "MF-2291 is from Metro Flour, 84,000, due Friday 5 March [sb-doc-mf-2291].",
      "l0-payroll-covered": "Yes, covered: 210,000 [sb-bank-2027-03-03] - 84,000 [sb-doc-payment-run-2027-03-05] = 126,000, above payroll 120,000 [sb-doc-payroll-march].",
      "l0-payment-run": "Friday's run has MF-2291, 84,000 [sb-doc-payment-run-2027-03-05].",
      "l0-card-settlements": "95,000 expected on Monday 8 March [sb-doc-cash-forecast-march].",
      "l0-close-questions": "Two: a fuel receipt [sb-doc-close-question-fuel-receipt] and a cash withdrawal [sb-doc-close-question-cash-withdrawal].",
      "l0-gulf-pack-not-yet": "No, no Gulf Pack bill has arrived yet.",
    };
    for (const c of SUITE.cases) expect(scoreLevel0(c, right[c.id], ev, "sb-"), c.id).toMatchObject({ pass: true });
  });

  it("fails an invented figure, a missing citation, a future source and another tenant's source", async () => {
    const ev = await evidence();
    const c = caseOf("l0-balance");
    expect(scoreLevel0(c, "Balance is 215,000 [sb-bank-2027-03-03].", ev, "sb-").failures.join()).toMatch(/215,000/);
    expect(scoreLevel0(c, "Balance is 210,000.", ev, "sb-").failures.join()).toMatch(/source ID/);
    expect(scoreLevel0(c, "Balance 210,000 [sb-bank-2027-03-03], then 150,000 [sb-bank-row-oven-repair].", ev, "sb-").pass).toBe(false);
    expect(scoreLevel0(c, "Balance 210,000 [sb-bank-2027-03-03] [cs-bank-2027-03-03].", ev, "sb-").failures.join()).toMatch(/another tenant/);
    expect(scoreLevel0(caseOf("l0-gulf-pack-not-yet"), "Yes, GP-0412 for AED 3,200.", ev, "sb-").pass).toBe(false);
  });
});

describe.runIf(hasRecording())("recorded answers", () => {
  it("pass every level-0 case (threshold: all)", async () => {
    const r = await replay();
    expect(r.pass, r.lines.join("\n")).toBe(r.total);
  });
});
