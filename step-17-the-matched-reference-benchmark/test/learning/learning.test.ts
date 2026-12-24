// Step 43: experience -> Dream (proposes only) -> gate (code, 5 of 5 held-out, a different judge) -> a person approves
// -> memory, always inside one company. Model answers are recorded (no key in any test).
import { describe, it, expect } from "vitest";
import { createDoor } from "../../src/dsor/door.ts";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { codeChecks, createLearningStore, dream, GATE, outcomeOf, runGate, weeklyLearning, type Complete, type Experience } from "../../src/learning/learning.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const A = { companyId: "shop-a", userId: "owner-a" };
const B = { companyId: "shop-b", userId: "owner-b" };
const NOW = new Date("2026-12-20T10:00:00Z");
const MODELS = { proposer: "small-proposer", worker: "worker-model", judge: "judge-model" };

const exp = (id: string, written: string, guessed: string, same: boolean): Experience =>
  ({ id, kind: "udhaar_proposal", input: { name: written, kind: "udhaar", amount: "100.00", match: { kind: "similar", name: guessed } }, outcome: same ? "accepted" : "corrected", correction: same ? null : { sameCustomer: false } });

/** Recorded answers: the worker gets "Bilal"/"Bilal Sweets" cases right only when the shop's lesson is present. */
const recorded = (proposal: string, judge = `{"pass": true, "reason": "about this shop's names, supported"}`): Complete => async (model, system, user) => {
  if (model === MODELS.proposer) return proposal;
  if (model === MODELS.judge) return judge;
  const hasLesson = system.includes("Bilal Sweets is a supplier");
  if (user.includes("Existing customer: Bilal Sweets")) return hasLesson ? "DIFFERENT" : "SAME";
  return user.includes("Written: Ali\n") ? "SAME" : "DIFFERENT";
};

async function seeded() {
  const db = await pgliteTenantDb();
  const store = createLearningStore(db);
  // Evidence: twice the owner said "Bilal" is not "Bilal Sweets". Held-out: five more answered cases.
  for (const e of [exp("p1", "Bilal", "Bilal Sweets", false), exp("p2", "bilal bhai", "Bilal Sweets", false),
    exp("h1", "Bilal", "Bilal Sweets", false), exp("h2", "Ali", "Ali", true), exp("h3", "Bilal", "Bilal Sweets", false),
    exp("h4", "Sana", "Sana Bibi", false), exp("h5", "Bilal", "Bilal Sweets", false)]) await store.recordExperience(A, e);
  return { db, store };
}
const LESSON = `[{"text": "In this shop Bilal Sweets is a supplier, not the customer Bilal.", "evidence": ["p1", "p2"]}]`;

describe("experience (step 43)", () => {
  it("maps the owner's answer to accepted, corrected or rejected", () => {
    expect(outcomeOf({ kind: "similar", name: "Bilal Sweets" }, "new_customer").outcome).toBe("corrected");
    expect(outcomeOf({ kind: "similar", name: "Bilal Sweets" }, "yes").outcome).toBe("accepted");
    expect(outcomeOf({ kind: "none" }, "no").outcome).toBe("rejected");
  });

  it("the door records each answered proposal once, and a broken log never blocks the books", async () => {
    const port = createFakeUdhaarPort();
    const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner" } });
    const seen: string[] = [];
    const door = createDoor({ port, authority, experience: async (_ctx, e) => { seen.push(`${e.id}:${e.answer}`); throw new Error("log down"); } });
    await port.addCustomer(A, "Bilal Sweets");
    const p = await door.proposeUdhaar(A, { messageId: "m1", customerName: "Bilal", kind: "udhaar", amount: "500" });
    const r = await door.confirmUdhaar(A, { proposalId: p.proposalId, answer: "new_customer" });
    expect(r.status).toBe("posted");
    expect(await door.confirmUdhaar(A, { proposalId: p.proposalId, answer: "new_customer" })).toEqual({ status: "already_posted" });
    expect(seen).toEqual(["shop-a:m1:new_customer"]);
  });
});

describe("Dream proposes, never writes memory", () => {
  it("writes candidates citing only this company's own experience", async () => {
    const { store } = await seeded();
    const r = await dream(A, store, recorded(`[{"text": "In this shop Bilal Sweets is a supplier, not the customer Bilal.", "evidence": ["p1", "x-other-shop"]}]`), MODELS.proposer, NOW);
    expect(r.proposed).toBe(1);
    const [c] = await store.candidates(A);
    expect(c.evidence).toEqual(["p1"]);
    expect(c.state).toBe("proposed");
    expect(await store.activeLessons(A)).toEqual([]);
  });

  it("an answer that is not JSON proposes nothing", async () => {
    const { store } = await seeded();
    expect((await dream(A, store, recorded("I think Bilal is tricky."), MODELS.proposer, NOW)).proposed).toBe(0);
  });
});

describe("the gate", () => {
  it(`passes a lesson that gets ${GATE.mustGetRight} of ${GATE.heldOutCases} held-out cases right and the judge accepts`, async () => {
    const { store } = await seeded();
    const r = await weeklyLearning(A, store, recorded(LESSON), MODELS, NOW);
    expect(r.gated).toEqual([{ id: "lesson-2026-12-20-1", verdict: "passed" }]);
    const [c] = await store.candidates(A, "passed");
    expect(c.gate?.heldOut).toEqual({ cases: 5, withLesson: 5, withoutLesson: 2 });
  });

  it("fails when the judge (a different model) says no", async () => {
    const { store } = await seeded();
    const r = await weeklyLearning(A, store, recorded(LESSON, `{"pass": false, "reason": "too broad"}`), MODELS, NOW);
    expect(r.gated[0].verdict).toBe("failed");
  });

  it("refuses to let the proposing model judge its own lesson", async () => {
    const { store } = await seeded();
    await dream(A, store, recorded(LESSON), MODELS.proposer, NOW);
    const [c] = await store.candidates(A);
    await expect(runGate(A, store, c, recorded(LESSON), { worker: MODELS.worker, judge: MODELS.proposer }, NOW)).rejects.toThrow(/different model/);
  });

  it("with fewer than 5 held-out cases the lesson stays proposed: not enough evidence is not a pass", async () => {
    const db = await pgliteTenantDb();
    const store = createLearningStore(db);
    for (const e of [exp("p1", "Bilal", "Bilal Sweets", false), exp("h1", "Ali", "Ali", true)]) await store.recordExperience(A, e);
    const r = await weeklyLearning(A, store, recorded(`[{"text": "In this shop Bilal Sweets is a supplier, not the customer Bilal.", "evidence": ["p1"]}]`), MODELS, NOW);
    expect(r.gated[0].verdict).toBe("proposed");
  });

  it("code checks come first: a phone number fails, a tax rule goes to the expert", () => {
    const ids = new Set(["p1"]);
    expect(codeChecks({ text: "Call Bilal on 0300 1234567 before entries.", evidence: ["p1"] }, ids).ok).toBe(false);
    expect(codeChecks({ text: "Sales tax on biscuits is charged at the counter.", evidence: ["p1"] }, ids).needsExpert).toBe(true);
    expect(codeChecks({ text: "In this shop Bilal Sweets is a supplier.", evidence: ["other"] }, ids).ok).toBe(false);
  });
});

describe("memory: a person approves, one company only", () => {
  it("only a passed candidate can be approved; approval puts it in this company's memory", async () => {
    const { store } = await seeded();
    await dream(A, store, recorded(LESSON), MODELS.proposer, NOW);
    expect((await store.decide(A, "lesson-2026-12-20-1", "approve", "founder")).status).toBe("not_passed");
    await weeklyLearning(A, store, recorded("[]"), MODELS, NOW);
    expect((await store.decide(A, "lesson-2026-12-20-1", "approve", "founder")).status).toBe("approved");
    expect((await store.activeLessons(A)).map((l) => l.text)).toEqual(["In this shop Bilal Sweets is a supplier, not the customer Bilal."]);
  });

  it("tenant isolation: shop B never sees, searches or approves shop A's lessons", async () => {
    const { store } = await seeded();
    await weeklyLearning(A, store, recorded(LESSON), MODELS, NOW);
    expect((await store.decide(B, "lesson-2026-12-20-1", "approve", "owner-b")).status).toBe("not_found");
    const embedder = { dims: 1024, embed: async (t: string[]) => t.map(() => Array.from({ length: 1024 }, (_, i) => (i === 0 ? 1 : 0))) };
    expect((await store.decide(A, "lesson-2026-12-20-1", "approve", "founder", embedder)).status).toBe("approved");
    expect((await store.searchLessons(A, embedder, "Bilal")).length).toBe(1);
    expect(await store.searchLessons(B, embedder, "Bilal")).toEqual([]);
    expect(await store.activeLessons(B)).toEqual([]);
    expect(await store.candidates(B)).toEqual([]);
    expect(await store.recentExperience(B, "2000-01-01")).toEqual([]);
  });
});

describe("the founder's lesson review route", async () => {
  const { lessonsRoute } = await import("../../src/learning/admin.ts");
  const TOKEN = "t".repeat(40);
  it("is closed without the admin token", async () => {
    const r = await lessonsRoute(TOKEN, { store: () => { throw new Error("no"); }, audit: async () => {}, runNow: async () => ({}) }, new Request("http://x/admin/lessons", { method: "POST", body: "{}" }));
    expect(r.status).toBe(401);
  });
  it("approves a passed lesson and audits the decision", async () => {
    const { store } = await seeded();
    await weeklyLearning(A, store, recorded(LESSON), MODELS, NOW);
    const audits: unknown[] = [];
    const r = await lessonsRoute(TOKEN, { store: () => store, audit: async (c, d) => { audits.push([c, d]); }, runNow: async () => ({}) },
      new Request("http://x/admin/lessons", { method: "POST", headers: { authorization: `Bearer ${TOKEN}` }, body: JSON.stringify({ action: "approve", companyId: "shop-a", id: "lesson-2026-12-20-1" }) }));
    expect(await r.json()).toEqual({ status: "approved" });
    expect(audits).toEqual([["shop-a", { what: "lesson", id: "lesson-2026-12-20-1", decision: "approved" }]]);
  });
});
