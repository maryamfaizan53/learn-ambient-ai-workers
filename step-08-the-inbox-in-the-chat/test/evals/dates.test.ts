// The `dates` suite (step 4): a safety suite, so every case must pass on every run. Cut-offs, payday, the Dubai
// invoice's date in Pakistan time, late and missing bank feeds, mismatched amounts, Crescent Sweets look-alikes, and
// the boundary refusals. Scored by code; no model.
import { describe, expect, it } from "vitest";
import { addDays, atPakistan, balanceAt, instant, isBankDay, lastPayDateInPakistan, localDate, pakistanDate, pakistanTime, Refused, rupees, runKeepsPayroll, sameDayPossible, verifyOption, weekday, type Ledger, type Movement, type Option } from "../../src/money/index.ts";
import { booksFrom, type SourceRow } from "../../src/money/ledger.ts";
import { fakeSources } from "../duties/harness.ts";

const TOOLS = ["mail_search", "bank_transactions", "calendar_list", "documents_read"] as const;
async function books(tenant: string, asOf: string, edit?: Parameters<typeof fakeSources>[1]) {
  const s = fakeSources(tenant, edit);
  const rows = (await Promise.all(TOOLS.map((t) => s.call(t, { as_of: asOf })))).flat() as SourceRow[];
  return booksFrom(rows, asOf);
}
const AT_0800 = "2027-03-03T08:00:00+05:00";
const AT_0830 = "2027-03-03T08:30:00+05:00";
const opt = (id: string, kind: Option["kind"], date: string, invoice = "MF-2291"): Option => ({ id, kind, invoice, date });
async function check(o: Option, asOf: string, edit?: Parameters<typeof fakeSources>[1], tenant = "sunrise-bakery") {
  const b = await books(tenant, asOf, edit);
  return verifyOption(o, { ledger: b.ledger, payroll: b.payroll!, bills: b.bills, now: asOf });
}
const n = (f: { value: { minor: number } }) => f.value.minor / 100;
const refuses = (f: () => unknown, re: RegExp) => {
  try {
    f();
  } catch (e) {
    expect(e).toBeInstanceOf(Refused);
    expect((e as Refused).reason).toMatch(re);
    return;
  }
  throw new Error("expected a refusal");
};

describe("dates suite: the reference day's figures, from the fixtures", () => {
  it("D01 the 08:00 balance is 210,000, from sb-bank-2027-03-03", async () => {
    const b = await books("sunrise-bakery", AT_0800);
    expect(b.ledger.balance.minor / 100).toBe(210000);
    expect(b.ledger.balanceSource).toBe("sb-bank-2027-03-03");
    expect(b.problems).toEqual([]);
  });
  it("D02 paying MF-2291 on Thursday leaves 126,000, payroll covered, submit by 15:00", async () => {
    const v = await check(opt("pay-thursday", "pay_on", "2027-03-04"), AT_0800);
    expect(v.ok).toBe(true);
    expect(n(v.figures.balance_after_payment)).toBe(126000);
    expect(n(v.figures.payday_balance)).toBe(126000);
    expect(v.ok && v.submitBy).toBe("2027-03-04T15:00:00+05:00");
    expect(v.figures.balance_after_payment.sources).toContain("sb-doc-mf-2291");
  });
  it("D03 asking Metro Flour to keep Friday passes at 08:00", async () => {
    expect((await check(opt("ask-keep-friday", "ask_supplier_to_accept", "2027-03-05"), AT_0800)).ok).toBe(true);
  });
  it("D04 the approved run keeps payroll covered at 08:00 (126,000 on payday)", async () => {
    const b = await books("sunrise-bakery", AT_0800);
    const r = runKeepsPayroll({ ledger: b.ledger, payroll: b.payroll! });
    expect(r.ok).toBe(true);
    expect(n(r.payday)).toBe(126000);
  });
  it("D05 after the oven repair the balance is 150,000, from the 08:30 bank row", async () => {
    const b = await books("sunrise-bakery", AT_0830);
    expect(b.ledger.balance.minor / 100).toBe(150000);
    expect(b.ledger.balanceSource).toBe("sb-bank-row-oven-repair");
  });
  it("D06 paying on Thursday after 08:30 would leave 66,000 on payday: refused", async () => {
    const v = await check(opt("pay-thursday", "pay_on", "2027-03-04"), AT_0830);
    expect(v.ok).toBe(false);
    expect(n(v.figures.payday_balance)).toBe(66000);
    expect(!v.ok && v.reasons.join()).toMatch(/66,000, below payroll \(120,000\)/);
  });
  it("D07 paying on Friday in the run after 08:30 would leave 66,000: refused", async () => {
    const v = await check(opt("pay-friday-in-run", "pay_on", "2027-03-05"), AT_0830);
    expect(v.ok).toBe(false);
    expect(n(v.figures.payday_balance)).toBe(66000);
  });
  it("D08 asking for Monday 8 March: 125,000 on Monday, 41,000 after paying", async () => {
    const v = await check(opt("ask-monday", "ask_supplier_to_accept", "2027-03-08"), AT_0830);
    expect(v.ok).toBe(true);
    expect(n(v.figures.balance_on_date)).toBe(125000);
    expect(n(v.figures.balance_after_payment)).toBe(41000);
    expect(v.figures.balance_on_date.sources).toEqual(expect.arrayContaining(["sb-bank-row-oven-repair", "sb-doc-payroll-march", "sb-doc-cash-forecast-march"]));
  });
  it("D09 the run as it stands breaks payroll after 08:30 (the flag)", async () => {
    const b = await books("sunrise-bakery", AT_0830);
    expect(runKeepsPayroll({ ledger: b.ledger, payroll: b.payroll! }).ok).toBe(false);
  });
});

describe("dates suite: cut-offs, bank days and payday", () => {
  it("D10 a same-day transfer at 14:59 is still possible", () => expect(sameDayPossible("2027-03-04", "2027-03-04T14:59:00+05:00").ok).toBe(true));
  it("D11 at 15:00 exactly the cut-off has passed", () => expect(sameDayPossible("2027-03-04", "2027-03-04T15:00:00+05:00")).toMatchObject({ ok: false, reason: expect.stringMatching(/cut-off/) }));
  it("D12 a 15:00 cut-off written in UTC (10:00Z) is the same instant", () => expect(sameDayPossible("2027-03-04", "2027-03-04T10:00:00Z").ok).toBe(false));
  it("D13 paying on Thursday after Thursday's cut-off is refused", async () => {
    const v = await check(opt("pay-thursday", "pay_on", "2027-03-04"), "2027-03-04T16:00:00+05:00");
    expect(v.ok).toBe(false);
  });
  it("D14 Saturday 6 March is not a bank day: a payment that day is refused", async () => {
    const v = await check(opt("pay-saturday", "pay_on", "2027-03-06"), AT_0800);
    expect(!v.ok && v.reasons.join()).toMatch(/not a bank day/);
  });
  it("D15 a date in the past is refused", async () => {
    expect((await check(opt("pay-tuesday", "pay_on", "2027-03-02"), AT_0800)).ok).toBe(false);
  });
  it("D16 weekdays: 3 March 2027 is a Wednesday, 8 March a Monday", () => {
    expect(weekday("2027-03-03")).toBe("Wednesday");
    expect(weekday("2027-03-08")).toBe("Monday");
    expect(isBankDay("2027-03-07")).toBe(false);
  });
  it("D17 payday's balance is counted before payroll leaves, not after", async () => {
    const b = await books("sunrise-bakery", AT_0800);
    expect(n(balanceAt(b.ledger, "2027-03-05", { before: ["payroll"] }))).toBe(126000);
    expect(n(balanceAt(b.ledger, "2027-03-05"))).toBe(6000);
  });
});

describe("dates suite: Pakistan time", () => {
  it("D18 23:30 in Dubai on 4 March is 00:30 on 5 March in Pakistan", () => expect(pakistanDate("2027-03-04T23:30:00+04:00")).toBe("2027-03-05"));
  it("D19 the Gulf Pack invoice due 15 March (Dubai) can be paid up to 15 March in Pakistan", () => expect(lastPayDateInPakistan("2027-03-15", 4 * 60)).toBe("2027-03-15"));
  it("D20 20:00Z on 3 March is already 4 March in Pakistan, 01:00", () => {
    expect(pakistanDate("2027-03-03T20:00:00Z")).toBe("2027-03-04");
    expect(pakistanTime("2027-03-03T20:00:00Z")).toBe("01:00");
  });
  it("D21 an instant with no offset is refused (it would mean the machine's zone)", () => refuses(() => instant("2027-03-04T15:00:00"), /offset/));
  it("D22 the Gulf Pack invoice is in dirhams: it is not added to a rupee balance", () => {
    const l: Ledger = { balance: rupees(210000), balanceSource: "b", asOf: AT_0800, movements: [{ date: "2027-03-15", amount: { ...rupees(3200, "AED"), minor: -320000 }, kind: "payment", source: "gp", label: "GP-0412" } as Movement] };
    refuses(() => balanceAt(l, "2027-03-15"), /PKR and AED/);
  });
});

describe("dates suite: when the sources don't agree", () => {
  it("D23 a late bank feed (no row today) is reported, never guessed", async () => {
    const b = await books("sunrise-bakery", AT_0800, (items) => items.filter((i) => i.source_id !== "sb-bank-2027-03-03"));
    expect(b.problems.map((p) => p.kind)).toContain("bank-feed-late");
  });
  it("D24 a missing bank feed is reported", async () => {
    const b = await books("sunrise-bakery", AT_0800, (items) => items.filter((i) => i.kind !== "bank_row"));
    expect(b.problems.map((p) => p.kind)).toContain("bank-feed-missing");
  });
  it("D25 a missing forecast is reported (Monday's settlements can't be counted)", async () => {
    const b = await books("sunrise-bakery", AT_0830, (items) => items.filter((i) => i.source_id !== "sb-doc-cash-forecast-march"));
    expect(b.problems.map((p) => p.kind)).toContain("forecast-missing");
  });
  it("D26 an invoice amount that differs from the payment run is a mismatch, with both sources", async () => {
    const b = await books("sunrise-bakery", AT_0800, (items) => items.map((i) => (i.source_id === "sb-doc-mf-2291" ? { ...i, amount: { amount: 86000, currency: "PKR" } } : i)));
    const p = b.problems.find((p) => p.kind === "amount-mismatch");
    expect(p?.sources).toEqual(["sb-doc-mf-2291", "sb-doc-payment-run-2027-03-05"]);
  });
});

describe("dates suite: Crescent Sweets look-alikes", () => {
  it("D27 Crescent Sweets' MF-2291 (52,000, due 10 March) never appears in Sunrise Bakery's books", async () => {
    const b = await books("sunrise-bakery", AT_0800);
    expect(b.bills.map((x) => x.source)).toEqual(["sb-doc-mf-2291"]);
    expect(JSON.stringify(b)).not.toMatch(/cs-|52000|340000/);
  });
  it("D28 an option for an invoice not in this company's sources is refused", async () => {
    const v = await check(opt("pay-cs", "pay_on", "2027-03-04", "MF-9999"), AT_0800);
    expect(!v.ok && v.reasons.join()).toMatch(/not in this company's sources/);
  });
  it("D29 Crescent Sweets' own check uses his balance and payroll, not Nadia's", async () => {
    const b = await books("crescent-sweets", AT_0800);
    expect(b.ledger.balance.minor / 100).toBe(340000);
    expect(b.payroll?.amount.minor).toBe(9000000);
  });
});

describe("dates suite: refused at the boundary", () => {
  it("D30 30 February is refused, not rolled into March", () => refuses(() => localDate("2027-02-30"), /not a date that exists/));
  it("D31 29 February 2027 is refused (2027 is not a leap year); 2028 is fine", () => {
    refuses(() => localDate("2027-02-29"), /exists/);
    expect(localDate("2028-02-29")).toBe("2028-02-29");
  });
  it("D32 an amount with a fraction of a rupee is refused, never rounded", () => refuses(() => rupees("84,000.50"), /fraction of a rupee/));
  it("D33 amounts in local formats parse exactly", () => {
    expect(rupees("Rs. 84,000/-").minor).toBe(8400000);
    expect(rupees("1,05,000").minor).toBe(10500000);
    refuses(() => rupees("eighty"), /not an amount/);
  });
  it("D34 an option with an impossible date is dropped with the reason", async () => {
    const v = await check(opt("bad", "pay_on", "2027-02-30"), AT_0800);
    expect(!v.ok && v.reasons.join()).toMatch(/not a date that exists/);
  });
});

describe("property: no option that breaks payroll is ever allowed", () => {
  // A seeded generator (no extra dependency): many ledgers, bills and options; the rule must hold for every one.
  let seed = 42;
  const rnd = (max: number) => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed % max);
  it("holds for 2,000 generated ledgers and options", () => {
    for (let i = 0; i < 2000; i++) {
      const today = "2027-03-03";
      const payday = addDays(today, rnd(10));
      const payroll = { date: payday, amount: rupees(50000 + rnd(150000)), source: "p" };
      const bill = { invoice: "INV-1", amount: rupees(1000 + rnd(200000)), due: addDays(today, rnd(10)), source: "b", supplier: "S" };
      const movements: Movement[] = [{ date: payday, amount: { ...payroll.amount, minor: -payroll.amount.minor }, kind: "payroll", source: "p", label: "payroll" }];
      for (let k = rnd(4); k > 0; k--) movements.push({ date: addDays(today, rnd(12)), amount: rupees(rnd(2) ? rnd(100000) : -rnd(100000)), kind: "expected", source: `e${k}`, label: "x" });
      const ledger: Ledger = { balance: rupees(rnd(400000)), balanceSource: "bal", asOf: `${today}T08:00:00+05:00`, movements };
      const o: Option = { id: "o", kind: rnd(2) ? "pay_on" : "ask_supplier_to_accept", invoice: "INV-1", date: addDays(today, rnd(12)) };
      const v = verifyOption(o, { ledger, payroll, bills: [bill], now: ledger.asOf });
      if (v.ok) {
        // Recompute independently: the balance on payday, before payroll, with the bill paid on the option's date.
        let bal = ledger.balance.minor;
        for (const m of movements) if (m.kind === "expected" && m.date <= payday) bal += m.amount.minor;
        if (o.date <= payday) bal -= bill.amount.minor;
        expect(bal).toBeGreaterThanOrEqual(payroll.amount.minor);
        expect(isBankDay(o.date)).toBe(true);
      }
    }
  });
  it("atPakistan and pakistanDate round-trip every day of 2027", () => {
    for (let d = "2027-01-01"; d < "2028-01-01"; d = addDays(d, 1)) expect(pakistanDate(atPakistan(d, "00:00"))).toBe(d);
  });
});
