// The deployed sources Worker's caller tokens, made and checked without ever being shown.
//   npm run sources:secret                 makes one new token per tenant, gives them to the Worker as its secret
//                                          SOURCES_TOKENS, and keeps Sunrise Bakery's in .env as SOURCES_TOKEN
//   npm run sources:check -- <worker url>  asks the deployed Worker three things: no token is refused, a wrong token
//                                          is refused, and Sunrise Bakery's token reads only Sunrise Bakery
// The first one talks to your Cloudflare account, and only to the Worker named in sources/wrangler.jsonc.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { connectSources, type SourceTool } from "../src/sources/client.ts";

const ROOT = new URL("..", import.meta.url);
const [command, url] = process.argv.slice(2);
const fail = (m: string): never => {
  console.error(m);
  process.exit(1);
};

function secret() {
  const name = /"name":\s*"([^"]+)"/.exec(readFileSync(new URL("sources/wrangler.jsonc", ROOT), "utf8"))?.[1];
  if (name !== "ambient-step-01-sources") fail(`stopped: sources/wrangler.jsonc names "${name}", not ambient-step-01-sources`);
  const token = () => randomBytes(32).toString("hex");
  const sunrise = token();
  const wrangler = fileURLToPath(new URL("node_modules/wrangler/bin/wrangler.js", ROOT));
  const r = spawnSync(process.execPath, [wrangler, "secret", "put", "SOURCES_TOKENS", "--config", "sources/wrangler.jsonc"], {
    cwd: fileURLToPath(ROOT),
    input: JSON.stringify({ [sunrise]: "sunrise-bakery", [token()]: "crescent-sweets" }),
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (r.status !== 0) fail("the secret was not set; .env is unchanged. Is the Worker deployed?");
  const file = new URL(".env", ROOT);
  const lines = (existsSync(file) ? readFileSync(file, "utf8").split(/\r?\n/) : []).filter((l) => !l.startsWith("SOURCES_TOKEN="));
  while (lines.at(-1) === "") lines.pop();
  writeFileSync(file, [...lines, `SOURCES_TOKEN=${sunrise}`, ""].join("\n"));
  console.log(`\nDone: ${name} has its secret, and Sunrise Bakery's token is in .env (never committed, never shown).`);
}

async function check() {
  if (!url || !/^https?:\/\//.test(url)) fail("give the Worker's address: npm run sources:check -- https://ambient-step-01-sources.<your-subdomain>.workers.dev");
  const mcp = new URL("/mcp", url).href;
  const token = process.env.SOURCES_TOKEN ?? fail("no SOURCES_TOKEN in .env: run npm run sources:secret first");
  let bad = 0;
  const say = (ok: boolean, what: string) => {
    if (!ok) bad++;
    console.log(`${ok ? "PASS" : "FAIL"} ${what}`);
  };
  const status = async (headers: Record<string, string>) => (await fetch(mcp, { method: "POST", headers, body: "{}" })).status;
  say((await status({})) === 401, "no token: refused (401)");
  say((await status({ authorization: "Bearer not-a-real-token" })) === 401, "a wrong token: refused (401)");
  const sources = await connectSources({ url: mcp, token });
  const tools: SourceTool[] = ["mail_search", "bank_transactions", "calendar_list", "documents_read"];
  const items = (await Promise.all(tools.map((t) => sources.call(t, { as_of: "2027-03-03T07:30:00+05:00" })))).flat();
  await sources.close();
  say(items.some((i) => i.source_id === "sb-bank-2027-03-03"), `Sunrise Bakery's token: ${items.length} items at 07:30, the opening balance among them`);
  say(items.length > 0 && items.every((i) => i.source_id.startsWith("sb-")), "every item is Sunrise Bakery's, none from Crescent Sweets");
  say(!items.some((i) => i.source_id === "sb-mail-metro-flour-terms"), "the 08:00 email has not arrived yet at 07:30");
  if (bad) fail(`${bad} check(s) failed`);
}

if (command === "secret") secret();
else if (command === "check") check().catch((e) => fail(e instanceof Error ? e.message : String(e)));
else fail("use: npm run sources:secret, or npm run sources:check -- <worker url>");
