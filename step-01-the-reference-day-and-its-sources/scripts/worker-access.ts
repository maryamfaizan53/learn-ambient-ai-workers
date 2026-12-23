// The deployed step 1 worker's secrets, set and checked without any value ever being shown.
//   npm run worker:secrets -- <worker url>   reads DATABASE_URL and GROQ_API_KEY from .env, makes the rest at random, and
//                                            gives them all to the Worker named in wrangler.jsonc
//   npm run worker:check -- <worker url>     asks the deployed Worker: does it and its database answer, and is every
//                                            door shut to someone who isn't signed in
// It refuses any Worker but ambient-step-01-worker and any database but the Neon branch ambient-step-01.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Pool } from "@neondatabase/serverless";

const ROOT = new URL("..", import.meta.url);
const WORKER = "ambient-step-01-worker";
/** The compute of the Neon branch ambient-step-01 (an address, not a secret). */
const NEON_HOST = "ep-old-queen-bivfj4cv";
const [command, address] = process.argv.slice(2);
const fail = (m: string): never => {
  console.error(m);
  process.exit(1);
};

function workerUrl(): string {
  let u: URL | undefined;
  try { u = new URL(address ?? ""); } catch { /* said below */ }
  if (!u || u.protocol !== "https:" || !u.hostname.startsWith(`${WORKER}.`)) return fail(`give the Worker's address: https://${WORKER}.<your-subdomain>.workers.dev`);
  return u.origin;
}

async function secrets() {
  const url = workerUrl();
  const name = /^\s*"name":\s*"([^"]+)"/m.exec(readFileSync(new URL("wrangler.jsonc", ROOT), "utf8"))?.[1];
  if (name !== WORKER) fail(`stopped: wrangler.jsonc names "${name}", not ${WORKER}`);
  const db = process.env.DATABASE_URL ?? fail("DATABASE_URL is missing from .env");
  const groq = process.env.GROQ_API_KEY ?? fail("GROQ_API_KEY is missing from .env");
  let host = "";
  try { host = new URL(db).hostname; } catch { fail("DATABASE_URL in .env isn't a connection string"); }
  if (!host.startsWith(`${NEON_HOST}.`) && !host.startsWith(`${NEON_HOST}-`)) fail("stopped: DATABASE_URL in .env isn't the Neon branch ambient-step-01. Copy that branch's connection string and try again.");
  const pool = new Pool({ connectionString: db });
  try {
    await pool.query("SELECT 1");
  } catch {
    fail("stopped: the database refused DATABASE_URL (a wrong or incomplete password?). Nothing was set.");
  } finally {
    await pool.end();
  }
  const random = () => randomBytes(32).toString("hex");
  const values = {
    DATABASE_URL: db,
    GROQ_API_KEY: groq,
    BETTER_AUTH_URL: url,
    BETTER_AUTH_SECRET: random(),
    APPROVAL_LINK_SECRET: random(),
    MCP_SEAL_KEY: random(),
    // Not connected in this step. A random value nobody holds keeps these two doors shut.
    WALLET_WEBHOOK_SECRET: random(),
    WHATSAPP_APP_SECRET: random(),
  };
  const wrangler = fileURLToPath(new URL("node_modules/wrangler/bin/wrangler.js", ROOT));
  const r = spawnSync(process.execPath, [wrangler, "secret", "bulk", "--config", "wrangler.jsonc", "--env="], {
    cwd: fileURLToPath(ROOT),
    input: JSON.stringify(values),
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (r.status !== 0) fail("the secrets were not set. Is the Worker deployed?");
  console.log(`\nDone: ${WORKER} has ${Object.keys(values).length} secrets: ${Object.keys(values).join(", ")}.`);
}

async function check() {
  const url = workerUrl();
  let bad = 0;
  const say = (ok: boolean, what: string) => {
    if (!ok) bad++;
    console.log(`${ok ? "PASS" : "FAIL"} ${what}`);
  };
  const status = await fetch(`${url}/status`);
  const page = await status.text();
  say(status.status === 200 && page.includes("Database: working"), `the Worker and its database answer (${status.status})`);
  const code = async (path: string, init?: RequestInit) => (await fetch(url + path, { redirect: "manual", ...init })).status;
  const post = { method: "POST", headers: { "content-type": "application/json" }, body: "{}" };
  for (const [what, got, want] of [
    ["the books, not signed in", await code("/api/v1/balances"), 401],
    ["the MCP connector, not signed in", await code("/mcp", post), 401],
    ["a WhatsApp message with no signature", await code("/webhook/whatsapp", post), 401],
    ["a wallet payment with no signature", await code("/webhook/wallet", post), 401],
    ["the founder's admin page", await code("/admin/weekly-brief"), 404],
  ] as const) say(got === want, `${what}: refused (${got})`);
  if (bad) fail(`${bad} check(s) failed`);
}

if (command === "secrets") secrets().catch(() => fail("stopped by an unexpected error; no value is shown here"));
else if (command === "check") check().catch((e) => fail(e instanceof Error ? e.message : String(e)));
else fail("use: npm run worker:secrets -- <worker url>, or npm run worker:check -- <worker url>");
