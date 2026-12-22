// Search by meaning and by words (step 32), for a shop's own documents and the expert's approved
// knowledge. The company comes from the tenant context only (row-level security), never from input.
//
// The founder's decision (15 Dec 2026): amounts get only a sure answer or "nahi pata" (that is
// `customerBalance`, computed from the books, not searched); a general question may get the nearest
// passage when nothing clears the threshold, but it is marked unsure and offers the reviewer.
import { createHash } from "node:crypto";
import type { TenantDb } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";
import { chunk } from "./chunk.ts";

export type Embedder = { dims: number; embed(texts: string[]): Promise<number[][]> };
export type Hit = { source: "shop_document" | "expert_rule"; doc: string; version?: string; lines: [number, number]; quote: string; score: number };
export type SearchResult =
  | { kind: "answer"; hits: Hit[] }
  | { kind: "unsure"; nearest: Hit; note: string }
  | { kind: "none"; note: string };

const vec = (v: number[]) => `[${v.join(",")}]`;
const words = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
const overlap = (q: Set<string>, body: string) => { const b = words(body); if (!q.size) return 0; let n = 0; for (const w of q) if (b.has(w)) n++; return n / q.size; };
const quote = (body: string) => (body.length > 160 ? body.slice(0, 157) + "..." : body);

export function createSearch(db: TenantDb, embedder: Embedder) {
  return {
    /** Adds a document once (same bytes, same document); returns its id and how many passages. */
    async ingest(ctx: TenantContext, title: string, text: string): Promise<{ docId: string; passages: number; duplicate: boolean }> {
      const sha = createHash("sha256").update(text).digest("hex");
      const docId = `doc-${sha.slice(0, 16)}`;
      const parts = chunk(text);
      return db.withTenant(ctx.companyId, async (q) => {
        const ins = await q("INSERT INTO documents (company_id, doc_id, title, sha256) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING doc_id", [ctx.companyId, docId, title.slice(0, 120), sha]);
        if (ins.rows.length === 0) return { docId, passages: parts.length, duplicate: true };
        const vectors = parts.length ? await embedder.embed(parts.map((p) => p.body)) : [];
        for (let i = 0; i < parts.length; i++) {
          await q("INSERT INTO passages (company_id, doc_id, line_from, line_to, body, embedding) VALUES ($1, $2, $3, $4, $5, $6::vector)",
            [ctx.companyId, docId, parts[i].lineFrom, parts[i].lineTo, parts[i].body, vec(vectors[i])]);
        }
        return { docId, passages: parts.length, duplicate: false };
      });
    },

    async search(ctx: TenantContext, question: string, opts: { threshold?: number; limit?: number } = {}): Promise<SearchResult> {
      const threshold = opts.threshold ?? 0.55; const limit = opts.limit ?? 3;
      const [qv] = await embedder.embed([question]);
      const qw = words(question);
      const rows = await db.withTenant(ctx.companyId, async (q) => {
        const shop = await q("SELECT doc_id, line_from, line_to, body, 1 - (embedding <=> $1::vector) AS sim FROM passages ORDER BY embedding <=> $1::vector LIMIT 20", [vec(qv)]);
        const expert = await q("SELECT ksor_doc, ksor_version, line_from, line_to, body, 1 - (embedding <=> $1::vector) AS sim FROM knowledge_passages ORDER BY embedding <=> $1::vector LIMIT 20", [vec(qv)]);
        return [
          ...shop.rows.map((r: any) => ({ source: "shop_document" as const, doc: r.doc_id, version: undefined as string | undefined, lines: [r.line_from, r.line_to] as [number, number], body: r.body, sim: Number(r.sim) })),
          ...expert.rows.map((r: any) => ({ source: "expert_rule" as const, doc: r.ksor_doc, version: r.ksor_version as string | undefined, lines: [r.line_from, r.line_to] as [number, number], body: r.body, sim: Number(r.sim) })),
        ];
      });
      // Meaning first, words second: 0.8 x cosine similarity + 0.2 x share of the question's words found.
      const hits: Hit[] = rows
        .map((r) => ({ source: r.source, doc: r.doc, ...(r.version ? { version: r.version } : {}), lines: r.lines, quote: quote(r.body), score: 0.8 * r.sim + 0.2 * overlap(qw, r.body) }))
        .sort((a, b) => b.score - a.score);
      const above = hits.filter((h) => h.score >= threshold).slice(0, limit);
      if (above.length) return { kind: "answer", hits: above };
      if (hits.length) return { kind: "unsure", nearest: hits[0], note: "Pakka nahi: documents mein seedha jawab nahi mila. Ye sab se qareeb hissa hai. Chahein to reviewer se poochh lein." };
      return { kind: "none", note: "Documents mein is ka jawab nahi hai. Chahein to reviewer se poochh lein." };
    },
  };
}
