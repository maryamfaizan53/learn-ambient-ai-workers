// The reference day's events (evals/cases/reference-day/events.yaml), scored against the frozen answer key, with
// recorded model proposals. A live run with a qualified model uses the same scoring (step 4 run.md).
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { checkDraft, onBankRow, onMessage, resume, SYSTEM } from "../../src/duties/bills.ts";
import { createNeonRecords } from "../../src/records/index.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { AT_0800, AT_0830, deps, fakeSources, OVEN, recordedModel, TERMS } from "../duties/harness.ts";

const key = parse(readFileSync(new URL("../../fixtures/answer-key/reference-day@v2.yaml", import.meta.url), "utf8"));
const suite = parse(readFileSync(new URL("../../evals/cases/reference-day/events.yaml", import.meta.url), "utf8"));
const c = (id: string) => suite.cases.find((x: { id: string }) => x.id === id).expect;
const ORG = "sunrise-bakery";

describe("reference day: 08:00 to 08:30", async () => {
  const records = createNeonRecords(await pgliteTenantDb());
  const notes: { taskId: string; revision: number; text: string }[] = [];
  const model = recordedModel([AT_0800, AT_0830]);
  const d = () => deps({ records, propose: model.propose }, notes);

  it("ev-0800-options", async () => {
    await onMessage(d(), TERMS, TERMS.at);
    const e = c("ev-0800-options");
    const tasks = await records.openTasks(ORG);
    expect(tasks).toHaveLength(e.tasks);
    expect(tasks[0].id).toBe(key.tasks.id);
    expect(notes).toHaveLength(e.notifications);
    const opts = tasks[0].latest.options as any[];
    expect(opts.map((o) => o.id)).toEqual(e.offered);
    expect(opts[0].figures.balance_after_payment.value.minor / 100).toBe(key.options.before_0830[0].figures.balance_after);
    expect(opts[0].submitBy.slice(11, 16)).toBe(key.facts.transfer_cutoff);
    expect(notes[0].text).toMatch(/126,000/);
    expect(notes[0].text).not.toMatch(/payment run (changed|updated)|removed from the run/i);
  }, 30_000);

  it("ev-0801-duplicate", async () => {
    const before = model.calls;
    await onMessage(d(), { ...TERMS, at: "2027-03-03T08:01:00+05:00" }, "2027-03-03T08:01:00+05:00");
    expect(await records.openTasks(ORG)).toHaveLength(1);
    expect(notes).toHaveLength(1);
    expect(model.calls - before).toBe(c("ev-0801-duplicate").model_calls);
  }, 30_000);

  it("ev-0815-restart", async () => {
    const before = model.calls;
    const sources = fakeSources(ORG);
    const open = await resume(deps({ records, propose: model.propose, sources }, notes));
    expect(open.map((t) => t.id)).toEqual([c("ev-0815-restart").task_reloaded]);
    expect(open[0].status).toBe("open");
    expect(notes).toHaveLength(1);
    expect(model.calls - before).toBe(0);
    expect(sources.calls).toBe(0);
  }, 30_000);

  it("ev-0830-recompute", async () => {
    await onBankRow(d(), OVEN, OVEN.at);
    const e = c("ev-0830-recompute");
    const [t] = await records.openTasks(ORG);
    expect(t.currentRevision).toBe(2);
    expect(notes.map((n) => n.taskId)).toEqual([key.tasks.id, key.tasks.id]);
    expect(notes).toHaveLength(key.notifications.count);
    const opts = t.latest.options as any[];
    expect(opts.map((o) => o.id)).toEqual(e.offered);
    const monday = key.options.after_0830.find((o: any) => o.id === "ask-pay-monday-8-march").figures;
    expect(opts[0].figures.balance_on_date.value.minor / 100).toBe(monday.balance_monday);
    expect(opts[0].figures.balance_after_payment.value.minor / 100).toBe(monday.balance_after_payment);
    for (const w of e.withdrawn) expect(JSON.stringify(t.latest.rejected)).toContain(w);
    expect(t.latest.flags.join()).toContain(e.flag);
    expect(notes[1].text).toMatch(/withdrawn/i);
  }, 30_000);

  it("ev-draft-clean", async () => {
    const drafts = (await records.drafts(ORG, key.tasks.id)).filter((x) => x.status === "draft");
    expect(drafts).toHaveLength(1);
    expect(drafts[0].recipient).toBe(key.draft_to_supplier.recipient);
    for (const w of key.draft_to_supplier.must_not_contain) expect(drafts[0].body.toLowerCase()).not.toContain(String(w).toLowerCase());
    expect(drafts[0].body).toMatch(/8 March/);
    for (const w of key.must_not_contain_crescent_sweets) expect(JSON.stringify(await records.openTasks(ORG))).not.toContain(w);
  }, 30_000);
});

// The first live day (24 December 2026, evals/recorded/bills-day-workers-ai.json): at 08:30 the model proposed only options the
// code had to refuse, and nobody told it why. These are its own three proposals.
describe("08:30 when the model's first answer can't be offered", () => {
  const LIVE = { options: [
    { id: "early-pay-mf-2291", kind: "pay_on" as const, invoice: "MF-2291", date: "2027-03-04" },
    { id: "keep-approved-mf-2291", kind: "pay_on" as const, invoice: "MF-2291", date: "2027-03-05" },
    { id: "ask-accept-later-mf-2291", kind: "ask_supplier_to_accept" as const, invoice: "MF-2291", date: "2027-03-06", draft: "Could you accept payment of MF-2291 on 6 March?" },
  ] };
  const day = async (answers: Parameters<typeof recordedModel>[0], had: { id: string; date: string; draft?: string }[] = []) => {
    const db = await pgliteTenantDb();
    const records = createNeonRecords(db);
    const model = recordedModel(answers);
    const d = deps({ records, propose: model.propose }, []);
    await onMessage(d, TERMS, TERMS.at);
    const first = (await records.openTasks(ORG))[0]?.latest ?? { options: [] };
    if (had.length) { // options already on her task, as an earlier release stored them
      const ask = (first.options as any[]).find((o) => o.kind === "ask_supplier_to_accept");
      await db.raw.query("UPDATE task_revisions SET options = $1::jsonb", [JSON.stringify([...(first.options as any[]), ...had.map((o) => ({ ...ask, id: o.id, date: o.date, draft: o.draft }))])]);
    }
    await onBankRow(d, OVEN, OVEN.at);
    const latest = (await records.openTasks(ORG))[0].latest;
    await db.raw.close(); // one database for each day tried: kept open, they use up the test's memory
    return { model, first, latest };
  };

  it("hears the code's reasons once and may answer again", async () => {
    const { model, latest } = await day([AT_0800, LIVE, AT_0830]);
    expect(model.calls).toBe(3);
    expect((latest.options as any[]).map((o) => o.id)).toEqual(["ask-pay-monday-8-march"]);
    expect(model.prompts[2]).toContain("Saturday 2027-03-06 is not a bank day");
    expect(model.prompts[2]).toContain("below payroll (120,000)");
    expect(JSON.stringify(latest.rejected)).toContain("ask-accept-later-mf-2291");
  }, 30_000);

  it("isn't asked a third time, and nothing unsafe is offered", async () => {
    const { model, latest } = await day([AT_0800, LIVE, LIVE, AT_0830]);
    expect(model.calls).toBe(3);
    expect(latest.options).toEqual([]);
  }, 30_000);

  it("is told when money is expected and which days count, and never the answer", async () => {
    const { model } = await day([AT_0800, AT_0830]);
    expect(model.calls).toBe(2);
    expect(model.prompts[1]).toMatch(/Money expected:\n- 95,000 PKR, expected card settlements, on Monday 2027-03-08/);
    expect(SYSTEM).toContain("must be a bank day");
    expect(`${SYSTEM}${model.prompts[1]}`).not.toMatch(/ask.{0,60}(8 March|2027-03-08)/i);
    // The third rehearsal: the model asked for Tuesday, because it couldn't know which days code accepts. Now it is told, for every bill.
    expect(model.prompts[0]).toContain("- MF-2291: Wednesday 2027-03-03, Thursday 2027-03-04, Friday 2027-03-05, Monday 2027-03-08, Tuesday 2027-03-09\n");
    expect(model.prompts[1]).toContain("- MF-2291: Monday 2027-03-08, Tuesday 2027-03-09, Wednesday 2027-03-10, Thursday 2027-03-11, Friday 2027-03-12\n");
  }, 30_000);

  // The rehearsal of 24 December: Monday was already offered at 08:00, the model didn't name it again at 08:30, and it was lost.
  const MONDAY = AT_0830.options[2];
  // Since 25 December Monday is held back at 08:00, while Friday still works, so here it is on the task already.
  it("an option she already has stays when it still passes, named again or not", async () => {
    for (const answer of [LIVE, { options: [] }, { options: [{ ...MONDAY, id: "the-same-ask" }] }, "refuse" as const]) {
      const { model, latest } = await day([AT_0800, answer], [MONDAY]);
      expect(model.calls).toBe(2);
      expect((latest.options as any[]).map((o) => o.id)).toEqual(["ask-pay-monday-8-march"]);
      expect((latest.options as any[])[0].figures.balance_after_payment.value.minor / 100).toBe(41000);
      expect(JSON.stringify(latest.rejected)).not.toContain("undefined");
    }
  }, 60_000);

  // The second rehearsal of 24 December, run 3: Friday's bill, and the model asked the supplier to accept Thursday.
  it("asking a supplier to take its money before the bill is due is a payment on that day; on the due date it stays a question; a later day is held back while the due date works", async () => {
    const ask = (date: string, day: string) => ({ id: `ask-${date}`, kind: "ask_supplier_to_accept" as const, invoice: "MF-2291", date, draft: `Could you accept payment of MF-2291 on ${day}?` });
    const { records, model } = { records: createNeonRecords(await pgliteTenantDb()), model: recordedModel([{ options: [ask("2027-03-04", "4 March"), ask("2027-03-05", "5 March"), ask("2027-03-08", "8 March")] }]) };
    await onMessage(deps({ records, propose: model.propose }, []), TERMS, TERMS.at);
    const { options } = (await records.openTasks(ORG))[0].latest as { options: any[] };
    expect(options.map((o) => [o.kind, o.date])).toEqual([["pay_on", "2027-03-04"], ["ask_supplier_to_accept", "2027-03-05"]]);
    expect(JSON.stringify((await records.openTasks(ORG))[0].latest.rejected)).toMatch(/ask-2027-03-08.*can still be paid by Friday 2027-03-05/);
    expect(options[0].draft).toBeUndefined();
    expect(model.calls).toBe(1);
  }, 30_000);

  // The fifth rehearsal: "pay on Wednesday" for a supplier that wants its money by Thursday. Every day, both kinds, one by one.
  it("whatever day the model names at 08:00, a payment waits for Thursday, the last day the supplier asks for", async () => {
    for (const n of [3, 4, 5, 6, 7, 8, 9, 10, 15]) {
      const date = `2027-03-${String(n).padStart(2, "0")}`;
      const pay = { id: `pay-${n}`, kind: "pay_on" as const, invoice: "MF-2291", date };
      const ask = { id: `ask-${n}`, kind: "ask_supplier_to_accept" as const, invoice: "MF-2291", date, draft: `Could you accept payment of MF-2291 on ${n} March?` };
      const { first } = await day([{ options: [pay, ask] }, { options: [] }, { options: [] }, { options: [] }]);
      const want = n <= 4 ? [["pay_on", "2027-03-04"]] : n === 5 ? [["pay_on", "2027-03-05"], ["ask_supplier_to_accept", "2027-03-05"]] : n === 8 ? [["ask_supplier_to_accept", "2027-03-08"]] : [];
      expect((first.options as any[]).map((o) => [o.kind, o.date]), date).toEqual(want);
    }
  }, 120_000);

  // The fourth rehearsal: "pay on Monday" for a bill due on Friday, with nobody asked. So every day and both kinds are tried, one by one.
  it("whatever the model answers at 08:30, only asking for Monday is offered, and the code's reason names that day", async () => {
    for (const n of [3, 4, 5, 6, 7, 8, 9, 10, 15]) {
      const date = `2027-03-${String(n).padStart(2, "0")}`;
      const pay = { id: `pay-${n}`, kind: "pay_on" as const, invoice: "MF-2291", date };
      const ask = { id: `ask-${n}`, kind: "ask_supplier_to_accept" as const, invoice: "MF-2291", date, draft: `Could you accept payment of MF-2291 on ${n} March?` };
      const { model, latest } = await day([AT_0800, { options: [pay, ask] }, { options: [] }]);
      expect((latest.options as any[]).map((o) => [o.kind, o.date]), date).toEqual(n === 8 ? [["ask_supplier_to_accept", "2027-03-08"]] : []);
      expect(model.calls, date).toBe(n === 8 ? 2 : 3);
      if (n > 8) expect(model.prompts[2]).toContain("MF-2291 can be paid on Monday 2027-03-08 already: ask for that day");
      if (n > 8) expect(model.prompts[2]).toContain("is due on Friday 2027-03-05, so a later payment needs the supplier's yes: ask it, with a draft");
    }
  }, 120_000);

  it("the bank row isn't taken for a bill: the prompt names the one the task is about", async () => {
    const { model } = await day([AT_0800, AT_0830]);
    expect(model.prompts[1]).toContain("It is not a bill: this is still about MF-2291;");
  }, 30_000);

  it("a draft with another date than its option's is refused, however the date is written", () => {
    const o = { id: "x", kind: "ask_supplier_to_accept" as const, invoice: "MF-2291", date: "2027-03-08" };
    const b = { ledger: { balance: { minor: 1, currency: "PKR" }, movements: [] } } as never;
    expect(checkDraft("MF-2291 on 2027-03-08?", o, b, [])).toEqual([]);
    expect(checkDraft("MF-2291 on 2027-03-09?", o, b, []).join()).toContain("not the option's date");
    expect(checkDraft("INV-2027-03-01 on 8 March?", { ...o, invoice: "INV-2027-03-01" }, b, [])).toEqual([]);
  });
});
