// Fifty made-up jobs through the slice 2 worker on Groq, to price it (step 18, docs/cost-report.md).
// Run on your laptop: `npm run jobs` (GROQ_API_KEY in .env; with DATABASE_URL set it writes to Neon dev
// under a fresh made-up company id, otherwise to the in-memory fake). Made-up names only.
import { randomUUID } from "node:crypto";
import { createModels } from "@earendil-works/pi-ai";
import { groqProvider } from "@earendil-works/pi-ai/providers/groq";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { neonTenantDb } from "../src/db/neon.ts";
import { createMemoryAuthority } from "../src/dsor/authority.ts";
import { createDoor } from "../src/dsor/door.ts";
import { createFakeUdhaarPort } from "../src/dsor/fake.ts";
import { createNativeNeonUdhaarPort } from "../src/dsor/native-neon.ts";
import { createNeonDoorStore } from "../src/dsor/store-neon.ts";
import { openUdhaarWorker } from "../src/pi/udhaar-worker.ts";

const modelId = process.argv[2] ?? "openai/gpt-oss-120b";
const ctx = { companyId: `jobs-${randomUUID().slice(0, 8)}`, userId: "jobs-owner" };
const db = process.env.DATABASE_URL ? neonTenantDb(process.env.DATABASE_URL) : undefined;
const door = createDoor({
  port: db ? createNativeNeonUdhaarPort(db) : createFakeUdhaarPort(),
  ...(db ? { store: createNeonDoorStore(db) } : {}),
  authority: createMemoryAuthority({ [ctx.companyId]: { [ctx.userId]: "owner" } }),
});
const models = createModels();
models.setProvider(groqProvider());

const NAMES = ["Akram", "Bilal", "Pervaiz", "Tariq", "Jamil"]; // made-up names for made-up customers (run 2 used letters, which the model often did not read as names)
const expected = new Map<string, number>(); // what each balance must be, from the entries correctly proposed and confirmed
type Job = { kind: "entry" | "repayment" | "balances"; text: string; name?: string; amount?: string };
const jobs: Job[] = [];
for (let i = 0; i < 30; i++) {
  const n = NAMES[i % 5], a = String(100 + 50 * i);
  jobs.push({ kind: "entry", text: `${n} ne ${a} ka saman udhaar liya`, name: n, amount: a });
}
for (let i = 0; i < 10; i++) {
  const n = NAMES[i % 5], a = String(50 + 10 * i);
  jobs.push({ kind: "repayment", text: `${n} ne ${a} wapas diye`, name: n, amount: a });
}
for (let i = 0; i < 10; i++) jobs.push({ kind: "balances", text: i % 2 ? "kis ka kitna baaki hai?" : "udhaar ki list do" });

type Tally = { n: number; right: number; cost: number; input: number; output: number };
const totals: Record<string, Tally> = {};
let k = 0;
for (const job of jobs) {
  k++;
  const w = await openUdhaarWorker({ storage: new MemoryStorage(), models, model: { provider: "groq", modelId }, door, ctx });
  const before = (await door.pending(ctx)).length;
  let reply = "";
  try {
    reply = await w.handle(job.text, `job-${k}`);
  } catch (e) {
    reply = `ERROR ${(e as Error).message}`;
  }
  let right = false;
  if (job.kind === "balances") {
    // Right only if every customer with a balance appears with exactly the expected amount.
    const owed = [...expected].filter(([, v]) => v !== 0);
    right = owed.length > 0 && owed.every(([n, v]) => reply.includes(n) && (reply.includes(String(v)) || reply.includes(v.toLocaleString("en-US"))));
  } else {
    const waiting = await door.pending(ctx);
    const p = waiting.at(-1);
    const amountShown = Number(job.amount).toLocaleString("en-US");
    const fresh = waiting.length === before + 1 && !!p;
    const wrongMerge = fresh && /wale hi\?/.test(p!.question) && !p!.question.includes(`${job.name} wale hi?`);
    right =
      fresh && !wrongMerge && p!.question.includes(job.name!) && p!.question.includes(amountShown) &&
      (job.kind === "repayment" ? /wapas/.test(p!.question) : /udhaar/.test(p!.question));
    if (fresh) {
      // The made-up owner checks the question like a real one: yes only when it is right, otherwise no.
      await w.handle(right ? "haan" : "nahi", `job-${k}-answer`);
      if (right) expected.set(job.name!, (expected.get(job.name!) ?? 0) + (job.kind === "entry" ? 1 : -1) * Number(job.amount));
    }
    if (wrongMerge) reply += "  [WRONG MERGE offered]";
  }
  const u = Object.values((await w.usage()).models)[0] as any;
  const t = (totals[job.kind] ??= { n: 0, right: 0, cost: 0, input: 0, output: 0 });
  t.n++;
  if (right) t.right++;
  t.cost += u?.cost?.total ?? 0;
  t.input += u?.input ?? 0;
  t.output += u?.output ?? 0;
  console.log(`${k} ${job.kind} ${right ? "RIGHT" : "WRONG"}: ${reply.replace(/\n/g, " / ").slice(0, 100)}`);
  await w.close();
  await new Promise((r) => setTimeout(r, 2500)); // stay under Groq's free-tier rate limits
}
console.log(`\nModel ${modelId}, ${db ? "Neon dev" : "fake store"}, company ${ctx.companyId}`);
console.log("kind | jobs | right | avg input tokens | avg output tokens | avg cost per job (USD, list price)");
for (const [kind, t] of Object.entries(totals))
  console.log(`${kind} | ${t.n} | ${t.right} | ${Math.round(t.input / t.n)} | ${Math.round(t.output / t.n)} | ${(t.cost / t.n).toFixed(6)}`);
const all = Object.values(totals).reduce((s, t) => s + t.cost, 0);
console.log(`TOTAL 50 jobs: $${all.toFixed(6)}`);
await (db as { end?: () => Promise<void> } | undefined)?.end?.();
