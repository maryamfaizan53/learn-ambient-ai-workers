// Every answer names every source its code used, a yes or a no. Step 9's oracle (verification/oracle.md) found that the
// figures were right while payroll, the day's opening balance and the sources of a refusal were used and not named.
import { describe, expect, it } from "vitest";
import { onBankRow, onMessage } from "../../src/duties/bills.ts";
import { verifyOption, type Option } from "../../src/money/index.ts";
import { booksFrom, type SourceRow } from "../../src/money/ledger.ts";
import { createMemoryRecords } from "../../src/records/index.ts";
import { AT_0800, AT_0830, deps, fakeSources, OVEN, recordedModel, TERMS } from "../duties/harness.ts";

const ORG = "sunrise-bakery";
const OPENING = "sb-bank-2027-03-03", REPAIR = "sb-bank-row-oven-repair", BILL = "sb-doc-mf-2291", RUN = "sb-doc-payment-run-2027-03-05", PAYROLL = "sb-doc-payroll-march", FORECAST = "sb-doc-cash-forecast-march";
type Edit = Parameters<typeof fakeSources>[1];
const TOOLS = ["mail_search", "bank_transactions", "calendar_list", "documents_read"] as const;
async function check(o: Pick<Option, "kind" | "date"> & { invoice?: string }, asOf: string) {
  const s = fakeSources(ORG);
  const b = booksFrom((await Promise.all(TOOLS.map((t) => s.call(t, { as_of: asOf })))).flat() as SourceRow[], asOf);
  return verifyOption({ id: "o", invoice: "MF-2291", ...o } as Option, { ledger: b.ledger, payroll: b.payroll!, bills: b.bills, now: asOf });
}
const sorted = (ids: string[]) => [...ids].sort();
type Kept = { sources?: string[]; reasons?: string[] };

describe("the check names every source it used", () => {
  it("a yes at 08:00: the balance, the bill, the run that held it and payroll", async () => {
    const v = await check({ kind: "pay_on", date: "2027-03-04" }, "2027-03-03T08:00:00+05:00");
    expect(v.ok).toBe(true);
    expect(sorted(v.sources)).toEqual(sorted([OPENING, BILL, RUN, PAYROLL]));
  });
  it("a no at 08:30: the repair's row and the opening balance it follows, too", async () => {
    const v = await check({ kind: "pay_on", date: "2027-03-05" }, "2027-03-03T08:30:00+05:00");
    expect(v.ok).toBe(false);
    expect(sorted(v.sources)).toEqual(sorted([OPENING, REPAIR, BILL, RUN, PAYROLL]));
  });
  it("Monday after the settlements: the forecast as well", async () => {
    const v = await check({ kind: "ask_supplier_to_accept", date: "2027-03-08" }, "2027-03-03T08:30:00+05:00");
    expect(v.ok).toBe(true);
    expect(sorted(v.sources)).toEqual(sorted([OPENING, REPAIR, BILL, RUN, PAYROLL, FORECAST]));
  });
  it("refused before any figure: only the bill; an invoice nobody sent: nothing to name", async () => {
    expect((await check({ kind: "pay_on", date: "2027-03-06" }, "2027-03-03T08:00:00+05:00")).sources).toEqual([BILL]);
    expect((await check({ kind: "pay_on", date: "2027-03-04", invoice: "XX-1" }, "2027-03-03T08:00:00+05:00")).sources).toEqual([]);
  });
});

describe("the record and the alert name them", () => {
  async function day(edit?: Edit, later?: Edit) {
    const records = createMemoryRecords();
    const notes: { taskId: string; revision: number; text: string }[] = [];
    const model = recordedModel([AT_0800, AT_0830]);
    await onMessage(deps({ records, propose: model.propose, sources: fakeSources(ORG, edit) }, notes), TERMS, TERMS.at);
    await onBankRow(deps({ records, propose: model.propose, sources: fakeSources(ORG, later ?? edit) }, notes), OVEN, OVEN.at);
    const [t] = await records.openTasks(ORG);
    return { notes, t, revisions: await records.revisions(ORG, t.id) };
  }
  it("every option offered, refused or withdrawn keeps its sources, and the alert shows them", async () => {
    const { notes, revisions } = await day();
    const options = revisions.flatMap((r) => r.options as Kept[]), refused = revisions.flatMap((r) => r.rejected as Kept[]);
    expect(options.length).toBeGreaterThan(0);
    expect(refused.length).toBeGreaterThan(0);
    // An option refused for its date alone was checked against no figure, so it names the bill and nothing it didn't use.
    const byFigures = refused.filter((o) => /balance/.test(o.reasons!.join()));
    expect(byFigures.length).toBeGreaterThan(0);
    for (const o of [...options, ...byFigures]) expect(o.sources).toEqual(expect.arrayContaining([OPENING, BILL, PAYROLL]));
    for (const o of refused) expect(o.sources).toContain(BILL);
    for (const n of notes) for (const [line] of n.text.matchAll(/sources: [^;]*; checked\)/g)) for (const id of [OPENING, BILL, PAYROLL]) expect(line).toContain(id);
  });
  it("two amounts for one bill: the refusal names both documents", async () => {
    const { notes } = await day((items) => items.map((i) => (/payment-run/.test(i.source_id) ? { ...i, content: String(i.content).replace("84,000", "48,000") } : i)));
    expect(notes[0].text).toMatch(/no option can be offered/);
    expect(notes[0].text).toContain(`(sources: ${BILL}, ${RUN})`);
  });
  it("payroll gone from the documents: the options are withdrawn with that reason, and the worker doesn't fall over", async () => {
    const { t } = await day(undefined, (items) => items.filter((i) => i.source_id !== PAYROLL));
    expect(t.latest.options).toEqual([]);
    expect(JSON.stringify(t.latest.rejected)).toMatch(/withdrawn: no payroll document/);
    for (const r of t.latest.rejected as Kept[]) expect(r.sources).toEqual([BILL]);
  });
});
