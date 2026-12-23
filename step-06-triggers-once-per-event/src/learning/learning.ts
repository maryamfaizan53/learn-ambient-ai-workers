// Step 43: the worker that learns, for one company at a time.
//   experience  -> recorded by the door when the owner answers a proposal (accepted, corrected or rejected)
//   Dream       -> weekly, reads that company's experience and PROPOSES lessons with evidence; never writes memory
//   gate        -> code checks first, then held-out cases from the same company (bar: 5 of 5, written in advance,
//                  the founder's "16a"), then a judge model that is not the model that proposed the lesson
//   memory      -> a passed lesson enters memory only when a person approves it; scope is always one company
// Every query runs inside withTenant(companyId), so forced row-level security keeps each shop's lessons its own.
import { z } from "zod";
import type { TenantDb } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";
import type { Embedder } from "../search/search.ts";

/** The pass bar, fixed before any candidate is scored (founder's "16a", 16 Dec 2026). */
export const GATE = { heldOutCases: 5, mustGetRight: 5 } as const;

export type Outcome = "accepted" | "corrected" | "rejected";
export type Experience = {
  id: string;
  kind: "udhaar_proposal";
  input: { name: string; kind: string; amount: string; match: { kind: "exact" | "similar" | "none"; name?: string } };
  outcome: Outcome;
  correction?: Record<string, unknown> | null;
  costUsd?: number | null;
  createdAt?: string;
  release?: number;
};
export type Candidate = { id: string; text: string; evidence: string[]; proposedBy: string; state: CandidateState; gate?: GateResult | null };
export type CandidateState = "proposed" | "passed" | "failed" | "needs_expert" | "approved" | "rejected";
export type GateResult = {
  code: { ok: boolean; reasons: string[] };
  heldOut?: { cases: number; withLesson: number; withoutLesson: number };
  judge?: { model: string; pass: boolean; reason: string };
  verdict: CandidateState;
};
export type Lesson = { id: string; version: number; text: string; candidateId: string; evidence: string[] };

/** One model call. The Worker passes Groq (through its OpenAI-compatible API); tests pass recorded answers. */
export type Complete = (model: string, system: string, user: string) => Promise<string>;

/** What the owner's answer to a proposal says about the worker's match (used for experience and held-out cases). */
export function outcomeOf(match: Experience["input"]["match"], answer: "yes" | "no" | "new_customer"): { outcome: Outcome; correction: Record<string, unknown> | null } {
  if (answer === "no") return { outcome: "rejected", correction: null };
  if (answer === "new_customer" && match.kind !== "none") return { outcome: "corrected", correction: { sameCustomer: false } };
  return { outcome: "accepted", correction: null };
}

// ---------------------------------------------------------------- store

export function createLearningStore(db: TenantDb) {
  return {
    async recordExperience(ctx: TenantContext, e: Experience): Promise<void> {
      await db.withTenant(ctx.companyId, (q) => q(
        `INSERT INTO experience (company_id, id, kind, input, outcome, correction, cost_usd, release_version) VALUES ($1, $2, $3, $4::jsonb, $5, $6::jsonb, $7, $8) ON CONFLICT DO NOTHING`,
        [ctx.companyId, e.id, e.kind, JSON.stringify(e.input), e.outcome, e.correction ? JSON.stringify(e.correction) : null, e.costUsd ?? null, e.release ?? null]));
    },
    async recentExperience(ctx: TenantContext, sinceIso: string): Promise<Experience[]> {
      return db.withTenant(ctx.companyId, async (q) => (await q(
        `SELECT id, kind, input, outcome, correction, cost_usd, created_at FROM experience WHERE company_id = $1 AND created_at >= $2 ORDER BY created_at DESC LIMIT 200`,
        [ctx.companyId, sinceIso])).rows.map((r: any) => ({ id: r.id, kind: r.kind, input: r.input, outcome: r.outcome, correction: r.correction, costUsd: r.cost_usd == null ? null : Number(r.cost_usd), createdAt: new Date(r.created_at).toISOString() })));
    },
    async addCandidate(ctx: TenantContext, c: Omit<Candidate, "state" | "gate">): Promise<void> {
      await db.withTenant(ctx.companyId, (q) => q(
        `INSERT INTO lesson_candidates (company_id, id, text, evidence, proposed_by) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
        [ctx.companyId, c.id, c.text, c.evidence, c.proposedBy]));
    },
    async candidates(ctx: TenantContext, state?: CandidateState): Promise<Candidate[]> {
      return db.withTenant(ctx.companyId, async (q) => (await q(
        `SELECT id, text, evidence, proposed_by, state, gate FROM lesson_candidates WHERE company_id = $1 AND ($2::text IS NULL OR state = $2) ORDER BY created_at`,
        [ctx.companyId, state ?? null])).rows.map((r: any) => ({ id: r.id, text: r.text, evidence: r.evidence, proposedBy: r.proposed_by, state: r.state, gate: r.gate })));
    },
    async setGate(ctx: TenantContext, id: string, gate: GateResult): Promise<void> {
      await db.withTenant(ctx.companyId, (q) => q(
        `UPDATE lesson_candidates SET state = $3, gate = $4::jsonb WHERE company_id = $1 AND id = $2 AND state = 'proposed'`,
        [ctx.companyId, id, gate.verdict, JSON.stringify(gate)]));
    },
    /** A person's decision. Only a PASSED candidate can be approved; approving writes the lesson into memory. */
    async decide(ctx: TenantContext, id: string, decision: "approve" | "reject", by: string, embedder?: Embedder): Promise<{ status: "approved" | "rejected" | "not_passed" | "not_found" }> {
      return db.withTenant(ctx.companyId, async (q) => {
        const c = (await q(`SELECT id, text, evidence, state FROM lesson_candidates WHERE company_id = $1 AND id = $2 FOR UPDATE`, [ctx.companyId, id])).rows[0];
        if (!c) return { status: "not_found" as const };
        if (c.state !== "passed") return { status: "not_passed" as const };
        if (decision === "reject") {
          await q(`UPDATE lesson_candidates SET state = 'rejected', decided_by = $3, decided_at = clock_timestamp() WHERE company_id = $1 AND id = $2`, [ctx.companyId, id, by]);
          return { status: "rejected" as const };
        }
        const emb = embedder ? (await embedder.embed([c.text]))[0] : null;
        await q(`INSERT INTO memory (company_id, id, version, text, embedding, candidate_id, evidence, approved_by) VALUES ($1, $2, 1, $3, $4::vector, $2, $5, $6)`,
          [ctx.companyId, id, c.text, emb ? `[${emb.join(",")}]` : null, c.evidence, by]);
        await q(`UPDATE lesson_candidates SET state = 'approved', decided_by = $3, decided_at = clock_timestamp() WHERE company_id = $1 AND id = $2`, [ctx.companyId, id, by]);
        return { status: "approved" as const };
      });
    },
    /** Active lessons of this company (filtered by company first; a handful per shop, so all are used). */
    async activeLessons(ctx: TenantContext): Promise<Lesson[]> {
      return db.withTenant(ctx.companyId, async (q) => (await q(
        `SELECT DISTINCT ON (id) id, version, text, candidate_id, evidence FROM memory WHERE company_id = $1 AND status = 'active' ORDER BY id, version DESC`,
        [ctx.companyId])).rows.map((r: any) => ({ id: r.id, version: r.version, text: r.text, candidateId: r.candidate_id, evidence: r.evidence })));
    },
    /** Search by meaning, for when a shop has many lessons: the company filter comes BEFORE similarity, always. */
    async searchLessons(ctx: TenantContext, embedder: Embedder, question: string, k = 3): Promise<(Lesson & { score: number })[]> {
      const [v] = await embedder.embed([question]);
      return db.withTenant(ctx.companyId, async (q) => (await q(
        `SELECT id, version, text, candidate_id, evidence, 1 - (embedding <=> $2::vector) AS score FROM memory
          WHERE company_id = $1 AND status = 'active' AND embedding IS NOT NULL ORDER BY embedding <=> $2::vector LIMIT $3`,
        [ctx.companyId, `[${v.join(",")}]`, k])).rows.map((r: any) => ({ id: r.id, version: r.version, text: r.text, candidateId: r.candidate_id, evidence: r.evidence, score: Number(r.score) })));
    },
  };
}
export type LearningStore = ReturnType<typeof createLearningStore>;

// ---------------------------------------------------------------- Dream: propose, never write memory

const ProposedLesson = z.object({ text: z.string().min(10).max(300), evidence: z.array(z.string()).min(1).max(10) });
// One bad item (too long, no evidence) is dropped, not the whole answer; at most 5 are kept.
const Proposed = z.array(z.unknown()).transform((xs) =>
  xs.flatMap((x) => { const r = ProposedLesson.safeParse(x); return r.success ? [r.data] : []; }).slice(0, 5));

const DREAM_SYSTEM = `You review one small shop's udhaar (credit book) entries where the owner corrected or accepted the assistant's
guess about which existing customer a written name means. Propose at most 5 short lessons that would help the assistant
guess right next time IN THIS SHOP ONLY. Each lesson must cite the ids of the entries it comes from. Do not write
accounting or tax rules, phone numbers or anything about other shops. Answer with JSON only:
[{"text": "...", "evidence": ["id", ...]}]`;

/** Reads the company's own experience and proposes lessons (candidates). Returns how many were proposed. */
export async function dream(ctx: TenantContext, store: LearningStore, complete: Complete, model: string, now: Date): Promise<{ proposed: number; skipped?: string }> {
  const since = new Date(now.getTime() - 30 * 86400_000).toISOString();
  const items = (await store.recentExperience(ctx, since)).filter((e) => e.input.match.kind === "similar");
  if (items.filter((e) => e.outcome === "corrected").length === 0) return { proposed: 0, skipped: "no corrections to learn from" };
  const lines = items.slice(0, 60).map((e) => JSON.stringify({ id: e.id, written: e.input.name, guessed: e.input.match.name ?? null, owner: e.outcome === "corrected" ? "different customer" : "same customer" }));
  const raw = await complete(model, DREAM_SYSTEM, lines.join("\n"));
  const parsed = Proposed.safeParse(extractJson(raw));
  if (!parsed.success) return { proposed: 0, skipped: "model answer was not valid JSON lessons" };
  const known = new Set(items.map((e) => e.id));
  let n = 0;
  for (const l of parsed.data) {
    const evidence = l.evidence.filter((id) => known.has(id)); // a lesson may cite only this company's own experience
    if (!evidence.length) continue;
    await store.addCandidate(ctx, { id: `lesson-${now.toISOString().slice(0, 10)}-${n + 1}`, text: l.text.trim(), evidence, proposedBy: model });
    n++;
  }
  return { proposed: n };
}

function extractJson(s: string): unknown {
  const m = s.match(/\[[\s\S]*\]/);
  try { return JSON.parse(m ? m[0] : s); } catch { return null; }
}

// ---------------------------------------------------------------- the gate

const EXPERT_WORDS = /\b(tax|zakat|gst|sales tax|income tax|depreciation|accrual|ledger rule|withholding|fbr)\b/i;

/** Code checks first: cheap, exact, and they never depend on a model. */
export function codeChecks(c: Pick<Candidate, "text" | "evidence">, knownIds: Set<string>): { ok: boolean; reasons: string[]; needsExpert: boolean } {
  const reasons: string[] = [];
  if (c.text.length < 10 || c.text.length > 300) reasons.push("length outside 10..300");
  if (/\d{7,}/.test(c.text.replace(/[\s-]/g, ""))) reasons.push("looks like a phone or ID number");
  if (/\d{5}-\d{7}-\d/.test(c.text)) reasons.push("looks like a CNIC");
  if (/https?:\/\//i.test(c.text)) reasons.push("contains a link");
  if (c.evidence.some((id) => !knownIds.has(id))) reasons.push("cites evidence that is not this company's");
  const needsExpert = EXPERT_WORDS.test(c.text);
  return { ok: reasons.length === 0, reasons, needsExpert };
}

const ANSWER_SYSTEM = (lessons: string[]) => `You help a small shop's udhaar book. ${lessons.length ? `This shop's lessons:\n- ${lessons.join("\n- ")}\n` : ""}Decide whether the
written name means the existing customer. Answer with one word: SAME or DIFFERENT.`;

const JUDGE_SYSTEM = `You check one proposed lesson for one small shop's assistant. Pass it only if ALL are true: it is about
this shop's own names or entries; it is not an accounting or tax rule; it is supported by the cited entries; it contains
no phone number or other personal detail beyond a customer's name as the shop writes it. Answer JSON only:
{"pass": true|false, "reason": "..."}`;

/**
 * Runs the gate on one candidate. Held-out cases are the company's own answered "similar" matches that the lesson
 * does NOT cite. Fewer than 5 such cases: the candidate stays "proposed" (not enough evidence yet), never passed.
 */
export async function runGate(ctx: TenantContext, store: LearningStore, c: Candidate, complete: Complete, models: { worker: string; judge: string }, now: Date): Promise<GateResult> {
  if (models.judge === c.proposedBy) throw new Error("the judge must be a different model from the one that proposed the lesson");
  const all = await store.recentExperience(ctx, new Date(now.getTime() - 90 * 86400_000).toISOString());
  const code = codeChecks(c, new Set(all.map((e) => e.id)));
  if (!code.ok) return finish({ code, verdict: "failed" });
  if (code.needsExpert) return finish({ code, verdict: "needs_expert" });

  const cited = new Set(c.evidence);
  const cases = all.filter((e) => !cited.has(e.id) && e.input.match.kind === "similar" && e.outcome !== "rejected").slice(0, GATE.heldOutCases);
  if (cases.length < GATE.heldOutCases) return { code, heldOut: { cases: cases.length, withLesson: 0, withoutLesson: 0 }, verdict: "proposed" };
  const right = async (lessons: string[]) => {
    let n = 0;
    for (const e of cases) {
      const said = (await complete(models.worker, ANSWER_SYSTEM(lessons), `Written: ${e.input.name}\nExisting customer: ${e.input.match.name}`)).toUpperCase();
      const truth = e.outcome === "corrected" ? "DIFFERENT" : "SAME";
      if (said.includes(truth) && !said.includes(truth === "SAME" ? "DIFFERENT" : "SAME")) n++;
    }
    return n;
  };
  const current = (await store.activeLessons(ctx)).map((l) => l.text);
  const withLesson = await right([...current, c.text]);
  const withoutLesson = await right(current);
  const heldOut = { cases: cases.length, withLesson, withoutLesson };
  if (withLesson < GATE.mustGetRight || withLesson < withoutLesson) return finish({ code, heldOut, verdict: "failed" });

  const evidence = all.filter((e) => cited.has(e.id)).map((e) => JSON.stringify({ id: e.id, written: e.input.name, guessed: e.input.match.name, owner: e.outcome }));
  const raw = await complete(models.judge, JUDGE_SYSTEM, `Lesson: ${c.text}\nCited entries:\n${evidence.join("\n")}`);
  const j = z.object({ pass: z.boolean(), reason: z.string().max(400) }).safeParse(extractObject(raw));
  const judge = j.success ? { model: models.judge, ...j.data } : { model: models.judge, pass: false, reason: "judge answer was not valid JSON" };
  return finish({ code, heldOut, judge, verdict: judge.pass ? "passed" : "failed" });

  function finish(g: GateResult) { return g; }
}

function extractObject(s: string): unknown {
  const m = s.match(/\{[\s\S]*\}/);
  try { return JSON.parse(m ? m[0] : s); } catch { return null; }
}

/** Dream then gate, for one company: what the weekly Workflow runs. */
export async function weeklyLearning(ctx: TenantContext, store: LearningStore, complete: Complete, models: { proposer: string; worker: string; judge: string }, now: Date) {
  const d = await dream(ctx, store, complete, models.proposer, now);
  const results: { id: string; verdict: CandidateState }[] = [];
  for (const c of await store.candidates(ctx, "proposed")) {
    const g = await runGate(ctx, store, c, complete, { worker: models.worker, judge: models.judge }, now);
    if (g.verdict !== "proposed") await store.setGate(ctx, c.id, g);
    results.push({ id: c.id, verdict: g.verdict });
  }
  return { ...d, gated: results };
}
