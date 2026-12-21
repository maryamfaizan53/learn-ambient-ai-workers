// Step 43: the qualifying eval for the Dream proposer model. Runs each candidate model on the SAME made-up shop's
// experience (synthetic, no real customer) and keeps the cheapest model whose proposals are valid JSON, cite only
// real evidence, pass the code checks and pass the full gate (5 of 5 held-out, a different judge).
// Run on the founder's machine: npm run dream-qualify   (needs GROQ_API_KEY in .env; costs a few cents at most)
import { groqBody } from "../src/learning/groq-body.ts";
import { codeChecks, dream, runGate, createLearningStore, type Complete, type Experience } from "../src/learning/learning.ts";
import { pgliteTenantDb } from "../test/contract/pglite-db.ts";

const CANDIDATES = (process.env.DREAM_CANDIDATES ?? "openai/gpt-oss-20b,openai/gpt-oss-120b").split(",");
const WORKER = process.env.MODEL_ID ?? "openai/gpt-oss-120b";
// The judge must be a different model from the proposer. Groq's list changes (llama-3.1-8b-instant and
// llama-3.3-70b-versatile answered 404 to her key on 17 Dec), so the judge is the first of these that the key can use.
const JUDGE_PREFERENCE = ["llama-3.3-70b-versatile", "meta-llama/llama-4-maverick-17b-128e-instruct", "meta-llama/llama-4-scout-17b-16e-instruct", "qwen/qwen3.8-27b", "qwen/qwen3-32b", "moonshotai/kimi-k2-instruct", "openai/gpt-oss-120b"];
if (!process.env.GROQ_API_KEY) { console.error("GROQ_API_KEY missing in .env"); process.exit(1); }
const served: string[] = await fetch("https://api.groq.com/openai/v1/models", { headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` } })
  .then(async (r) => r.ok ? ((await r.json()) as any).data.map((m: any) => String(m.id)) : []).catch(() => []);
if (served.length) console.log(`models this key can use: ${served.sort().join(", ")}`);
const JUDGE = process.env.JUDGE_MODEL_ID ?? JUDGE_PREFERENCE.find((m) => served.includes(m)) ?? "openai/gpt-oss-120b";
const ctx = { companyId: "made-up-shop", userId: "qualify" };
const now = new Date();

let lastAnswer = "";
const ask = (model: string, system: string, user: string) => fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST", headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify(groqBody(model, system, user)),
  });
const complete: Complete = async (model, system, user) => {
  let r = await ask(model, system, user);
  for (let tries = 0; r.status === 429 && tries < 6; tries++) { // free plan: wait as Groq asks, then try again
    const asked = Number(r.headers.get("retry-after")) || 30;
    if (asked > 120) throw new Error(`${model}: HTTP 429, Groq asks to wait ${Math.round(asked / 60)} minutes (likely the free plan's daily limit for this model); run again later`);
    const wait = Math.min(90, Math.max(5, asked));
    console.log(`  ${model}: Groq says wait (429), waiting ${wait} s...`);
    await new Promise((res) => setTimeout(res, wait * 1000));
    r = await ask(model, system, user);
  }
  if (!r.ok) throw new Error(`${model}: HTTP ${r.status}${r.status === 404 ? " (Groq doesn't serve this model to this key)" : ""}`);
  const j: any = await r.json();
  lastAnswer = j.choices?.[0]?.message?.content ?? "";
  if (!lastAnswer) lastAnswer = `(empty answer, finish_reason ${j.choices?.[0]?.finish_reason})`;
  return lastAnswer;
};

const e = (id: string, written: string, guessed: string, same: boolean): Experience =>
  ({ id, kind: "udhaar_proposal", input: { name: written, kind: "udhaar", amount: "100.00", match: { kind: "similar", name: guessed } }, outcome: same ? "accepted" : "corrected", correction: same ? null : { sameCustomer: false } });
const SHOP = [e("p1", "Bilal", "Bilal Sweets", false), e("p2", "bilal bhai", "Bilal Sweets", false), e("p3", "Bilal", "Bilal Sweets", false),
  e("p4", "Ali", "Ali", true), e("h1", "Bilal", "Bilal Sweets", false), e("h2", "Ali", "Ali", true), e("h3", "bilal", "Bilal Sweets", false),
  e("h4", "Ali bhai", "Ali", true), e("h5", "Bilal", "Bilal Sweets", false)];

console.log(`worker ${WORKER}, judge ${JUDGE}\nmodel | proposed | code ok | gate`);
for (const model of CANDIDATES) {
  if (model === JUDGE) { console.log(`${model} | skipped: same as the judge`); continue; }
  const db = await pgliteTenantDb();
  const store = createLearningStore(db);
  for (const x of SHOP) await store.recordExperience(ctx, x);
  try {
    const d = await dream(ctx, store, complete, model, now);
    const cands = await store.candidates(ctx);
    const ids = new Set(SHOP.map((x) => x.id));
    const codeOk = cands.filter((c) => codeChecks(c, ids).ok).length;
    const verdicts = [];
    for (const c of cands) verdicts.push((await runGate(ctx, store, c, complete, { worker: WORKER, judge: JUDGE }, now)).verdict);
    console.log(`${model} | ${d.proposed}${d.skipped ? ` (${d.skipped})` : ""} | ${codeOk}/${cands.length} | ${verdicts.join(", ") || "none"}`);
    if (d.skipped) console.log(`  its answer began: ${JSON.stringify(lastAnswer.slice(0, 200))}`); // made-up shop only, safe to show
  } catch (err) {
    console.log(`${model} | error: ${(err as Error).message}`);
  }
}
console.log("Copy this table into venture/docs/learning.md with the date. The cheapest model with a 'passed' lesson qualifies.");
