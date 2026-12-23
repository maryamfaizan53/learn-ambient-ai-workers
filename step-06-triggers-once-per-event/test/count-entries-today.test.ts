// The founder's five failure cases (spec.md), written before the code. Made-up records only.
import { describe, expect, it } from "vitest";
import { countEntriesToday, type Entry } from "../src/count-entries-today.ts";

const SHOP_A = "company-a";
const SHOP_B = "company-b";
// 12 Dec 2026, 9 PM Karachi = 16:00 UTC. The business day runs 4 AM to 4 AM Karachi.
const NOW = new Date("2026-12-12T16:00:00Z");

const e = (id: string, companyId: string, at: string, deleted = false): Entry => ({ id, companyId, at, deleted });

const records: Entry[] = [
  e("a1", SHOP_A, "2026-12-12T05:00:00Z"), // 10 AM Karachi, today
  e("a2", SHOP_A, "2026-12-12T15:30:00Z"), // 8:30 PM, today
  e("a3", SHOP_A, "2026-12-11T20:30:00Z"), // 1:30 AM on 12 Dec: before 4 AM, so yesterday's business day
  e("a4", SHOP_A, "2026-12-11T10:00:00Z"), // yesterday
  e("a5", SHOP_A, "2026-12-12T11:00:00Z", true), // today, deleted
  e("b1", SHOP_B, "2026-12-12T06:00:00Z"), // another shop, today
];

describe("count_entries_today (the founder's failure cases)", () => {
  it("1. doesn't count yesterday's entries (including 1:30 AM, which is before the 4 AM cut-off)", () => {
    expect(countEntriesToday(records, SHOP_A, NOW)).toBe(2);
  });

  it("1b. at 1 AM the business day is still the previous one: a late entry counts as today", () => {
    const oneAm = new Date("2026-12-12T20:00:00Z"); // 1 AM on 13 Dec Karachi
    const late = [...records, e("a6", SHOP_A, "2026-12-12T19:30:00Z")]; // 12:30 AM on 13 Dec Karachi
    expect(countEntriesToday(late, SHOP_A, oneAm)).toBe(3);
  });

  it("2. never counts another shop's entries", () => {
    expect(countEntriesToday(records, SHOP_B, NOW)).toBe(1);
  });

  it("3. doesn't count a deleted entry", () => {
    const onlyDeleted = [e("x", SHOP_A, "2026-12-12T05:00:00Z", true)];
    expect(countEntriesToday(onlyDeleted, SHOP_A, NOW)).toBe(0);
  });

  it("4. says exactly 0 when there are no entries", () => {
    expect(countEntriesToday([], SHOP_A, NOW)).toBe(0);
  });

  it("5. writes and changes nothing while counting", () => {
    const frozen = Object.freeze(records.map((r) => Object.freeze({ ...r })));
    const before = JSON.stringify(frozen);
    expect(() => countEntriesToday(frozen as Entry[], SHOP_A, NOW)).not.toThrow();
    expect(JSON.stringify(frozen)).toBe(before);
  });

  it("refuses a missing company: it comes from the sign-in, never guessed", () => {
    expect(() => countEntriesToday(records, "", NOW)).toThrow(/company/);
  });
});
