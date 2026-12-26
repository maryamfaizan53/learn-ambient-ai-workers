// The free trial (wrangler.free.jsonc), tried here before it is deployed: the deployed worker's own queue and Cron code and
// the real sources Worker, joined by a stand-in network. The database is Postgres in memory and the model's answers are
// written here, so this proves the wiring, the clock and the stop. It says nothing about a provider or about Cloudflare.
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { TenantDb } from "../../src/db/types.ts";
import type { Envelope } from "../../src/triggers/envelope.ts";

let db: TenantDb;
vi.mock("../../src/db/neon.ts", () => ({ neonTenantDb: () => ({ withTenant: db.withTenant, end: async () => {}, pool: undefined }) }));

import sources from "../../sources/src/index.ts";
import { derive, PROVIDER_COMMANDS, requestLine, seedTrial, trialConfig, trialDatabase, trialSecrets } from "../../scripts/free-worker.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { switchEveryoneOff } from "../../src/identity/principals.ts";
import { correctionsFor, endedFor } from "../../src/memory/corrections.ts";
import { createNeonCorrectionStore } from "../../src/memory/store.ts";
import { createNeonOutboundLog } from "../../src/models/outbound-log.ts";
import { createNeonRecords } from "../../src/records/index.ts";
import { setRoute } from "../../src/switch/routes.ts";
import { sampleProviders, saveProviders } from "../../src/switch/seed.ts";
import { clockOf } from "../../src/triggers/made-up-day.ts";
import { queue, tick, type ReadCorrections } from "../../src/triggers/worker-entry.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { standIn } from "../replay/stand-in.ts";
import { bundledWorker } from "./bundled.ts";

const config = readFileSync(new URL("../../wrangler.free.jsonc", import.meta.url), "utf8");
const SHOP = "sunrise-bakery";
const address = (host: string, name: string, password = "made-up") => `postgresql://owner:${password}@${host}.c-5.ap-southeast-1.aws.neon.tech/${name}?sslmode=require`;
const DATABASE = address("ep-lucky-mode-bicnrwdg-pooler", "step19_free");
const KEYS = { accountId: "account", gatewayId: "gateway", gatewayToken: "gateway-token", workersAiToken: "ai-token" };
const secrets = trialSecrets(DATABASE, KEYS);
const vars = JSON.parse(/"vars": (\{[\s\S]*?\n  \})/.exec(config)![1].replace(/ \/\/.*$/gm, "")) as Record<string, string>;
const corrections: ReadCorrections = (d, duties, tenant, duty) => correctionsFor(createNeonCorrectionStore(d), duties, tenant, duty);

let asked: string[], held: { body: unknown; attempts: number }[], providerDown: boolean;
const env = (time: string) => ({ ...vars, ...secrets.worker, MADE_UP_CLOCK: JSON.stringify({ real: new Date().toISOString(), shown: `2027-03-03T${time}:00+05:00` }) }) as never;

/** The sources Worker's own code, with a queue that keeps what it is given. */
const sourcesEnv = () => ({ ...secrets.sources, EVENTS: { sendBatch: async (ms: { body: Envelope }[]) => { for (const m of ms) held.push({ body: structuredClone(m.body), attempts: 1 }); } } }) as never;
/** A streamed answer in the provider's own format. */
const answer = (text: string) => new Response([{ choices: [{ index: 0, delta: { role: "assistant", content: text }, finish_reason: null }] }, { choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 700, completion_tokens: 150, total_tokens: 850 } }]
  .map((c) => `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "openai/gpt-oss-120b", ...c })}\n\n`).join("") + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });

type Batch = Parameters<typeof queue>[0];
let run: { queue(batch: Batch, env: never): Promise<unknown>; wake(env: never): Promise<unknown> };
const fromSource: typeof run = {
  queue: (batch, e) => queue(batch, e, corrections),
  wake: (e) => tick(Date.now(), e, corrections, (d, duties, tenant, duty) => endedFor(createNeonCorrectionStore(d), duties, tenant, duty)),
};
const fromBundle = async (): Promise<typeof run> => {
  const w = await bundledWorker(() => db), ctx = { waitUntil() {} };
  return { queue: (batch, e) => w.queue(batch as never, e, ctx), wake: (e) => w.scheduled({ cron: "*/15 * * * *", scheduledTime: Date.now() }, e, ctx) };
};

describe.each([["file by file", async () => fromSource], ["joined into one file, as deployed", fromBundle]] as const)("over the stand-in network, %s", (_name, worker) => {
beforeAll(async () => { run = await worker(); });
beforeEach(async () => {
  const pg = await pgliteTenantDb({ empty: true });
  db = pg;
  asked = []; held = []; providerDown = false;
  const q = (t: string, v?: unknown[]) => pg.raw.query(t, v as unknown[]) as never, at = "2027-03-01T09:00:00+05:00";
  await seedTrial(q, createNeonDutyStore(pg));
  // What scripts/providers.ts does with the commands the helper gives it.
  for (const p of sampleProviders()) await saveProviders(q, p, at);
  for (const c of PROVIDER_COMMANDS.slice(1)) await setRoute(q, c[1], c[3], c[5].split(",").map((x) => ({ provider: x.slice(0, x.indexOf(":")), modelId: x.slice(x.indexOf(":") + 1) })), at);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const req = new Request(input, init), host = new URL(req.url).host;
    if (host.startsWith("ambient-step-19-sources.")) { req.headers.set("host", host); return sources.fetch(req, sourcesEnv()); } // a real network adds the host
    if (host !== "gateway.ai.cloudflare.com" && host !== "api.cloudflare.com") throw new Error(`nothing here may call ${host}`);
    asked.push(host);
    if (providerDown) return new Response("{}", { status: 503 });
    const body = (await req.json()) as { messages: { role: string; content: string | { text?: string }[] }[] };
    const text = (role: string) => body.messages.filter((m) => m.role === role).map((m) => (typeof m.content === "string" ? m.content : m.content.map((c) => c.text ?? "").join(""))).join("\n");
    const system = text("system") + text("developer"), user = text("user"), model = standIn();
    const r = await (/You sort a small business owner's/.test(system) ? model.classify(system, user) : model.propose(system, user));
    return answer(JSON.stringify((r as { value: unknown }).value));
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** What free:check does: the mail of a window goes on the queue through the sources Worker's own door. */
async function send(from: string, to: string) {
  const r = await fetch(`${vars.SOURCES_URL.replace(/\/mcp$/, "/replay")}?${new URLSearchParams({ from: `2027-03-03T${from}:00+05:00`, to: `2027-03-03T${to}:00+05:00` })}`, { method: "POST", headers: { authorization: `Bearer ${derive(DATABASE, "sources-token")}` } });
  return r.status === 200 ? ((await r.json()) as { sent: number }).sent : r.status;
}
/** Cloudflare hands the worker what waits on the queue, once. */
async function deliver(time: string) {
  const back: typeof held = [], batch = held;
  held = [];
  await run.queue({ messages: batch.map((m, i) => ({ id: `m${i}`, body: m.body, attempts: m.attempts, ack() {}, retry() { back.push({ body: m.body, attempts: m.attempts + 1 }); } })) } as Batch, env(time));
  held.push(...back);
}
const wake = (time: string) => run.wake(env(time));

it("the morning: the bill reaches her inbox, a copy does nothing, the oven repair changes it, and the stop holds", async () => {
  const records = createNeonRecords(db);
  expect(await send("08:00", "08:01")).toBe(1);
  await deliver("08:00");
  const [task] = await records.openTasks(SHOP);
  expect(task.currentRevision).toBe(1);
  expect(task.title).toMatch(/Metro Flour/);
  const first = asked.length;
  expect(first).toBeGreaterThan(0);
  expect((await createNeonOutboundLog(db).list(SHOP)).every((r) => r.status === "ok" && r.provider === "groq-gateway")).toBe(true);

  await send("08:00", "08:01");
  await deliver("08:01");
  expect(asked.length).toBe(first);
  expect((await records.openTasks(SHOP)).length).toBe(1);

  expect(await send("08:30", "08:31")).toBe(1);
  await deliver("08:30");
  expect((await records.openTasks(SHOP))[0].currentRevision).toBe(2);
  expect(held).toEqual([]);
  expect(asked.length).toBe(3); // the bill is sorted and worked out, the bank row only worked out: the free limits need room for this

  const before = asked.length;
  await switchEveryoneOff((t, v) => (db as Awaited<ReturnType<typeof pgliteTenantDb>>).raw.query(t, v as unknown[]) as never);
  const sent = await send("08:01", "08:02");
  expect(sent).toBeGreaterThan(1);
  await deliver("08:31");
  await wake("08:45");
  expect(asked.length).toBe(before);
  expect((await records.waiting(SHOP)).length).toBeGreaterThan(0);
  expect((await records.openTasks(SHOP)).length).toBe(1);
});

it("no provider answers: no task is made up, both were asked, and the mail is kept for her morning brief", async () => {
  const records = createNeonRecords(db);
  providerDown = true;
  await send("08:00", "08:01");
  await deliver("08:00");
  expect(await records.openTasks(SHOP)).toEqual([]);
  expect(asked).toEqual(["gateway.ai.cloudflare.com", "api.cloudflare.com"]);
  expect((await records.briefItems(SHOP)).map((x) => x.summary)).toEqual([expect.stringMatching(/Metro Flour/)]);
});

it("without its key, the sources Worker's queue door stays shut", async () => {
  const r = await fetch(vars.SOURCES_URL.replace(/\/mcp$/, "/replay"), { method: "POST" });
  expect(r.status).toBe(401);
});
});

it("only the free config moves the clock, and a made-up day without a clock is an error", () => {
  expect(clockOf({}, () => 5)()).toBe(5);
  expect(clockOf({ MADE_UP_CLOCK: "{}" }, () => 5)()).toBe(5);
  expect(() => clockOf({ MADE_UP_DAY: "2027-03-03" })).toThrow(/no clock/);
  const shown = JSON.stringify({ real: "2026-12-26T15:00:00.000Z", shown: "2027-03-03T08:00:00+05:00" });
  expect(() => clockOf({ MADE_UP_DAY: "2027-03-04", MADE_UP_CLOCK: shown })).toThrow(/made-up day/);
  const t = clockOf({ MADE_UP_DAY: "2027-03-03", MADE_UP_CLOCK: shown }, () => Date.parse("2026-12-26T15:02:00.000Z"));
  expect(new Date(t()).toISOString()).toBe("2027-03-03T03:02:00.000Z");
  for (const f of ["../../wrangler.jsonc", "../../sources/wrangler.jsonc"]) expect(readFileSync(new URL(f, import.meta.url), "utf8")).not.toContain("MADE_UP");
});

it("the free config needs no paid plan, no domain, and opens no sign-up", () => {
  const code = config.replace(/^\s*\/\/.*$/gm, "");
  for (const paid of ["containers", "r2_buckets", "send_email", "\"browser\"", "COMPUTER", "SIGNUP_ALLOWLIST"]) expect(code).not.toContain(paid);
  expect(trialConfig(config)).toEqual({ url: vars.BETTER_AUTH_URL, sources: vars.SOURCES_URL, day: "2027-03-03" });
  expect(() => trialConfig(readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8"))).toThrow(/isn't the one/);
  const queues = (f: string) => [...readFileSync(new URL(f, import.meta.url), "utf8").matchAll(/"queue": "([^"]+)"/g)].map((m) => m[1]);
  expect(new Set([...queues("../../wrangler.free.jsonc"), ...queues("../../sources/wrangler.jsonc")])).toEqual(new Set(["ambient-step-19-events"]));
});

it("the helper goes only to the trial's database, and never repeats an address", () => {
  for (const name of ["inbox_demo", "ledger_desk", "step19_free"]) {
    const d = trialDatabase(address("ep-lucky-mode-bicnrwdg", name));
    expect(d.ok && new URL(d.url).pathname).toBe("/step19_free");
  }
  for (const bad of [undefined, "", "not an address", address("ep-other-one", "step19_free"), address("ep-lucky-mode-bicnrwdgx", "x"), address("ep-lucky-mode-bicnrwdg", "x", "****")]) {
    const d = trialDatabase(bad);
    expect(d.ok, String(bad)).toBe(false);
    expect(JSON.stringify(d)).not.toContain("made-up");
  }
});

it("both Workers get the same signing key, the token opens one bakery, and an error line shows no long value", () => {
  expect(secrets.worker.EVENTS_SIGNING_KEY).toBe(secrets.sources.EVENTS_SIGNING_KEY);
  expect(secrets.worker.EVENTS_SIGNING_KEY).toMatch(/^[0-9a-f]{64}$/);
  expect(Object.values(JSON.parse(secrets.sources.SOURCES_TOKENS))).toEqual([SHOP]);
  expect(new Set(Object.values(secrets.worker)).size).toBe(Object.keys(secrets.worker).length);
  expect(Object.keys(secrets.worker).filter((k) => k.endsWith("__ACTIONS"))).toEqual([]);
  const line = requestLine({ id: "1", companyId: SHOP, duty: "watch-bills", provider: "groq-gateway", modelId: "m", status: "error", tokensIn: 0, tokensOut: 0, costUsd: 0, error: `bad key ${"a".repeat(40)}`, sentAt: "2026-12-26T15:00:00Z", finishedAt: "2026-12-26T15:00:02Z" });
  expect(line).toContain("2.0 s (bad key ...)");
});
