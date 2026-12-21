// Step 21 tool-selection eval. Run on your laptop: `npm run tool-selection` (GROQ_API_KEY in .env).
// It lists the tools from our real MCP server (made-up company), sends each request in
// evals/tool-selection.jsonl to the model with those tools, and scores the FIRST tool it chooses
// ("none" = it answers without a tool). The cases are the co-founder's drafts: the founder decides which
// to keep, and a miss is a reason to rewrite a tool description, never to change the expected answer quietly.
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildMcpServer } from "../src/mcp/server.ts";
import { createDoor } from "../src/dsor/door.ts";
import { createFakeUdhaarPort } from "../src/dsor/fake.ts";
import { createMemoryAuthority } from "../src/dsor/authority.ts";

const MODEL = process.env.MODEL_ID ?? "openai/gpt-oss-120b";
const ctx = { companyId: "eval-shop", userId: "eval-owner" };
const door = createDoor({ port: createFakeUdhaarPort(), authority: createMemoryAuthority({ [ctx.companyId]: { [ctx.userId]: "owner" } }) });
const server = buildMcpServer({ door, tenant: { ctx, role: "owner" } });
const client = new Client({ name: "eval", version: "1" });
const [ct, st] = InMemoryTransport.createLinkedPair();
await server.connect(st);
await client.connect(ct);
const { tools } = await client.listTools();
const fnTools = tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.inputSchema } }));

const cases = readFileSync(new URL("../evals/tool-selection.jsonl", import.meta.url), "utf8").trim().split("\n").map((l) => JSON.parse(l));

// Recorded answers (step 28): a live run with every call answered saves what the model chose, with a hash of
// the tool list it saw. CI (no key) replays that file: it scores the recorded choices against today's
// expectations, and fails if the tool descriptions changed since the recording (re-record on the laptop).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
const RECORDED = new URL("../evals/recorded/tool-selection.json", import.meta.url);
const MIN = Number(process.env.TOOL_SELECTION_MIN ?? 17); // the founder's last accepted score (14 Dec 2026)
const toolsHash = createHash("sha256").update(JSON.stringify(fnTools)).digest("hex").slice(0, 16);
const replay = process.argv.includes("--replay") || !process.env.GROQ_API_KEY;

const choices: Record<string, string> = {};
let right = 0, failedCalls = 0;
if (replay) {
  if (!existsSync(RECORDED)) { console.log("No recorded answers yet: run `npm run tool-selection` once on the laptop with GROQ_API_KEY in .env."); process.exit(1); }
  const rec = JSON.parse(readFileSync(RECORDED, "utf8"));
  if (rec.toolsHash !== toolsHash) { console.log(`The tool list changed since the recording (${rec.toolsHash} -> ${toolsHash}). Re-record on the laptop.`); process.exit(1); }
  console.log(`Replaying answers recorded ${rec.at} with ${rec.model}`);
  for (const c of cases) {
    const chosen = rec.answers[c.id];
    if (chosen === undefined) { console.log(`#${c.id} has no recorded answer: re-record on the laptop.`); process.exit(1); }
    const ok = c.expect.includes(chosen);
    if (ok) right++;
    console.log(`${ok ? "RIGHT" : "MISS "} #${c.id} chose ${chosen} (expected ${c.expect.join(" or ")}): ${c.request}`);
  }
} else {
  for (const c of cases) {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, temperature: 0, tools: fnTools, messages: [
        { role: "system", content: "You help a small shop owner with their udhaar book. Use a tool only when it fits." },
        { role: "user", content: c.request },
      ] }),
    }).catch((e) => ({ ok: false, status: String(e?.cause?.code ?? e) }) as any);
    if (!r.ok) { console.log(`#${c.id} HTTP ${r.status}`); failedCalls++; continue; }
    const j: any = await r.json();
    const chosen = j.choices?.[0]?.message?.tool_calls?.[0]?.function?.name ?? "none";
    choices[c.id] = chosen;
    const ok = c.expect.includes(chosen);
    if (ok) right++;
    console.log(`${ok ? "RIGHT" : "MISS "} #${c.id} chose ${chosen} (expected ${c.expect.join(" or ")}): ${c.request}`);
    await new Promise((res) => setTimeout(res, Number(process.env.EVAL_GAP_MS ?? 2500))); // stay under the free plan's 30 requests a minute
  }
  if (!failedCalls) {
    mkdirSync(new URL("../evals/recorded/", import.meta.url), { recursive: true });
    writeFileSync(RECORDED, JSON.stringify({ model: MODEL, at: new Date().toISOString(), toolsHash, answers: choices }, null, 2) + "\n");
    console.log("Recorded the answers in evals/recorded/tool-selection.json (commit it, so CI can replay).");
  }
}
console.log(`\n${right}/${cases.length} right with ${replay ? "recorded answers" : MODEL} (minimum ${MIN})`);
if (right < MIN) process.exit(1);
