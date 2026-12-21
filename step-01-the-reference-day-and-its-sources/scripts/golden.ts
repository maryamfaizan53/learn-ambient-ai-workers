// Five golden questions on made-up records (step 16): the Pi worker on a main model and an economy model,
// switched only through its model setting. Scored by code: the answer must be exactly "Aaj N entries hui."
// Run on your laptop: `npm run golden` (needs GROQ_API_KEY in .env).
import { createModels } from "@earendil-works/pi-ai";
import { groqProvider } from "@earendil-works/pi-ai/providers/groq";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { openWorker } from "../src/pi/worker.ts";
import type { Entry } from "../src/count-entries-today.ts";

const NOW = new Date("2026-12-12T16:00:00Z"); // 9 PM Karachi
const e = (id: string, companyId: string, at: string, deleted = false): Entry => ({ id, companyId, at, deleted });
const CASES: { id: string; question: string; records: Entry[]; expected: number }[] = [
  { id: "g1", question: "Aaj kitni entries hui?", expected: 2, records: [e("1", "shop", "2026-12-12T05:00:00Z"), e("2", "shop", "2026-12-12T15:00:00Z")] },
  { id: "g2", question: "aaj ki entries kitni hain bhai", expected: 0, records: [] },
  { id: "g3", question: "Aaj kitni entries hui?", expected: 1, records: [e("1", "shop", "2026-12-12T06:00:00Z"), e("2", "other-shop", "2026-12-12T06:00:00Z"), e("3", "shop", "2026-12-11T10:00:00Z")] },
  { id: "g4", question: "Kitni entries hui aaj? Jo delete ki thi wo mat ginna", expected: 1, records: [e("1", "shop", "2026-12-12T07:00:00Z"), e("2", "shop", "2026-12-12T08:00:00Z", true)] },
  { id: "g5", question: "Aaj kitni entries hui? Aur kal ki bhi bata do", expected: 2, // 21:00Z = 2 AM Karachi, before the 4 AM cut-off: yesterday. Fixed 12 Dec: the first key said 3 (Claude's mistake)
    records: [e("1", "shop", "2026-12-11T21:00:00Z"), e("2", "shop", "2026-12-12T09:00:00Z"), e("3", "shop", "2026-12-12T12:00:00Z"), e("4", "shop", "2026-12-11T12:00:00Z")] },
];
const MODELS = (process.argv[2] ?? "openai/gpt-oss-120b,openai/gpt-oss-20b").split(",");

const models = createModels();
models.setProvider(groqProvider());
for (const modelId of MODELS) {
  let right = 0;
  let cost = 0;
  for (const c of CASES) {
    const w = await openWorker({ storage: new MemoryStorage(), models, model: { provider: "groq", modelId }, companyId: "shop", readEntries: async () => c.records, now: () => NOW });
    const answer = await w.ask(c.question, `golden-${c.id}`);
    const usage = Object.values((await w.usage()).models)[0] as { cost?: { total?: number } } | undefined;
    cost += usage?.cost?.total ?? 0;
    await w.close();
    const ok = answer === `Aaj ${c.expected} entries hui.`;
    if (ok) right++;
    console.log(`${modelId} ${c.id} ${ok ? "RIGHT" : "WRONG"}: ${answer}`);
    await new Promise((r) => setTimeout(r, 1500)); // stay under Groq's free-tier rate limits
  }
  console.log(`${modelId}: ${right}/5 right, $${(cost / 5).toFixed(6)} per question at list price\n`);
}
