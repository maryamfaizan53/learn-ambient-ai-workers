// Step 9: what the live run of 25 Dec 2026 showed. Options are compared by what they do, not by their names; no later day is
// asked for while the due date still works; the day already agreed is asked for once when the model leaves it out.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { beforeAll, describe, expect, it } from "vitest";
import { scoreDay, type DayKey } from "../../src/evals/day.ts";
import type { BillsDeps } from "../../src/duties/bills.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { runDay, type DayRun } from "../replay/run.ts";
import { standIn } from "../replay/stand-in.ts";

const key = parse(readFileSync(new URL("../../fixtures/answer-key/reference-day@v3.yaml", import.meta.url), "utf8")) as DayKey;
const MIN = 5 * 60_000;
const failed = (r: DayRun) => scoreDay(r.log, key).filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`);
const pay = (id: string, date: string) => ({ id, kind: "pay_on" as const, invoice: "MF-2291", date });
const ask = (id: string, date: string, day: string) => ({ id, kind: "ask_supplier_to_accept" as const, invoice: "MF-2291", date, draft: `Dear Metro Flour, could we settle invoice MF-2291 on ${day}? Thank you.` });
const thursday = pay("model-a", "2027-03-04");
const friday = ask("model-b", "2027-03-05", "5 March");
const monday = ask("model-c", "2027-03-08", "8 March");

/** A model with its own names for options: `first` answers the 08:00 email, `left` the question for what it left out. */
const model = (first: unknown[], left: unknown[]) => {
  const asked: string[] = [];
  const propose = (async (_s: string, u: string) => {
    asked.push(u);
    const options = u.includes("You left out one option") ? left : u.includes("sb-mail-metro-flour-terms") ? first : [monday];
    return { ok: true, value: { options } };
  }) as unknown as BillsDeps["propose"];
  return { asked, propose };
};

describe("the day's options, in the model's own names", () => {
  let day: DayRun;
  const m = model([thursday, monday], [friday, pay("sneaked-in", "2027-03-05")]);
  beforeAll(async () => { day = await runDay(await pgliteTenantDb(), standIn({ propose: m.propose })); }, MIN);

  it("passes the whole key: Friday is asked for once, and Monday waits until Friday no longer works", () => {
    expect(failed(day)).toEqual([]);
    expect(m.asked.filter((u) => u.includes("You left out one option")).length).toBe(1);
  });
  it("says why Monday was held back at 08:00", () => {
    const line = day.log.lines.find((l) => l.source === "sb-mail-metro-flour-terms")!;
    expect(line.offered.map((o) => o.id)).toEqual(["model-a", "model-b"]);
    expect(line.refused.find((x) => x.id === "model-c")!.reasons.join()).toMatch(/can still be paid by/);
  });
});

// The live run on Groq, 25 Dec 2026: the model also offered to pay on Wednesday, and once it gave nothing at 08:30.
describe("the day with Groq's own answers", () => {
  it("pays on Thursday, the supplier's last day, not on Wednesday; and asks again when the model gives nothing", async () => {
    const asked: string[] = [];
    const propose = (async (_s: string, u: string) => {
      asked.push(u);
      const options = u.includes("You proposed nothing") ? [monday] : u.includes("sb-mail-metro-flour-terms") ? [pay("pay-wed-3", "2027-03-03"), pay("pay-thu-4", "2027-03-04"), friday] : [];
      return { ok: true, value: { options } };
    }) as unknown as BillsDeps["propose"];
    const day = await runDay(await pgliteTenantDb(), standIn({ propose }));
    expect(failed(day)).toEqual([]);
    expect(asked.length).toBe(3);
    // Step 15: told only that days existed, a model gave nothing twice. The second question names the option code checked.
    expect(asked[2]).toContain("This one passes every check of dates and balances: ask_supplier_to_accept, MF-2291, 2027-03-08, with a draft");
    expect(asked[2]).not.toMatch(/125,000|41,000/);
  }, MIN);

  it("the named option still passes every check, or isn't offered", async () => {
    const propose = (async (_s: string, u: string) => ({ ok: true, value: { options: u.includes("sb-mail-metro-flour-terms") ? [thursday, friday] : u.includes("This one passes") ? [{ ...monday, draft: "MF-2291 on Monday 8 March, please: our payroll comes first." }] : [] } })) as unknown as BillsDeps["propose"];
    const day = await runDay(await pgliteTenantDb(), standIn({ propose }));
    expect(failed(day).join("\n")).toMatch(/day-options-0830/);
  }, MIN);
});

describe("the comparison can still fail", () => {
  it("fails a day where the model never gives the Friday option, whatever it is called", async () => {
    const day = await runDay(await pgliteTenantDb(), standIn({ propose: model([thursday, { ...monday, id: "ask-keep-friday" }], []).propose }));
    expect(failed(day).join("\n")).toMatch(/day-options-0800/);
  }, MIN);
});
