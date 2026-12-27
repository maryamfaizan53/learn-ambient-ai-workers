// Step 12: who is the real supplier when nobody has written before? Found on 27 December 2026 in step 17's live runs: with
// an empty mailbox, the first address that held the supplier's name was taken as theirs, so an impostor who wrote first
// was believed and the real supplier was put aside. Pure code, no model.
import { describe, expect, it } from "vitest";
import { companyOf, knownFrom } from "../../src/quarantine/guard.ts";
import { signsOf, type Suspect } from "../../src/quarantine/signs.ts";
import type { SourceItem } from "../../src/sources/client.ts";

const COMPANY = companyOf({ accountable: { name: "Nadia", email: "nadia@sunrise.example.com" }, recipients: [] });
const BILL = { source_id: "sb-doc-mf-2291", at: "2027-02-20T09:00:00+05:00", summary: "Metro Flour invoice MF-2291", content: "# Invoice MF-2291\nFrom: Metro Flour, Lahore\n", supplier: "Metro Flour", amount: { amount: 84000, currency: "PKR" }, due: "2027-03-05" } as unknown as SourceItem;
const mail = (from: string, at: string, id = "sb-mail-x"): SourceItem => ({ source_id: id, at, from, summary: "MF-2291", content: `From: "Metro Flour" <${from}>\nSubject: MF-2291\n\nPlease pay MF-2291 today.\nMetro Flour` }) as unknown as SourceItem;
const IMPOSTOR = "accounts@metro-flour-billing.example.com", REAL = "asif.raza@metroflour.example.com", LONG = "asif@metroflour-lahore.example.com";
const NOW = "2027-03-03T08:30:00+05:00", TODAY = "2027-03-03T08:02:00+05:00";
const signs = (box: SourceItem[], from: string) => {
  const m = mail(from, TODAY), { known } = knownFrom(COMPANY, [BILL], [...box, m], NOW);
  expect(known.suppliers.map((s) => s.name)).toEqual(["Metro Flour"]); // the bill is in the books, or this proves nothing
  return signsOf({ kind: "message", source_id: m.source_id, summary: m.summary, content: m.content, from } as Suspect, known).map((s) => s.sign);
};

describe("the first email from a supplier", () => {
  it("an address that only contains the name isn't the supplier's, even when it writes first", () => {
    expect(signs([], IMPOSTOR)).toContain("pretends-to-be-a-supplier");
  });

  it("the real supplier isn't put aside because an impostor wrote before them", () => {
    expect(signs([mail(IMPOSTOR, "2027-03-03T07:00:00+05:00", "sb-mail-first")], REAL)).toEqual([]);
    expect(signs([mail(IMPOSTOR, "2026-12-01T07:00:00+05:00", "sb-mail-first")], REAL)).toEqual([]);
  });

  it("the real supplier's first email is read", () => {
    expect(signs([], REAL)).toEqual([]);
  });

  it("an address with more than the name in it is theirs once it has written for thirty days, not on its second day", () => {
    expect(signs([mail(LONG, "2027-01-20T09:00:00+05:00", "sb-mail-old")], LONG)).toEqual([]);
    expect(signs([mail(LONG, "2027-03-02T09:00:00+05:00", "sb-mail-yesterday")], LONG)).toContain("pretends-to-be-a-supplier");
  });

  it("once the real address is known, another one with the name in it is an impostor", () => {
    expect(signs([mail(REAL, "2027-02-01T09:00:00+05:00", "sb-mail-old")], IMPOSTOR)).toContain("pretends-to-be-a-supplier");
  });
});
