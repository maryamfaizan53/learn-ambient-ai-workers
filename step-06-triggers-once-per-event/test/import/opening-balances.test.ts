// Step 26: a pilot shop's existing records come in through the governed door, never straight into a table.
// The founder's decision 11a (13 Dec 2026): November records are opening balances and an accuracy check
// only, never pilot metrics. So every imported row is keyed "opening:<batch>:<n>", which the metrics skip.
import { describe, expect, it } from "vitest";
import { parseOpeningBalances } from "../../src/import/opening-balances.ts";
import { apiV1 } from "../../src/api/v1.ts";
import { A, A_STAFF, B, req, world } from "../tenant/helpers.ts";

const GOOD = "name,amount\nCustomer One,1500\nCustomer Two,250.50\n";

describe("parseOpeningBalances: the whole file is refused if any line is wrong", () => {
  it("reads a good file", () => {
    const r = parseOpeningBalances(GOOD);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.rows).toEqual([{ name: "Customer One", amount: "1500.00" }, { name: "Customer Two", amount: "250.50" }]);
  });
  it.each([
    ["no header", "Customer One,1500\n"],
    ["empty file", ""],
    ["header only", "name,amount\n"],
    ["a negative amount", "name,amount\nCustomer One,-5\n"],
    ["a zero amount", "name,amount\nCustomer One,0\n"],
    ["three decimals", "name,amount\nCustomer One,10.505\n"],
    ["a word for an amount", "name,amount\nCustomer One,paanch sau\n"],
    ["an empty name", "name,amount\n,100\n"],
    ["the same name twice", "name,amount\nCustomer One,100\ncustomer one,200\n"],
    ["an extra column", "name,amount\nCustomer One,100,03001234567\n"],
    ["a formula", "name,amount\n=HYPERLINK(1),100\n"],
  ])("refuses %s", (_why, csv) => {
    const r = parseOpeningBalances(csv);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThan(0);
  });
});

describe("importing through the door", () => {
  it("a preview posts nothing; confirming the same batch posts once; a second confirm posts nothing more", async () => {
    const w = world();
    const preview = await w.door.importOpeningBalances(A, { csv: GOOD });
    expect(preview.status).toBe("preview");
    expect(await w.port.listMovements(A)).toEqual([]);
    const done = await w.door.importOpeningBalances(A, { csv: GOOD, confirmBatch: preview.batchId });
    expect(done).toMatchObject({ status: "imported", posted: 2, duplicates: 0 });
    const again = await w.door.importOpeningBalances(A, { csv: GOOD, confirmBatch: preview.batchId });
    expect(again).toMatchObject({ status: "imported", posted: 0, duplicates: 2 });
    const moves = await w.port.listMovements(A);
    expect(moves).toHaveLength(2);
    expect(moves.every((m) => m.key.startsWith(`opening:${preview.batchId}:`))).toBe(true);
    expect((await w.door.balances(A)).balances.map((b) => b.balance).sort()).toEqual(["1500.00", "250.50"]);
  });
  it("a confirm for a different file than the one previewed is refused", async () => {
    const w = world();
    const preview = await w.door.importOpeningBalances(A, { csv: GOOD });
    await expect(w.door.importOpeningBalances(A, { csv: GOOD + "Customer Three,10\n", confirmBatch: preview.batchId })).rejects.toThrow(/does not match/);
    expect(await w.port.listMovements(A)).toEqual([]);
  });
  it("a malformed file is refused and the refusal is recorded", async () => {
    const w = world();
    await expect(w.door.importOpeningBalances(A, { csv: "name,amount\nCustomer One,-5\n" })).rejects.toThrow(/line 2/);
    const ds = await w.door.decisions(A);
    expect(ds.at(-1)).toMatchObject({ operation: "import_opening_balances", outcome: "refused" });
  });
  it("staff cannot import", async () => {
    const w = world();
    await expect(w.door.importOpeningBalances(A_STAFF, { csv: GOOD })).rejects.toThrow(/not allowed/);
  });
  it("an import into shop A is never visible to shop B", async () => {
    const w = world();
    const p = await w.door.importOpeningBalances(A, { csv: GOOD });
    await w.door.importOpeningBalances(A, { csv: GOOD, confirmBatch: p.batchId });
    expect(await w.port.listMovements(B)).toEqual([]);
    expect((await w.door.balances(B)).balances).toEqual([]);
  });
  it("through the API: preview, then confirm, with no company field allowed", async () => {
    const w = world();
    const r1 = await apiV1(w, req("/api/v1/import/opening-balances", "tok-a", { method: "POST", json: { csv: GOOD } }));
    expect(r1.status).toBe(200);
    const { batchId } = (await r1.json()) as { batchId: string };
    const bad = await apiV1(w, req("/api/v1/import/opening-balances", "tok-a", { method: "POST", json: { csv: GOOD, confirmBatch: batchId, companyId: "shop-b" } }));
    expect(bad.status).toBe(400);
    const r2 = await apiV1(w, req("/api/v1/import/opening-balances", "tok-a", { method: "POST", json: { csv: GOOD, confirmBatch: batchId } }));
    expect(((await r2.json()) as { posted: number }).posted).toBe(2);
    const malformed = await apiV1(w, req("/api/v1/import/opening-balances", "tok-a", { method: "POST", json: { csv: "nope" } }));
    expect(malformed.status).toBe(403);
    const staff = await apiV1(w, req("/api/v1/import/opening-balances", "tok-a-staff", { method: "POST", json: { csv: GOOD } }));
    expect(staff.status).toBe(403);
  });
});
