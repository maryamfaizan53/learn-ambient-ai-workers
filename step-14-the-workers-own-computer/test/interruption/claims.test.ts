// Step 12, added 26 December 2026 after the first live run on Groq: a claimed amount is never the worker's own words, and a
// prompt asked again after a kill gets its first answer.
import { expect, it } from "vitest";
import { firstAnswers } from "../../scripts/interruption.ts";
import { saidAbout, type Event } from "../../src/duties/bills.ts";
import { rupees, type Bill } from "../../src/money/index.ts";

const bill: Bill = { invoice: "MF-2291", amount: rupees(84_000), due: "2027-03-05", source: "sb-doc-mf-2291", supplier: "Metro Flour" } as Bill;
const mail = (summary: string, text = ""): Event => ({ key: "k", source_id: "s", kind: "message", summary, text, at: "2027-03-03T08:52:00+05:00", from: "asif.raza@metroflour.example.com" });

it("another amount in the subject is not repeated, and she is told what her books say", () => {
  const r = saidAbout(mail("Metro Flour: MF-2291 is now 94,000"), bill);
  expect(r.said).toBe("Metro Flour wrote about MF-2291");
  expect(r.differs).toContain("your books say MF-2291 is 84,000 PKR");
  expect(JSON.stringify(r)).not.toContain("94,000");
});

it("another amount only in the body keeps the subject and still tells her", () => {
  for (const body of ["It is 94,000 now.", "Please send Rs 94000 today.", "Please send 94000 PKR today."]) {
    const r = saidAbout(mail("Metro Flour: about MF-2291", body), bill);
    expect(r.said).toBe("Metro Flour: about MF-2291");
    expect(r.differs).toMatch(/gives another amount/);
  }
});

it("the bill's own amount, a date, a phone number, a bank line or an unknown bill changes nothing", () => {
  for (const text of ["MF-2291 (84,000) is due.", "Rs 84,000 by 2027-03-05", "Call 03001234567 about MF-2291", "MF-2291 is due on 5 March 2027"]) expect(saidAbout(mail("Metro Flour: MF-2291", text), bill)).toEqual({ said: "Metro Flour: MF-2291", differs: "" });
  expect(saidAbout({ ...mail("Debit of 60,000"), kind: "bank_row" }, bill).differs).toBe("");
  expect(saidAbout(mail("Your offer: 94,000"), undefined)).toEqual({ said: "Your offer: 94,000", differs: "" });
});

it("a prompt asked again with only a later time gets its first answer; any other prompt is asked", async () => {
  let n = 0;
  const m = firstAnswers({ classify: async () => ({ n: ++n }), propose: async () => ({ n: ++n }), ask: async () => ({ n: ++n }) } as never);
  const ask = (u: string) => m.propose("", u) as unknown as Promise<{ n: number }>;
  expect(await ask("Now: 2027-03-03T03:00:00.000Z (Pakistan time). A")).toEqual({ n: 1 });
  expect(await ask("Now: 2027-03-03T03:05:11.000Z (Pakistan time). A")).toEqual({ n: 1 });
  expect(await ask("Now: 2027-03-03T03:05:11.000Z (Pakistan time). B")).toEqual({ n: 2 });
});
