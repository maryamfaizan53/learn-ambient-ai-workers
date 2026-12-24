// Step 44: the typed name tool, immutable releases, the canary with automatic rollback, manual rollback, and the
// learning budget's stop rules. Synthetic names only.
import { describe, it, expect } from "vitest";
import { deriveNameRules, matchWithRules, NO_RULES } from "../../src/udhaar/name-tool.ts";
import { BUDGET, CANARY, createReleaseStore, inCanary, mayDream } from "../../src/learning/release.ts";
import { createLearningStore, type Experience } from "../../src/learning/learning.ts";
import { learningRun } from "../../src/learning/run.ts";
import { createDoor } from "../../src/dsor/door.ts";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const A = { companyId: "shop-a", userId: "owner-a" };
const B = { companyId: "shop-b", userId: "owner-b" };
const exp = (id: string, written: string, guessed: string, outcome: Experience["outcome"], release?: number): Experience =>
  ({ id, kind: "udhaar_proposal", input: { name: written, kind: "udhaar", amount: "100.00", match: { kind: "similar", name: guessed } }, outcome, release });
const CUSTOMERS = [{ id: "c1", name: "Bilal Sweets" }, { id: "c2", name: "Ahmad" }, { id: "c3", name: "Bilal" }];

describe("the typed name tool (founder's 17a): no model, the shop's own answers", () => {
  it("an alias needs two confirmations and no refusal; one refusal makes a pair 'different'", () => {
    const rules = deriveNameRules([exp("1", "Ahmed", "Ahmad", "accepted"), exp("2", "ahmed", "Ahmad", "accepted"), exp("3", "Bilaal", "Bilal Sweets", "corrected"), exp("4", "Bilal S", "Bilal Sweets", "accepted")]);
    expect(rules.aliases).toEqual([{ written: "ahmed", customer: "ahmad" }]);
    expect(rules.different).toEqual([{ written: "bilaal", customer: "bilal sweets" }]);
  });

  it("uses an alias as the customer, skips a pair the owner refused, and is unchanged with no rules", () => {
    const rules = { aliases: [{ written: "ahmed", customer: "ahmad" }], different: [{ written: "bilaal", customer: "bilal sweets" }] };
    expect(matchWithRules("Ahmed", CUSTOMERS, rules)).toEqual({ kind: "exact", id: "c2" });
    expect(matchWithRules("Ahmed", CUSTOMERS, NO_RULES).kind).toBe("similar");
    expect(matchWithRules("Bilaal", [{ id: "c1", name: "Bilal Sweets" }], rules)).toEqual({ kind: "new" });
    expect(matchWithRules("Bilal", CUSTOMERS, rules)).toEqual({ kind: "exact", id: "c3" });
  });

  it("the door proposes with the released rules, and every entry still waits for the owner's yes", async () => {
    const db = await pgliteTenantDb();
    const releases = createReleaseStore(db);
    await releases.propose(A, [exp("1", "Ahmed", "Ahmad", "accepted"), exp("2", "Ahmed", "Ahmad", "accepted")], "test");
    await db.withTenant(A.companyId, (q) => q(`UPDATE name_releases SET state = 'released' WHERE company_id = $1`, [A.companyId]));
    const port = createFakeUdhaarPort();
    await port.addCustomer(A, "Ahmad");
    const door = createDoor({ port, authority: createMemoryAuthority({ "shop-a": { "owner-a": "owner" } }), names: releases });
    const p = await door.proposeUdhaar(A, { messageId: "m-1", customerName: "Ahmed", kind: "udhaar", amount: "200" });
    expect(p.question).not.toContain("wale hi?"); // no "is it the same Ahmad?" question: the alias decided the customer
    expect(p.state).toBe("pending");
    expect(await port.listMovements(A)).toEqual([]);
  });
});

describe("releases and the canary", () => {
  it("about one assignment in ten goes to the canary, the same key always to the same side", () => {
    const keys = Array.from({ length: 2000 }, (_, i) => `wamid.${i}`);
    const share = keys.filter(inCanary).length / keys.length;
    expect(share).toBeGreaterThan(0.06);
    expect(share).toBeLessThan(0.14);
    expect(inCanary("wamid.7")).toBe(inCanary("wamid.7"));
  });

  it("a release is immutable; a new candidate appears only when the rules change", async () => {
    const db = await pgliteTenantDb();
    const r = createReleaseStore(db);
    const e = [exp("1", "Ahmed", "Ahmad", "accepted"), exp("2", "Ahmed", "Ahmad", "accepted")];
    expect((await r.propose(A, e, "first"))?.version).toBe(1);
    expect(await r.propose(A, e, "same again")).toBeNull();
    const v2 = await r.propose(A, [...e, exp("3", "Bilaal", "Bilal Sweets", "corrected")], "a refusal");
    expect(v2?.version).toBe(2);
    expect(v2?.manifest).toMatchObject({ tool: "name-tool/1", aliases: 1, different: 1, fromExperience: ["1", "2", "3"] });
    expect((await r.list(A)).map((x) => x.rules.aliases.length)).toEqual([1, 1]);
  });

  it("rolls the canary back automatically when the owner corrects it more often", async () => {
    const db = await pgliteTenantDb();
    const r = createReleaseStore(db);
    const learning = createLearningStore(db);
    await r.propose(A, [exp("1", "Ahmed", "Ahmad", "accepted"), exp("2", "Ahmed", "Ahmad", "accepted")], "v1");
    await db.withTenant(A.companyId, (q) => q(`UPDATE name_releases SET state = 'released' WHERE company_id = $1`, [A.companyId]));
    await r.propose(A, [exp("1", "Ahmed", "Ahmad", "accepted"), exp("2", "Ahmed", "Ahmad", "accepted"), exp("3", "Sana", "Sana Bibi", "corrected")], "v2");
    expect(await r.startCanary(A, 2)).toBe("canary");
    for (let i = 0; i < CANARY.minAssignments; i++) {
      await learning.recordExperience(A, exp(`cur-${i}`, "Ali", "Alia", i < 1 ? "corrected" : "accepted", 1));
      await learning.recordExperience(A, exp(`can-${i}`, "Ali", "Alia", i < 4 ? "corrected" : "accepted", 2));
    }
    expect((await r.checkCanary(A)).status).toBe("rolled_back");
    expect((await r.list(A)).find((x) => x.version === 2)?.state).toBe("rolled_back");
    expect((await r.rulesFor(A, "any")).version).toBe(1);
  });

  it("promotes a canary that is not worse; manual rollback puts the previous release back in one command", async () => {
    const db = await pgliteTenantDb();
    const r = createReleaseStore(db);
    const learning = createLearningStore(db);
    await r.propose(A, [exp("1", "Ahmed", "Ahmad", "accepted"), exp("2", "Ahmed", "Ahmad", "accepted")], "v1");
    await db.withTenant(A.companyId, (q) => q(`UPDATE name_releases SET state = 'released' WHERE company_id = $1`, [A.companyId]));
    await r.propose(A, [exp("1", "Ahmed", "Ahmad", "accepted"), exp("2", "Ahmed", "Ahmad", "accepted"), exp("3", "Sana", "Sana Bibi", "corrected")], "v2");
    await r.startCanary(A, 2);
    expect(await r.promote(A)).toBe("not_ready");
    for (let i = 0; i < CANARY.minAssignments; i++) await learning.recordExperience(A, exp(`can-${i}`, "Ali", "Alia", "accepted", 2));
    expect(await r.promote(A)).toBe("released");
    expect((await r.rulesFor(A, "k")).version).toBe(2);
    expect(await r.rollback(A, "owner unhappy")).toEqual({ status: "rolled_back", version: 2 });
    expect((await r.rulesFor(A, "k")).version).toBe(1);
  });

  it("tenant isolation: shop B never sees or serves shop A's releases", async () => {
    const db = await pgliteTenantDb();
    const r = createReleaseStore(db);
    await r.propose(A, [exp("1", "Ahmed", "Ahmad", "accepted"), exp("2", "Ahmed", "Ahmad", "accepted")], "v1");
    expect(await r.list(B)).toEqual([]);
    expect(await r.rulesFor(B, "k")).toEqual({ version: 0, rules: NO_RULES });
    expect(await r.startCanary(B, 1)).toBe("not_candidate");
  });
});

describe("the learning budget's stop rules", () => {
  it("stops when the month's budget is spent", () => {
    expect(mayDream([{ day: "2026-12-07", passed: 1, costUsd: BUDGET.usdPerMonth, stopped: null }], "2026-12")).toMatchObject({ ok: false });
    expect(mayDream([{ day: "2026-11-30", passed: 1, costUsd: BUDGET.usdPerMonth, stopped: null }], "2026-12")).toEqual({ ok: true });
  });
  it("stops after three runs in a row with nothing passed, until the founder resumes", () => {
    const empty = (day: string) => ({ day, passed: 0, costUsd: 0.01, stopped: null });
    const runs = [empty("2026-12-07"), empty("2026-12-14"), empty("2026-12-21")];
    expect(mayDream(runs, "2026-12")).toMatchObject({ ok: false });
    expect(mayDream([...runs, { day: "2026-12-22", passed: 0, costUsd: 0, stopped: "resumed by the founder" }], "2026-12")).toEqual({ ok: true });
  });
  it("a stopped run spends nothing and records why", async () => {
    const db = await pgliteTenantDb();
    const releases = createReleaseStore(db);
    for (const d of ["2026-12-07", "2026-12-14", "2026-12-21"]) await releases.recordRun(A, { day: d, proposed: 0, passed: 0, costUsd: 0.01 });
    let calls = 0;
    const r = await learningRun(A, { learning: createLearningStore(db), releases, complete: async () => { calls++; return { text: "[]", inputTokens: 1, outputTokens: 1 }; } }, { proposer: "p", worker: "w", judge: "j" }, "2026-12-28");
    expect(r).toMatchObject({ stopped: expect.stringContaining("no lesson that passed") });
    expect(calls).toBe(0);
  });
});
