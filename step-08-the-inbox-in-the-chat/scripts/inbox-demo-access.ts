// The demo inbox for the two screenshots: its database, its secrets and a check, without any value ever being shown.
//   npm run demo:database   on the empty database inbox_demo: the migrations, then the made-up bakery (asks for an email and a new password)
//   npm run demo:secrets    after the deploy: DATABASE_URL from this folder's .env, SOURCES_TOKEN from step 1's .env, the rest at random
//   npm run demo:check      the deployed Worker: closed to strangers, and the demo account sees the Metro Flour bill
// It refuses any Worker but ambient-step-08-inbox-demo and any database but inbox_demo on the Neon branch ambient-step-04.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { connectSources } from "../src/sources/client.ts";

const ROOT = new URL("..", import.meta.url);
const WORKER = "ambient-step-08-inbox-demo";
const DATABASE = "inbox_demo";
/** The compute of the Neon branch ambient-step-04 (an address, not a secret). */
const NEON_HOST = "ep-lucky-mode-bicnrwdg";

/** Why this isn't the demo's own database, or undefined when it is. Never repeats the address: it holds a password. */
export function wrongDatabase(address: string | undefined): string | undefined {
  if (!address) return "DATABASE_URL is missing from this folder's .env";
  let u: URL;
  try { u = new URL(address); } catch { return "DATABASE_URL in .env isn't a connection string"; }
  if (!u.hostname.startsWith(`${NEON_HOST}.`) && !u.hostname.startsWith(`${NEON_HOST}-`)) return "DATABASE_URL in .env isn't on the Neon branch ambient-step-04";
  if (u.pathname !== `/${DATABASE}`) return `DATABASE_URL in .env isn't the database ${DATABASE}`;
  if (!u.password || u.password.includes("*")) return "DATABASE_URL in .env has no password in it: press Show password in Neon before copying";
  return undefined;
}

/** The demo Worker's name and address, from its own config. */
export function demoConfig(text: string): { name?: string; url?: string; sources?: string } {
  const of = (key: string) => new RegExp(`^\\s*"${key}":\\s*"([^"]+)"`, "m").exec(text)?.[1];
  return { name: of("name"), url: of("BETTER_AUTH_URL"), sources: of("SOURCES_URL") };
}

/** Every secret the demo Worker gets. The last two doors aren't used: a random value nobody holds keeps them shut. */
export function demoSecrets(database: string, sourcesToken: string): Record<string, string> {
  const random = () => randomBytes(32).toString("hex");
  return {
    DATABASE_URL: database,
    SOURCES_TOKENS_BY_TENANT: JSON.stringify({ "sunrise-bakery": sourcesToken }),
    BETTER_AUTH_SECRET: random(),
    APPROVAL_LINK_SECRET: random(),
    WALLET_WEBHOOK_SECRET: random(),
    WHATSAPP_APP_SECRET: random(),
  };
}

/** A reason of our own, safe to print. Any other error is named only by its kind, since its text could hold an address. */
class Stop extends Error {}
const fail = (m: string): never => { throw new Stop(m); };

function config() {
  const c = demoConfig(readFileSync(new URL("wrangler.demo.jsonc", ROOT), "utf8"));
  if (c.name !== WORKER || !c.url?.startsWith(`https://${WORKER}.`) || !c.sources) return fail(`stopped: wrangler.demo.jsonc isn't the one for ${WORKER}`);
  return { url: c.url, sources: c.sources };
}

function database() {
  const wrong = wrongDatabase(process.env.DATABASE_URL);
  if (wrong) fail(`stopped: ${wrong}. Nothing was changed.`);
  for (const script of ["scripts/migrate.ts", "scripts/seed-inbox-demo.ts"]) {
    const r = spawnSync(process.execPath, ["--experimental-strip-types", script], { cwd: fileURLToPath(ROOT), stdio: "inherit" });
    if (r.status !== 0) fail(`stopped at ${script}`);
  }
}

async function secrets() {
  const { sources } = config();
  const wrong = wrongDatabase(process.env.DATABASE_URL);
  if (wrong) fail(`stopped: ${wrong}. Nothing was set.`);
  const token = process.env.SOURCES_TOKEN ?? fail("stopped: SOURCES_TOKEN is missing from step 1's .env. Run npm run sources:secret in step 1's folder first. Nothing was set.");
  try {
    const c = await connectSources({ url: sources, token });
    const rows = await c.call("mail_search", { as_of: "2027-03-03T08:35:00+05:00" });
    await c.close();
    console.log(`Step 1's sources Worker answers: ${rows.length} messages for sunrise-bakery.`);
  } catch { return fail("stopped: step 1's sources Worker refused the token. Run npm run sources:secret in step 1's folder first. Nothing was set."); }
  const values = demoSecrets(process.env.DATABASE_URL!, token);
  const wrangler = fileURLToPath(new URL("node_modules/wrangler/bin/wrangler.js", ROOT));
  const r = spawnSync(process.execPath, [wrangler, "secret", "bulk", "--config", "wrangler.demo.jsonc"], { cwd: fileURLToPath(ROOT), input: JSON.stringify(values), stdio: ["pipe", "inherit", "inherit"] });
  if (r.status !== 0) fail("the secrets were not set. Is the demo Worker deployed?");
  console.log(`\nDone: ${WORKER} has ${Object.keys(values).length} secrets: ${Object.keys(values).join(", ")}.`);
}

async function check() {
  const { url } = config();
  let bad = 0;
  const say = (ok: boolean, what: string) => { if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"} ${what}`); };
  const status = await fetch(`${url}/status`);
  say(status.status === 200 && (await status.text()).includes("Database: working"), `the Worker and its database answer (${status.status})`);
  const mcp = await fetch(`${url}/mcp`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  say(mcp.status === 401 && (mcp.headers.get("www-authenticate") ?? "").includes("resource_metadata"), `the connector asks a stranger to sign in (${mcp.status})`);
  const stranger = await fetch(`${url}/inbox`, { redirect: "manual" });
  say(stranger.status === 401, `the inbox is closed to a stranger (${stranger.status})`);
  if (!process.stdin.isTTY) return fail("Run this in your own terminal: it asks for the demo account.");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const email = (await rl.question("Email of the demo account: ")).trim();
  const password = await rl.question("Its password: ");
  rl.close();
  const signIn = await fetch(`${url}/api/auth/sign-in/email`, { method: "POST", headers: { "content-type": "application/json", origin: url }, body: JSON.stringify({ email, password }) });
  say(signIn.status === 200, `the demo account signs in (${signIn.status})`);
  const cookie = signIn.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const inbox = await fetch(`${url}/inbox`, { headers: { cookie } });
  say(inbox.status === 200 && (await inbox.text()).includes("Metro Flour"), `the inbox shows the Metro Flour bill (${inbox.status})`);
  const item = await fetch(`${url}/inbox/metro-flour-terms`, { headers: { cookie } });
  const page = await item.text();
  say(item.status === 200 && page.includes("MF-2291") && page.includes("84,000"), `the item shows invoice MF-2291 and its figures (${item.status})`);
  if (bad) fail(`${bad} check(s) failed`);
  console.log(`\nReady. The connector's address: ${url}/mcp`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const commands: Record<string, () => unknown> = { database, secrets, check };
  try {
    const run = commands[process.argv[2] ?? ""] ?? fail("use: npm run demo:database, demo:secrets or demo:check");
    await run();
  } catch (e) {
    console.error(e instanceof Stop ? e.message : `stopped by an unexpected error (${e instanceof Error ? e.name : "unknown"}); no value is shown here`);
    process.exitCode = 1;
  }
}
