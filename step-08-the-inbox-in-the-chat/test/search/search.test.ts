// Step 32: search by meaning over a shop's documents and the expert's approved knowledge, on PGlite with
// pgvector, the real migration and forced row-level security. A made-up embedder (words hashed into
// 1,024 numbers) stands in for the model, so the tests need no key and no network.
import { describe, expect, it } from "vitest";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { chunk } from "../../src/search/chunk.ts";
import { createSearch, type Embedder } from "../../src/search/search.ts";

const A = { companyId: "shop-a", userId: "owner-a" };
const B = { companyId: "shop-b", userId: "owner-b" };

export const hashEmbedder: Embedder = {
  dims: 1024,
  async embed(texts) {
    return texts.map((t) => {
      const v = new Array(1024).fill(0);
      for (const w of t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []) {
        let h = 2166136261; for (const ch of w) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 16777619) >>> 0; }
        v[h % 1024] += 1;
      }
      const n = Math.hypot(...v) || 1; return v.map((x) => x / n);
    });
  },
};

const POLICY = "Expense policy\n\nPetrol for the delivery bike is a shop expense.\nKeep the pump slip.\n\nSchool fees are a household expense, never the shop's.\n\nTea for customers is a shop expense up to Rs 200 a day.";

describe("chunk", () => {
  it("keeps whole lines and their line numbers; blank lines end a passage", () => {
    expect(chunk(POLICY)).toEqual([
      { lineFrom: 1, lineTo: 1, body: "Expense policy" },
      { lineFrom: 3, lineTo: 4, body: "Petrol for the delivery bike is a shop expense.\nKeep the pump slip." },
      { lineFrom: 6, lineTo: 6, body: "School fees are a household expense, never the shop's." },
      { lineFrom: 8, lineTo: 8, body: "Tea for customers is a shop expense up to Rs 200 a day." },
    ]);
  });
});

describe("search by meaning", () => {
  it("finds the passage that answers, with document and lines, and ingests the same bytes only once", async () => {
    const db = await pgliteTenantDb(); const s = createSearch(db, hashEmbedder);
    const first = await s.ingest(A, "Expense policy", POLICY);
    expect(first).toMatchObject({ passages: 4, duplicate: false });
    expect(await s.ingest(A, "Expense policy again", POLICY)).toMatchObject({ docId: first.docId, duplicate: true });
    const r = await s.search(A, "are school fees a shop expense?");
    expect(r.kind).toBe("answer");
    if (r.kind !== "answer") return;
    expect(r.hits[0]).toMatchObject({ source: "shop_document", doc: first.docId, lines: [6, 6] });
    expect(r.hits[0].quote).toContain("School fees");
  });

  it("below the threshold: the nearest passage, marked unsure, with the offer to ask the reviewer (her decision)", async () => {
    const db = await pgliteTenantDb(); const s = createSearch(db, hashEmbedder);
    await s.ingest(A, "Expense policy", POLICY);
    const r = await s.search(A, "petrol mileage rules for a car", { threshold: 0.95 });
    expect(r.kind).toBe("unsure");
    if (r.kind === "unsure") { expect(r.note).toMatch(/Pakka nahi/); expect(r.nearest.quote).toContain("Petrol"); }
  });

  it("with no documents at all, says so plainly", async () => {
    const db = await pgliteTenantDb(); const s = createSearch(db, hashEmbedder);
    expect((await s.search(A, "anything")).kind).toBe("none");
  });

  it("tenant wall: shop B never finds shop A's document, whatever it asks", async () => {
    const db = await pgliteTenantDb(); const s = createSearch(db, hashEmbedder);
    await s.ingest(A, "Expense policy", POLICY);
    expect((await s.search(B, "School fees are a household expense")).kind).toBe("none");
    const seen = await db.withTenant("shop-b", (q) => q("SELECT count(*)::int AS n FROM passages"));
    expect(seen.rows[0].n).toBe(0);
  });

  it("the expert's approved knowledge is read by every shop, cites its version, and the app can't write it", async () => {
    const db = await pgliteTenantDb(); const s = createSearch(db, hashEmbedder);
    const [v] = await hashEmbedder.embed(["A cash withdrawal for home is drawings, not an expense."]);
    await db.raw.query("INSERT INTO knowledge_passages VALUES ('r04-drawings', 'v1', 1, 1, 'A cash withdrawal for home is drawings, not an expense.', $1::vector)", [`[${v.join(",")}]`]);
    const r = await s.search(B, "cash withdrawal for home: expense or drawings?");
    expect(r.kind).toBe("answer");
    if (r.kind === "answer") expect(r.hits[0]).toMatchObject({ source: "expert_rule", doc: "r04-drawings", version: "v1" });
    await expect(db.withTenant("shop-b", (q) => q("INSERT INTO knowledge_passages VALUES ('x', 'v9', 1, 1, 'made up', $1::vector)", [`[${v.join(",")}]`]))).rejects.toThrow();
  });
});
