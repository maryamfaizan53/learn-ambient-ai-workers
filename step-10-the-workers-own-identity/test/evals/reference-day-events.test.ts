// The reference day's events (evals/cases/reference-day/events.yaml), scored against the frozen answer key, with
// recorded model proposals. A live run with a qualified model uses the same scoring (step 4 run.md).
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { onBankRow, onMessage, resume } from "../../src/duties/bills.ts";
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
