// Step 34: the connector eval. `npm run connector-eval` on the laptop (GROQ_API_KEY in .env) runs every request in
// evals/connector.jsonl (and step 38's evals/intents.jsonl) through the model with the tools our real MCP server lists (made-up company), and checks
// by code: which tool was chosen (or none), its arguments, whether that tool opens a screen, and whether it asks
// the person for a confirmation. A live run with no failed calls records the answers in evals/recorded/connector.json
// and writes a dated report in evals/reports/. CI replays the recording (no key) and fails below the target.
// Default kept from step 21: Groq, free, instead of the Claude API's MCP connector (founder to confirm, decision 1).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildMcpServer } from "../src/mcp/server.ts";
import { createDoor } from "../src/dsor/door.ts";
import { createFakeUdhaarPort } from "../src/dsor/fake.ts";
import { createMemoryAuthority } from "../src/dsor/authority.ts";
import { scoreCase, type Answer, type ConnectorCase } from "../src/evals/connector-score.ts";

const MODEL = process.env.MODEL_ID ?? "openai/gpt-oss-120b";
const TARGET = Number(process.env.CONNECTOR_TARGET ?? 0.9); // the founder's release gate (decision 2; 90% suggested)
const ctx = { companyId: "eval-shop", userId: "eval-owner" };
const door = createDoor({ port: createFakeUdhaarPort(), authority: createMemoryAuthority({ [ctx.companyId]: { [ctx.userId]: "owner" } }) });
const server = buildMcpServer({ door, tenant: { ctx, role: "owner" } });
const client = new Client({ name: "connector-eval", version: "1" });
const [ct, st] = InMemoryTransport.createLinkedPair();
await server.connect(st);
await client.connect(ct);
const { tools } = await client.listTools();
const visible = tools.filter((t) => !((t._meta as any)?.ui?.visibility ?? ["model"]).every((v: string) => v === "app"));
const screens = new Set(tools.filter((t) => (t._meta as any)?.ui?.resourceUri).map((t) => t.name));
const fnTools = visible.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.inputSchema } }));
const toolsHash = createHash("sha256").update(JSON.stringify(fnTools)).digest("hex").slice(0, 16);

const load = (f: string): ConnectorCase[] => readFileSync(new URL(`../evals/${f}`, import.meta.url), "utf8").trim().split("\n").map((l) => JSON.parse(l));
// Step 38: the dashboard intents (ids from 101) run in the same eval, with the same tools and target.
const cases: ConnectorCase[] = [...load("connector.jsonl"), ...load("intents.jsonl")];
const RECORDED = new URL("../evals/recorded/connector.json", import.meta.url);
const replay = process.argv.includes("--replay") || !process.env.GROQ_API_KEY;
const answers: Record<string, Answer> = {};

if (replay) {
  if (!existsSync(RECORDED)) { console.log("No recorded answers yet: run `npm run connector-eval` once on the laptop with GROQ_API_KEY in .env."); process.exit(1); }
  const rec = JSON.parse(readFileSync(RECORDED, "utf8"));
  if (rec.toolsHash !== toolsHash) { console.log(`The tool list changed since the recording (${rec.toolsHash} -> ${toolsHash}). Re-record on the laptop.`); process.exit(1); }
  for (const c of cases) {
    if (!rec.answers[c.id]) { console.log(`#${c.id} has no recorded answer: re-record.`); process.exit(1); }
    answers[c.id] = rec.answers[c.id];
  }
  console.log(`Replaying answers recorded ${rec.at} with ${rec.model}`);
} else {
  let failed = 0;
  // Groq's free plan limits requests AND tokens a minute; our tool list is long, so the token limit is hit first
  // (17 Dec 2026: 51 of 61 calls got 429). Answers are kept in a partial file as they come, so a rerun resumes;
  // a 429 waits for Groq's retry-after (or 30 s) and tries again, up to 6 times.
  const PARTIAL = new URL("../evals/recorded/connector.partial.json", import.meta.url);
  const partial: Record<string, Answer> = existsSync(PARTIAL) && JSON.parse(readFileSync(PARTIAL, "utf8")).toolsHash === toolsHash ? JSON.parse(readFileSync(PARTIAL, "utf8")).answers : {};
  mkdirSync(new URL("../evals/recorded/", import.meta.url), { recursive: true });
  const ask = (c: ConnectorCase) => fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, temperature: 0, tools: fnTools, messages: [
        { role: "system", content: "You help a small shop owner with their udhaar book. Use a tool only when it fits." },
        { role: "user", content: c.request },
      ] }),
    }).catch((e) => ({ ok: false, status: String(e?.cause?.code ?? e), headers: new Headers() }) as any);
  let n = 0;
  for (const c of cases) {
    n++;
    if (partial[c.id]) { answers[c.id] = partial[c.id]; continue; }
    let r = await ask(c);
    for (let tries = 0; r.status === 429 && tries < 6; tries++) {
      const wait = Math.min(90, Math.max(5, Number(r.headers.get("retry-after")) || 30));
      console.log(`  #${c.id}: Groq says wait (429), waiting ${wait} s...`);
      await new Promise((res) => setTimeout(res, wait * 1000));
      r = await ask(c);
    }
    if (r.status === 400) {
      // Groq answers 400 "tool_use_failed" when the model itself wrote a broken tool call. That is the
      // model's answer, not a network failure: record it as a miss so the score stays honest.
      const body = await r.text().catch(() => "");
      if (/tool_use_failed|failed_generation/.test(body)) {
        console.log(`  #${c.id}: the model wrote a broken tool call (400 tool_use_failed), counted as a miss`);
        answers[c.id] = { tool: "invalid_tool_call", args: {} };
        partial[c.id] = answers[c.id];
        writeFileSync(PARTIAL, JSON.stringify({ toolsHash, answers: partial }) + "\n");
        continue;
      }
      console.log(`#${c.id} HTTP 400 ${body.slice(0, 200)}`); failed++; continue;
    }
    if (!r.ok) { console.log(`#${c.id} HTTP ${r.status}`); failed++; continue; }
    const j: any = await r.json();
    const call = j.choices?.[0]?.message?.tool_calls?.[0]?.function;
    let args: Record<string, unknown> = {};
    try { args = call?.arguments ? JSON.parse(call.arguments) : {}; } catch { args = {}; }
    answers[c.id] = { tool: call?.name ?? "none", args };
    partial[c.id] = answers[c.id];
    writeFileSync(PARTIAL, JSON.stringify({ toolsHash, answers: partial }) + "\n");
    if (n % 10 === 0) console.log(`  ... ${n}/${cases.length}`);
    await new Promise((res) => setTimeout(res, Number(process.env.EVAL_GAP_MS ?? 4000))); // free plan: stay under the limits
  }
  if (failed) { console.log(`${failed} calls failed. Answers so far are kept: run it again to finish the rest.`); process.exit(1); }
  writeFileSync(RECORDED, JSON.stringify({ model: MODEL, at: new Date().toISOString(), toolsHash, answers }, null, 2) + "\n");
}

const lines: string[] = [];
let right = 0;
for (const c of cases) {
  const s = scoreCase(c, answers[c.id], { screens });
  if (s.ok) right++;
  lines.push(`| ${c.id} | ${s.ok ? "right" : "**miss**"} | ${answers[c.id].tool} | ${s.reasons.join("; ") || ""} | ${c.request.replace(/\|/g, "/")} |`);
}
const score = right / cases.length;
const day = new Date().toISOString().slice(0, 10);
const report = `# Connector eval, ${day}\n\n${replay ? "Replayed recorded answers" : `Live run with ${MODEL}`}. Score **${right}/${cases.length} (${Math.round(score * 100)}%)**, target ${Math.round(TARGET * 100)}%.\n\n| # | Result | Tool chosen | Why it missed | Request |\n| --- | --- | --- | --- | --- |\n${lines.join("\n")}\n`;
if (!replay) {
  mkdirSync(new URL("../evals/reports/", import.meta.url), { recursive: true });
  writeFileSync(new URL(`../evals/reports/connector-${day}.md`, import.meta.url), report);
  console.log(`Report: evals/reports/connector-${day}.md`);
}
console.log(lines.filter((l) => l.includes("**miss**")).join("\n"));
console.log(`\n${right}/${cases.length} (${Math.round(score * 100)}%), target ${Math.round(TARGET * 100)}%`);
if (score < TARGET) process.exit(1);
