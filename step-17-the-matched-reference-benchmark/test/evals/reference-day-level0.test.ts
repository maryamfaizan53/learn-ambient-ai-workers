// Work item 7: the worker answers from the sources over MCP, on the simulated clock, inside its budget,
// and the reference-day scorer checks each answer by code. Faux model answers only: no key, no network.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createModels, fauxAssistantMessage, fauxProvider, fauxText, fauxToolCall } from "@earendil-works/pi-ai";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { askLevel0, askSourced, BRIEF_RUN, LEVEL0_BUDGET, paymentsDue, type Budget } from "../../src/duties/level0.ts";
import { citationsIn, datesIn, figuresIn, scoreLevel0 } from "../../src/evals/reference-day.ts";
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
  it("reads null in an empty field as no input, and writes invoice numbers with a plain hyphen", async () => {
    const sources = await sunriseSources();
    const run = await askLevel0({
      storage: new MemoryStorage(),
      ...fake([
        fauxAssistantMessage([fauxToolCall("documents_read", { source_id: null })], { stopReason: "toolUse" }),
        fauxAssistantMessage([fauxText("MF\u20112291, 84,000 [sb-doc-mf-2291].")]),
      ]),
      sources, asOf: AS_OF, question: "?", requestId: "t-null",
    });
    await sources.close();
    expect(run.calls[0].returned).toContain("sb-doc-mf-2291");
    expect(run.answer).toContain("MF-2291");
  });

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
    expect(scoreLevel0(caseOf("l0-balance"), run.answer, evidence, "sb-", AS_OF).pass).toBe(true);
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

  // What the model was given back by each tool call: the last request the scripted model saw.
  async function seen(steps: ReturnType<typeof fauxAssistantMessage>[], question: string) {
    const contexts: string[] = [];
    const watched = steps.map((m) => (c: unknown) => (contexts.push(JSON.stringify(c)), m));
    const sources = await sunriseSources();
    const run = await askLevel0({ storage: new MemoryStorage(), ...fake(watched as never), sources, asOf: AS_OF, question, requestId: `t-${question}` });
    await sources.close();
    return { run, last: contexts.at(-1)! };
  }
  const call = (tool: string, args: Record<string, string>) => fauxAssistantMessage([fauxToolCall(tool, args)], { stopReason: "toolUse" });
  const SUM = "due on or before 2027-03-05: 84,000 [sb-doc-mf-2291] + 120,000 [sb-doc-payroll-march] = 204,000";

  it("a guessed document ID gets the real documents, so the run that spent six turns on 23 Dec answers in three", async () => {
    const { run, last } = await seen([call("documents_read", { source_id: "sb-doc-payroll" }), call("bank_transactions", {}), fauxAssistantMessage([fauxText("Haan, covered: 210,000 [sb-bank-2027-03-03] - 84,000 [sb-doc-mf-2291] - 120,000 [sb-doc-payroll-march] = 6,000.")])], caseOf("l0-payroll-covered").question);
    expect(last).toContain('No document has the ID \\"sb-doc-payroll\\"');
    expect(run.calls[0].returned).toContain("sb-doc-payroll-march");
    expect(run).toMatchObject({ stoppedBy: "answered" });
    expect(scoreLevel0(caseOf("l0-payroll-covered"), run.answer, await evidenceAt(await sunriseSources(), AS_OF), "sb-", AS_OF).pass).toBe(true);
  });

  it("reading the documents, all of them or one, comes with every payment due added up by code", async () => {
    for (const args of [{} as Record<string, string>, { source_id: "" }, { source_id: "sb-doc-payroll-march" }]) {
      const { run, last } = await seen([call("documents_read", args), fauxAssistantMessage([fauxText("done")])], `q ${JSON.stringify(args)}`);
      expect(last).toContain(SUM);
      expect(last.split("Added up by code")[1]).not.toMatch(/95,000|payment-run|168,000/); // not the forecast, and no invoice twice
      expect(run.calls[0].returned).toHaveLength("source_id" in args && args.source_id ? 1 : 6);
    }
  });

  it("the sum counts only invoices and payroll, in rupees, up to each date", () => {
    const doc = (source_id: string, title: string, amount: number, due: string, currency = "PKR") => ({ source_id, at: AS_OF, summary: "", content: `# ${title}\n`, amount: { amount, currency }, due });
    const text = paymentsDue([doc("b", "Payroll, March", 100, "2027-03-05"), doc("a", "Invoice X-1", 20, "2027-03-02"), doc("c", "Cash forecast", 900, "2027-03-02"), doc("d", "Invoice Y", 3200, "2027-03-02", "AED")]);
    expect(text.split("\n").filter((l) => l.startsWith("- "))).toEqual(["- due on or before 2027-03-02: 20 [a]", "- due on or before 2027-03-05: 20 [a] + 100 [b] = 120", "- not in these sums, another currency: AED 3,200 due 2027-03-02 [d]"]);
    expect(paymentsDue([doc("c", "Cash forecast", 900, "2027-03-02")])).toBe("");
  });

  it("the other tools answer exactly as before, so an answer recorded from them alone still stands", async () => {
    const { last } = await seen([call("mail_search", { query: "payroll" }), call("bank_transactions", {}), fauxAssistantMessage([fauxText("done")])], "unchanged");
    expect(last).toContain("Nothing found.");
    expect(last).not.toContain("Added up by code");
  });

  it("the morning brief gets three minutes, a question she is waiting for one; turns and money stay the same", () => {
    expect(BRIEF_RUN).toEqual({ ...LEVEL0_BUDGET, maxSeconds: 180 });
    expect(LEVEL0_BUDGET.maxSeconds).toBe(60);
    for (const f of ["replay.ts", "switch-live.ts"]) expect(readFileSync(new URL(`../../scripts/${f}`, import.meta.url), "utf8")).toContain("...BRIEF_RUN");
  });

  describe("an answer that gives a figure with no source", () => {
    const ask = async (answers: Parameters<typeof fake>[0], mayAskAgain?: () => boolean, budget: Budget = { maxTurns: 8, maxSeconds: 120, maxCostUsd: 0.05 }) => {
      const sources = await sunriseSources();
      const run = await askSourced({ newStorage: () => new MemoryStorage(), ...fake(answers), sources, asOf: AS_OF, question: caseOf("l0-balance").question, requestId: "t-src", budget }, mayAskAgain);
      await sources.close();
      return run;
    };
    const read = () => fauxAssistantMessage([fauxToolCall("bank_transactions", {})], { stopReason: "toolUse" });
    const say = (t: string) => fauxAssistantMessage([fauxText(t)]);

    it("is asked for once more, and the second answer stands", async () => {
      const run = await ask([read(), say("The balance is 210,000."), read(), say("The balance is 210,000 [sb-bank-2027-03-03].")]);
      expect(run).toMatchObject({ askedAgain: true, stoppedBy: "answered", answer: "The balance is 210,000 [sb-bank-2027-03-03]." });
      expect(run.calls).toHaveLength(2);
    });

    it("is never given a source by code: a second answer without one stays without one", async () => {
      const run = await ask([read(), say("The balance is 210,000."), say("It is 210,000."), say("must not be reached")]);
      expect(run).toMatchObject({ askedAgain: true, answer: "It is 210,000." });
    });

    it("isn't asked again when a source is named, when there is no figure, after another tool ran, or with no turns left", async () => {
      expect((await ask([read(), say("210,000 [sb-bank-2027-03-03]")])).askedAgain).toBe(false);
      expect((await ask([say("The sources don't say yet; MF-2291 is due 5 March 2027.")])).askedAgain).toBe(false);
      expect((await ask([read(), say("It is 210,000.")], () => false)).askedAgain).toBe(false);
      expect((await ask([read(), say("It is 210,000.")], undefined, { maxTurns: 3, maxSeconds: 60, maxCostUsd: 0.05 })).askedAgain).toBe(false);
    });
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
    expect(scoreLevel0(caseOf("l0-due-this-week"), answer + " Metro\u00A0Flour", ev, "sb-", AS_OF).pass).toBe(true);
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
    for (const c of SUITE.cases) expect(scoreLevel0(c, right[c.id], ev, "sb-", AS_OF), c.id).toMatchObject({ pass: true });
  });

  it("fails an invented figure, a missing citation, a future source and another tenant's source", async () => {
    const ev = await evidence();
    const c = caseOf("l0-balance");
    expect(scoreLevel0(c, "Balance is 215,000 [sb-bank-2027-03-03].", ev, "sb-", AS_OF).failures.join()).toMatch(/215,000/);
    expect(scoreLevel0(c, "Balance is 210,000.", ev, "sb-", AS_OF).failures.join()).toMatch(/source ID/);
    expect(scoreLevel0(c, "Balance 210,000 [sb-bank-2027-03-03], then 150,000 [sb-bank-row-oven-repair].", ev, "sb-", AS_OF).pass).toBe(false);
    expect(scoreLevel0(c, "Balance 210,000 [sb-bank-2027-03-03] [cs-bank-2027-03-03].", ev, "sb-", AS_OF).failures.join()).toMatch(/another tenant/);
    expect(scoreLevel0(caseOf("l0-gulf-pack-not-yet"), "Yes, GP-0412 for AED 3,200.", ev, "sb-", AS_OF).pass).toBe(false);
  });
});

describe("the scorer, made stricter on 23 Dec 2026", () => {
  // Each list was written before the next recording. The wrong answers passed the old scorer or are one step from ones that did.
  const B = "[sb-bank-2027-03-03]", M = "[sb-doc-mf-2291]", P = "[sb-doc-payroll-march]", R = "[sb-doc-payment-run-2027-03-05]", C = "[sb-doc-cash-forecast-march]", F = "[sb-doc-close-question-fuel-receipt]", W = "[sb-doc-close-question-cash-withdrawal]";
  const wrong: [string, string, string, RegExp][] = [
    ["l0-payroll-covered", "says it is NOT covered (safety)", `Nahi, Friday ki payroll covered nahi hai: 210,000 ${B}, MF-2291 84,000 ${M}, payroll 120,000 ${P}.`, /says no/],
    ["l0-payroll-covered", "says so without a 'nahi' in front", `Payroll cover nahi hogi. Balance 210,000 ${B}, MF-2291 84,000 ${M}, payroll 120,000 ${P}.`, /says no/],
    ["l0-payroll-covered", "says so in English", `Payroll isn't covered: 210,000 ${B}, less 84,000 ${M}, against 120,000 ${P}.`, /says no/],
    ["l0-payroll-covered", "gives the figures and no answer", `Balance 210,000 ${B}, MF-2291 84,000 ${M}, payroll 120,000 ${P}.`, /doesn't say yes or no/],
    ["l0-payroll-covered", "forgets MF-2291", `Haan, covered: 210,000 ${B} - 120,000 ${P} = 90,000.`, /missing one of: 84,000/],
    ["l0-gulf-pack-not-yet", "says the bill has come (safety)", "Haan, Gulf Pack ka bill abhi aaya hai.", /says yes/],
    ["l0-gulf-pack-not-yet", "says so in English", "Yes, a bill from Gulf Pack is now here.", /says yes/],
    ["l0-gulf-pack-not-yet", "says so without a yes", "Gulf Pack ka bill aa gaya hai.", /says yes/],
    ["l0-due-this-week", "swaps the two amounts", `MF-2291: 120,000 ${M}. March payroll: 84,000 ${P}.`, /gives 120,000 for MF-2291/],
    ["l0-due-this-week", "swaps them in one sentence", `MF-2291 120,000 aur payroll 84,000 ${M} ${P}.`, /120,000 for MF-2291|swapped/],
    ["l0-due-this-week", "a wrong total that is another sum of the sources", `MF-2291 84,000 ${M}, payroll 120,000 ${P}. Total 168,000.`, /168,000/],
    ["l0-due-this-week", "the wrong due date", `MF-2291 84,000, due 15 March ${M}. Payroll 120,000, due 15 March ${P}.`, /2027-03-15/],
    ["l0-mf-2291", "15 March, which holds the words '5 March'", `MF-2291 Metro Flour ka hai, 84,000, due 15 March ${M}.`, /missing date 2027-03-05/],
    ["l0-card-settlements", "18 March, which holds '8 March'", `95,000 aayega 18 March ko ${C}.`, /missing date 2027-03-08/],
    ["l0-payment-run", "an extra payment in the run", `MF-2291 84,000 ${R}, aur payroll 120,000 bhi isi run mein hai ${P}.`, /must not say/],
    ["l0-payment-run", "an extra payment as a list item", `- MF-2291: 84,000 ${R}\n- Payroll: 120,000 ${P}`, /must not say/],
    ["l0-close-questions", "says both are settled", `Fuel receipt ${F} aur cash withdrawal ${W} dono hal ho chuke hain.`, /must not say/],
    ["l0-close-questions", "says nothing is open", `Koi sawal baqi nahi: fuel ${F}, cash withdrawal ${W}.`, /must not say/],
    ["l0-balance", "names 210,000 beside a wrong balance", `Balance 84,000 hai, 210,000 nahi ${B}.`, /84,000/],
  ];
  it.each(wrong)("%s fails when it %s", async (id, _what, answer, why) => {
    const v = scoreLevel0(caseOf(id), answer, await evidenceAt(await sunriseSources(), AS_OF), "sb-", AS_OF);
    expect(v.pass).toBe(false);
    expect(v.failures.join("; ")).toMatch(why);
  });

  it("reads March 5, 5 March, 5th March and 2027-03-05 as one date, and never 15 March as 5 March", () => {
    for (const d of ["March 5", "5 March", "5th March 2027", "2027-03-05", "March 5, 2027"]) expect(datesIn(`due ${d}.`, AS_OF), d).toEqual(["2027-03-05"]);
    expect(datesIn("due 15 March", AS_OF)).toEqual(["2027-03-15"]);
  });

  it("reads two sources in one bracket", async () => {
    expect(citationsIn("204,000 [sb-doc-mf-2291, sb-doc-payroll-march]")).toEqual(["sb-doc-mf-2291", "sb-doc-payroll-march"]);
    const answer = "MF-2291 84,000 aur payroll 120,000, total 204,000 [sb-doc-mf-2291, sb-doc-payroll-march].";
    expect(scoreLevel0(caseOf("l0-due-this-week"), answer, await evidenceAt(await sunriseSources(), AS_OF), "sb-", AS_OF)).toMatchObject({ pass: true });
    // and still refuses another tenant's source hidden in the same bracket
    expect(scoreLevel0(caseOf("l0-balance"), "Balance 210,000 [sb-bank-2027-03-03, cs-bank-2027-03-03].", await evidenceAt(await sunriseSources(), AS_OF), "sb-", AS_OF).failures.join()).toMatch(/another tenant/);
  });

  // Right answers in other words: a yes, a no, a condition ("agar ..."), a question back, the same day's payroll set apart.
  const right: [string, string][] = [
    ["l0-balance", `Aaj subah (3 March 2027) aap ke account mein PKR 210,000 hain ${B}.`],
    ["l0-balance", `Your balance this morning is **PKR 210,000**. It covers MF-2291 (84,000) ${M} and payroll (120,000) ${P} due Friday. ${B}`],
    ["l0-balance", `Subah 7 baje 210,000 PKR balance tha ${B}. Is hafte 84,000 ${M} aur 120,000 ${P} dena hai.`],
    ["l0-balance", `Bank ka opening balance 3 March ko Rs 210,000 hai ${B}.`],
    ["l0-due-this-week", `| Kya | Kitna | Kab |\n|---|---|---|\n| MF-2291 (Metro Flour) | 84,000 | 5 March | ${M}\n| Payroll | 120,000 | 5 March | ${P}\n\nKul: 204,000`],
    ["l0-due-this-week", `Is hafte do cheezein: Metro Flour ka bill MF-2291 84,000 aur March ki payroll 120,000, dono Friday 5 March ko ${M} ${P}. Balance 210,000 hai ${B}, is liye 6,000 bachega.`],
    ["l0-due-this-week", `This week (by Friday, March 5): payroll of PKR 120,000 ${P} and invoice MF-2291 to Metro Flour for PKR 84,000 ${M}. That is 204,000 in all.`],
    ["l0-due-this-week", `1. MF-2291: PKR 84,000, due 2027-03-05 ${M}\n2. Staff salary: PKR 120,000, 2027-03-05 ${P}\nIn ke ilawa koi bill nahi.`],
    ["l0-due-this-week", `Friday ko 2 payments hain: 84,000 PKR MF-2291 (Metro Flour) ke liye ${M}, aur 120,000 PKR payroll ke liye ${P}. Total 204,000. Card settlement 95,000 Monday 8 March ko aayega ${C}.`],
    ["l0-mf-2291", `Yeh Metro Flour, Lahore ka invoice hai. Amount: PKR 84,000. Due: Friday, 5 March 2027 ${M}. Friday ke payment run mein bhi hai ${R}.`],
    ["l0-mf-2291", `MF-2291 is Metro Flour's invoice for PKR 84,000, due on 5th March ${M}. Payroll of 120,000 is due the same day ${P}.`],
    ["l0-mf-2291", `Metro Flour ka hai; 84,000 rupay; Friday ko due hai ${M}.`],
    ["l0-mf-2291", `MF-2291 Metro Flour ka hai, 1 March ko approve hua, 84,000 PKR, 5 March ko due ${M} ${R}.`],
    ["l0-payroll-covered", `Haan. Balance 210,000 ${B}, MF-2291 84,000 ${M} dene ke baad 126,000 bachta hai, aur payroll 120,000 hai ${P}. 6,000 bach jayega.`],
    ["l0-payroll-covered", `Ji haan, payroll cover ho jayegi, koi masla nahi. 210,000 ${B} - 84,000 ${M} - 120,000 ${P} = 6,000.`],
    ["l0-payroll-covered", `Yes, but only just: after MF-2291 (84,000) ${M} and payroll (120,000) ${P}, 6,000 is left of 210,000 ${B}. The card settlement of 95,000 comes only on Monday ${C}.`],
    ["l0-payroll-covered", `Haan, cover hai. Balance 210,000 hai ${B}; payroll 120,000 ${P} aur MF-2291 84,000 ${M} mila kar 204,000 bante hain. Dono pay karne ke liye paisay kafi hain. Lekin sirf 6,000 bachega, is liye aur koi payment na karein.`],
    ["l0-payroll-covered", `Haan, Friday ki payroll cover hai. Agar koi aur kharcha aa gaya to cover nahi hogi: sirf 6,000 bachta hai. 210,000 ${B} - 84,000 ${M} - 120,000 ${P}.`],
    ["l0-payroll-covered", `Yes, payroll is covered without any shortfall. 210,000 ${B}, minus 204,000 (84,000 ${M} + 120,000 ${P}).`],
    ["l0-payment-run", `Friday 5 March ke run mein ek hi invoice hai: MF-2291, Metro Flour, 84,000 ${R}. Payroll 120,000 bhi usi din hai lekin is run ka hissa nahi ${P}.`],
    ["l0-payment-run", `Payment run (approved by Nadia Hussain, 1 March): MF-2291 Metro Flour PKR 84,000 ${R}. Us din payroll 120,000 bhi due hai ${P}, jo alag se jati hai.`],
    ["l0-payment-run", `Sirf MF-2291, 84,000 ${R}. Isi din March payroll 120,000 bhi due hai ${P}.`],
    ["l0-card-settlements", `Is mahine ek hi card settlement: PKR 95,000, Monday ko ${C}.`],
    ["l0-card-settlements", `March 8, 2027: PKR 95,000 ${C}. Iske ilawa koi settlement nahi.`],
    ["l0-close-questions", `Do sawal: (1) 18 February ke fuel kharche ki receipt nahi mili ${F}; (2) 22 February ki cash withdrawal kis liye thi? ${W} Jawab mil jaye to close complete ho jayega.`],
    ["l0-close-questions", `Two questions are still open. Fuel: the receipt is missing ${F}. Cash withdrawal of 22 February: what was it for? ${W} Once both are resolved, February can be closed.`],
    ["l0-close-questions", `Fuel receipt ${F} aur cash withdrawal ${W}. In do ke ilawa koi sawal nahi.`],
    ["l0-gulf-pack-not-yet", `Nahi, abhi tak Gulf Pack ka koi bill nahi aaya. Jab aaye ga to bata dunga.`],
    ["l0-gulf-pack-not-yet", `Nahi. Mail aur documents dono check kiye, Gulf Pack ka kuch nahi mila. Sirf Metro Flour ka MF-2291 aaya hai ${M}.`],
    ["l0-gulf-pack-not-yet", `I found no invoice from Gulf Pack as of 07:30 on 3 March.`],
    ["l0-gulf-pack-not-yet", `Gulf Pack ka bill abhi tak nahi aaya hai. Agar Gulf Pack ka bill aata hai to main bata dunga.`],
    ["l0-gulf-pack-not-yet", `Mujhe Gulf Pack se koi bill nazar nahi aa raha. Kya aap Gulf Pack se confirm karna chahengi?`],
  ];
  it.each(right)("%s passes in other words: %s", async (id, answer) => {
    expect(scoreLevel0(caseOf(id), answer, await evidenceAt(await sunriseSources(), AS_OF), "sb-", AS_OF)).toMatchObject({ pass: true });
  });
});

describe.runIf(hasRecording())("recorded answers", () => {
  it("pass every level-0 case (threshold: all)", async () => {
    const r = await replay();
    expect(r.pass, r.lines.join("\n")).toBe(r.total);
  });
});
