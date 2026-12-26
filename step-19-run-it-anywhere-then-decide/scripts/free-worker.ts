// Step 19 on free accounts: the trial of the bills worker on Cloudflare, with its own database, queue, secrets and sources
// Worker. Made-up data only. You run it; every value it needs is read on your computer and none is ever shown.
//   npm run free:database             the empty database step19_free: the migrations, one bakery, her duties, the model's route
//   npm run free:database -- --fresh  the same, after emptying step19_free (for a second trial)
//   npm run free:secrets              after both deploys: the secrets of both Workers
//   npm run free:check                one real morning: a bill, the same mail twice, a change at the bank, then the stop, timed
// It refuses any database but step19_free on the Neon branch ambient-step-04. The connection is read from step 8's .env (only
// the database's name is changed), the model's keys from step 3's .env.
import { spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { neonTenantDb } from "../src/db/neon.ts";
import type { Query } from "../src/db/types.ts";
import { confirm, requestChange } from "../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../src/duties/nadia.ts";
import { createNeonDutyStore, type DutyStore } from "../src/duties/store.ts";
import { keyName } from "../src/identity/keys.ts";
import { samplePrincipals, savePrincipal, switchEveryoneOff } from "../src/identity/principals.ts";
import { createNeonOutboundLog, type OutboundRow } from "../src/models/outbound-log.ts";
import { createNeonRecords } from "../src/records/index.ts";

const ROOT = new URL("..", import.meta.url), CWD = fileURLToPath(ROOT);
const SHOP = "sunrise-bakery", DATABASE = "step19_free", WORKER = "ambient-step-19-free", SOURCES = "ambient-step-19-sources";
/** The compute of the Neon branch ambient-step-04 (an address, not a secret). */
const NEON_HOST = "ep-lucky-mode-bicnrwdg";
const REPORT = new URL("evals/reports/free-worker.json", ROOT);

/** A reason of our own, safe to print. Any other error is named only by its kind, since its text could hold an address. */
class Stop extends Error {}
const fail = (m: string): never => { throw new Stop(m); };

/** The trial's own database, from a connection to any database on the same compute. The reason never repeats the address. */
export function trialDatabase(address: string | undefined): { ok: true; url: string } | { ok: false; why: string } {
  const no = (why: string) => ({ ok: false as const, why: `DATABASE_URL in step 8's .env ${why}` });
  if (!address) return no("is missing");
  let u: URL;
  try { u = new URL(address); } catch { return no("isn't a connection string"); }
  if (!u.hostname.startsWith(`${NEON_HOST}.`) && !u.hostname.startsWith(`${NEON_HOST}-pooler.`)) return no("isn't on the Neon branch ambient-step-04");
  if (!u.password || u.password.includes("*")) return no("has no password in it: press Show password in Neon before copying");
  u.pathname = `/${DATABASE}`;
  return { ok: true, url: u.toString() };
}

/** The trial's own random-looking values, the same every time on this computer, so no file has to keep them. */
export const derive = (database: string, label: string) => createHmac("sha256", new URL(database).password).update(`step-19-free/${label}`).digest("hex");

export type ModelKeys = { accountId: string; gatewayId: string; gatewayToken: string; workersAiToken: string };
/** Every secret of the two Workers. The doors the trial doesn't use get a value nobody holds, which keeps them shut. */
export function trialSecrets(database: string, k: ModelKeys): { worker: Record<string, string>; sources: Record<string, string> } {
  const own = (label: string) => derive(database, label);
  return {
    sources: { SOURCES_TOKENS: JSON.stringify({ [own("sources-token")]: SHOP }), EVENTS_SIGNING_KEY: own("events") },
    worker: {
      DATABASE_URL: database, EVENTS_SIGNING_KEY: own("events"),
      CLOUDFLARE_ACCOUNT_ID: k.accountId, CLOUDFLARE_GATEWAY_ID: k.gatewayId,
      [keyName(SHOP, "sources")]: own("sources-token"), [keyName(SHOP, "ai-gateway")]: k.gatewayToken, [keyName(SHOP, "workers-ai")]: k.workersAiToken,
      BETTER_AUTH_SECRET: own("auth"), APPROVAL_LINK_SECRET: own("links"), MCP_SEAL_KEY: own("seal"),
      WALLET_WEBHOOK_SECRET: own("wallet"), WHATSAPP_APP_SECRET: own("whatsapp"), WHATSAPP_VERIFY_TOKEN: own("whatsapp-verify"),
    },
  };
}

/** What scripts/providers.ts is asked to write, as RUN-IT.md says: only that script may set a provider or a route. */
const BOTH = "groq-gateway:openai/gpt-oss-120b,workers-ai:@cf/openai/gpt-oss-120b";
export const PROVIDER_COMMANDS = [["--seed", "--yes"], ...["classify-events", "watch-bills"].map((duty) => ["--company", SHOP, "--route", duty, "--to", BOTH, "--yes"])];

/** The two made-up bakeries' workers, as step 10's seed writes them, and Nadia's duties. Only her bakery is served (TENANT_CLOCKS). */
export async function seedTrial(q: Query, duties: DutyStore): Promise<void> {
  const others = (await q(`SELECT (SELECT count(*) FROM organization)::int + (SELECT count(*) FROM "user")::int + (SELECT count(*) FROM worker_principals WHERE org_id <> ALL($1))::int AS n`, [samplePrincipals().map((p) => p.orgId)])).rows[0].n;
  if (Number(others)) throw new Error("this database already holds another company or a person");
  for (const p of samplePrincipals()) await savePrincipal(q, p);
  for (const d of NADIA_DUTIES) {
    if (await duties.get(SHOP, d.change.duty_id!)) continue;
    const r = await requestChange(duties, NADIA, d.change, d.words);
    if (!r.ok) throw new Error(r.reason);
    if (d.activateNow) await confirm(duties, NADIA, r.dutyId, r.version, "haan");
  }
}

/** One line for a model request. A provider's own error text is cut short and never carries a long value. */
export const requestLine = (r: OutboundRow) => `${r.duty}: ${r.provider} ${r.modelId}, ${r.status}, ${r.tokensIn} in and ${r.tokensOut} out${r.finishedAt ? `, ${((Date.parse(r.finishedAt) - Date.parse(r.sentAt)) / 1000).toFixed(1)} s` : ""}${r.error ? ` (${r.error.replace(/[A-Za-z0-9_-]{24,}/g, "...").slice(0, 160)})` : ""}`;

// ---------- the three commands ----------
const envOf = (folder: string) => { const f = new URL(`../${folder}/.env`, ROOT); return existsSync(f) ? parseEnv(readFileSync(f, "utf8")) : fail(`stopped: there is no .env in ${folder}`); };
function database(): string {
  const d = trialDatabase(envOf("step-08-the-inbox-in-the-chat").DATABASE_URL);
  return d.ok ? d.url : fail(`stopped: ${d.why}. Nothing was changed.`);
}
function modelKeys(): ModelKeys {
  const e = envOf("step-03-two-providers");
  const need = (n: string) => e[n] || fail(`stopped: ${n} is missing from step 3's .env. Nothing was set.`);
  return { accountId: need("CLOUDFLARE_ACCOUNT_ID"), gatewayId: need("CLOUDFLARE_GATEWAY_ID"), gatewayToken: need("CLOUDFLARE_GATEWAY_TOKEN"), workersAiToken: need("CLOUDFLARE_WORKERS_AI_TOKEN") };
}
/** The addresses in the trial's own config. */
export function trialConfig(text: string): { url: string; sources: string; day: string } {
  const of = (key: string) => new RegExp(`"${key}":\\s*"([^"]+)"`).exec(text)?.[1] ?? "";
  const c = { url: of("BETTER_AUTH_URL"), sources: of("SOURCES_URL"), day: of("MADE_UP_DAY") };
  if (of("name") !== WORKER || !c.url.startsWith(`https://${WORKER}.`) || !c.sources.startsWith(`https://${SOURCES}.`)) throw new Stop(`stopped: wrangler.free.jsonc isn't the one for ${WORKER}`);
  return c;
}
function putSecrets(config: string, values: Record<string, string>, quiet = false) {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL("node_modules/wrangler/bin/wrangler.js", ROOT)), "secret", "bulk", "--config", config], { cwd: CWD, input: JSON.stringify(values), stdio: ["pipe", quiet ? "ignore" : "inherit", "inherit"] });
  if (r.status !== 0) fail(`the secrets of ${config} were not set. Is that Worker deployed?`);
}

async function setUp() {
  const url = database(), db = neonTenantDb(url);
  const q: Query = (t, v) => db.pool.query(t, v as unknown[]) as never;
  try {
    if ((await q(`SELECT current_database() AS d`)).rows[0].d !== DATABASE) fail("stopped: this isn't the trial's database");
    if (process.argv.includes("--fresh")) {
      await q(`DROP SCHEMA public CASCADE`);
      await q(`CREATE SCHEMA public`);
      await q(`GRANT USAGE ON SCHEMA public TO PUBLIC`); // as a new database has it
      console.log(`${DATABASE} was emptied.`);
    }
    const run = (script: string, args: string[] = []) => {
      const r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", script, ...args], { cwd: CWD, stdio: "inherit", env: { ...process.env, DATABASE_URL: url } });
      if (r.status !== 0) fail(`stopped at ${script}`);
    };
    run("scripts/migrate.ts");
    await seedTrial(q, createNeonDutyStore(db));
    for (const args of PROVIDER_COMMANDS) run("scripts/providers.ts", args);
    console.log(`\nReady: ${DATABASE} has ${SHOP}, her duties, and the model's route.`);
  } finally { await db.end(); }
}

function secrets() {
  trialConfig(readFileSync(new URL("wrangler.free.jsonc", ROOT), "utf8"));
  const s = trialSecrets(database(), modelKeys());
  putSecrets("sources/wrangler.jsonc", s.sources);
  putSecrets("wrangler.free.jsonc", s.worker);
  console.log(`\nDone: ${SOURCES} has ${Object.keys(s.sources).length} secrets, ${WORKER} has ${Object.keys(s.worker).length}.`);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function check() {
  const { url, sources, day } = trialConfig(readFileSync(new URL("wrangler.free.jsonc", ROOT), "utf8"));
  const address = database(), db = neonTenantDb(address), records = createNeonRecords(db), log = createNeonOutboundLog(db);
  const token = derive(address, "sources-token"), began = new Date().toISOString();
  const results: { ok: boolean; what: string }[] = [];
  const say = (ok: boolean, what: string) => { results.push({ ok, what }); console.log(`${ok ? "PASS" : "FAIL"} ${what}`); return ok; };
  const done = async () => (await log.list(SHOP)).filter((r) => r.status !== "sent");
  const version = async () => /Version ([^.]+)\./.exec(await (await fetch(`${url}/status`)).text())?.[1];
  /** Puts the worker's clock at a time of the made-up day, and waits until the version that has it answers. */
  const clock = async (time: string) => {
    const before = await version();
    putSecrets("wrangler.free.jsonc", { MADE_UP_CLOCK: JSON.stringify({ real: new Date().toISOString(), shown: `${day}T${time}:00+05:00` }) }, true);
    for (let i = 0; i < 30 && (await version()) === before; i++) await sleep(1000);
    await sleep(5000); // the queue's own copy of the Worker changes a moment later
    console.log(`     the worker's clock is at ${time} on ${day}`);
  };
  const send = async (from: string, to: string) => {
    const r = await fetch(`${sources.replace(/\/mcp$/, "/replay")}?${new URLSearchParams({ from: `${day}T${from}:00+05:00`, to: `${day}T${to}:00+05:00` })}`, { method: "POST", headers: { authorization: `Bearer ${token}` } });
    if (r.status !== 200) fail(`the sources Worker didn't put the mail on the queue (${r.status}). Were the secrets set and the queue made?`);
    return ((await r.json()) as { sent: number }).sent;
  };
  /** Asks the database every second until something is there, for at most `seconds`. */
  const until = async <T>(seconds: number, look: () => Promise<T | undefined>): Promise<{ value?: T; seconds: number }> => {
    const t = Date.now();
    for (;;) {
      const value = await look();
      if (value !== undefined || Date.now() - t > seconds * 1000) return { value, seconds: (Date.now() - t) / 1000 };
      await sleep(1000);
    }
  };
  /** Every trial stays on record, also one that failed. */
  const save = async (stopSeconds?: number) => {
    const old = existsSync(REPORT) ? (JSON.parse(readFileSync(REPORT, "utf8")) as unknown[]) : [], open = await records.openTasks(SHOP);
    const requests = (await done()).map((r) => ({ duty: r.duty, provider: r.provider, model: r.modelId, status: r.status, tokensIn: r.tokensIn, tokensOut: r.tokensOut }));
    const revisions = open.length ? (await records.revisions(SHOP, open[0].id)).map((r) => ({ revision: r.revision, options: r.options })) : [];
    writeFileSync(REPORT, `${JSON.stringify([...old, { began, ended: new Date().toISOString(), worker: WORKER, plan: "free accounts on Cloudflare, Neon and Groq", results, ...(stopSeconds === undefined ? {} : { stopSeconds: Number(stopSeconds.toFixed(1)) }), requests, revisions }], null, 2)}\n`);
  };
  const task = (revision: number) => async () => (await records.openTasks(SHOP)).find((t) => t.currentRevision >= revision);
  try {
    const status = await fetch(`${url}/status`);
    say(status.status === 200 && (await status.text()).includes("Database: working"), `the Worker and its database answer (${status.status})`);
    const shut = [await fetch(sources, { method: "POST" }), await fetch(sources.replace(/\/mcp$/, "/replay"), { method: "POST" }), await fetch(`${url}/inbox`, { redirect: "manual" })].map((r) => r.status);
    say(shut.every((s) => s === 401), `the sources, the queue's door and the inbox are closed to a stranger (${shut.join(", ")})`);
    if (results.some((r) => !r.ok)) fail("stopped before any mail was sent");
    if ((await records.openTasks(SHOP)).length || (await log.list(SHOP)).length || (await records.waiting(SHOP)).length) fail("this trial has run already. For another one: npm run free:database -- --fresh, then npm run free:check");

    await clock("08:00");
    await send("08:00", "08:01");
    console.log("     Metro Flour's mail is on the queue; a real model reads it now (up to 5 minutes)");
    const first = await until(300, async () => (await task(1)()) ?? ((await records.briefItems(SHOP)).length || (await records.waiting(SHOP)).length ? "kept" as const : undefined));
    for (const r of await done()) console.log(`     ${requestLine(r)}`);
    const t = first.value === "kept" ? undefined : first.value;
    if (!say(!!t, t ? `the bill is in her inbox after ${first.seconds.toFixed(0)} s: ${t.title}` : first.value ? "no model gave an answer it could use, so the mail is kept for later and no task was made up" : "nothing happened to the mail in 5 minutes")) {
      for (const w of await records.waiting(SHOP)) console.log(`     it waits: ${w.why.slice(0, 200)}`);
      await save();
      fail(first.value ? "stopped here. When the model has room again: npm run free:database -- --fresh, then npm run free:check" : `stopped here. To see why: npx wrangler tail ${WORKER}`);
    }
    const r1 = (await records.revisions(SHOP, t!.id)).at(-1)!;
    say(r1.options.length > 0, `code checked and kept ${r1.options.length} option(s)`);

    const asked = (await done()).length;
    await send("08:00", "08:01");
    await sleep(20_000);
    say((await log.list(SHOP)).length === asked && (await records.openTasks(SHOP)).length === 1, "the same mail a second time made no second task and asked no model");

    await clock("08:30");
    await send("08:30", "08:31");
    const second = await until(300, task(2));
    for (const r of (await done()).slice(asked)) console.log(`     ${requestLine(r)}`);
    say(!!second.value, second.value ? `the oven repair changed the same task after ${second.seconds.toFixed(0)} s: revision ${second.value.currentRevision}` : "the oven repair didn't change the task in 5 minutes");

    const before = (await log.list(SHOP)).length, stopAt = Date.now();
    const off = await switchEveryoneOff((x, v) => db.pool.query(x, v as unknown[]) as never);
    const sent = await send("08:01", "08:02");
    const held = await until(120, async () => { const n = (await records.waiting(SHOP)).length; return n > 0 ? n : undefined; });
    const stopped = (Date.now() - stopAt) / 1000;
    await sleep(15_000);
    say(held.value !== undefined && (await log.list(SHOP)).length === before, `the stop: ${off.shops.join(", ")} off, and ${stopped.toFixed(1)} s later the deployed worker held new mail instead of working on it (${sent} sent, no model asked)`);
    say(stopped < 300, "that is inside the five minutes PILOT.md asks for");
    await save(stopped);
    console.log(`\nWritten to evals/reports/free-worker.json. The worker stays off: it does nothing more until someone switches it on.`);
    const bad = results.filter((r) => !r.ok).length;
    if (bad) fail(`${bad} check(s) failed`);
    console.log("Every check passed.");
  } finally { await db.end(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const commands: Record<string, () => unknown> = { database: setUp, secrets, check };
  try {
    await (commands[process.argv[2] ?? ""] ?? (() => fail("use: npm run free:database, free:secrets or free:check")))();
  } catch (e) {
    console.error(e instanceof Stop ? e.message : `stopped by an unexpected error (${e instanceof Error ? e.name : "unknown"}); no value is shown here`);
    process.exitCode = 1;
  }
}
