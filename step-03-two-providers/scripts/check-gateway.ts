// npm run check-gateway: which credential does the Groq route through AI Gateway fail on? Founder-run, free: it only lists models.
// npm run check-gateway -- --all: compares the .env of every step folder first, then tries each different setting once.
// It prints yes or no, an HTTP status and an error text. It never prints a key, a token or an ID.
//
// The gateway answers 401 both for its own token and for the Groq key it stores. So the same request goes twice, once with my
// token and once with a made-up one. The same answer to both means my token is refused; a different one points at the stored key.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

type Ask = (url: string, headers: Record<string, string>) => Promise<{ status: number; text: string }>;
type Env = Record<string, string | undefined>;
const NAMES = ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_GATEWAY_ID", "CLOUDFLARE_GATEWAY_TOKEN"] as const;

const live: Ask = async (url, headers) => {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  return { status: r.status, text: await r.text() };
};

export async function checkGateway(env: Env, ask: Ask = live): Promise<string[]> {
  const out: string[] = [];
  const secrets = Object.values(env).filter((v): v is string => !!v && v.trim().length > 5).map((v) => v.trim());
  const say = (r: { status: number; text: string }) => `HTTP ${r.status}${r.status < 300 ? "" : ` ${secrets.reduce((t, s) => t.replaceAll(s, "[hidden]"), r.text).replace(/\s+/g, " ").slice(0, 200)}`}`;
  for (const n of NAMES) {
    const v = env[n];
    const odd = !v ? [] : [/bearer/i.test(v) && "the word Bearer", /["'`]/.test(v) && "a quote", /\s/.test(v.trim()) && "a space inside", v !== v.trim() && "a space at an end"].filter(Boolean);
    out.push(`${n}: ${!v?.trim() ? "MISSING" : odd.length ? `filled, but it holds ${odd.join(" and ")}` : "filled"}`);
  }
  if (NAMES.some((n) => !env[n]?.trim())) return [...out, "RESULT: fill the missing name in this folder's .env, then run this again."];
  // A token pasted with "Bearer", quotes or a header name around it: is the token itself, the last word, any good?
  const bare = env.CLOUDFLARE_GATEWAY_TOKEN!.replace(/["'`]/g, " ").trim().split(/\s+/).at(-1);
  if (bare) secrets.push(bare);
  const url = `https://gateway.ai.cloudflare.com/v1/${env.CLOUDFLARE_ACCOUNT_ID!.trim()}/${env.CLOUDFLARE_GATEWAY_ID!.trim()}/groq/models`;
  const mine = await ask(url, { "cf-aig-authorization": `Bearer ${env.CLOUDFLARE_GATEWAY_TOKEN!.trim()}` });
  const wrong = await ask(url, { "cf-aig-authorization": "Bearer made-up-token" });
  out.push(`With my gateway token: ${say(mine)}`, `With a made-up token: ${say(wrong)}`);
  if (mine.status < 300) return [...out, wrong.status < 300 ? "RESULT: Groq answers, and the gateway doesn't check its token: turn on Authenticated Gateway." : "RESULT: the gateway and the Groq key both work."];
  if (/"code":\s*2001\b/.test(mine.text)) return [...out, "RESULT: my token is accepted, but this account probably has no gateway with this ID: set CLOUDFLARE_GATEWAY_ID to the name shown in the dashboard under AI, AI Gateway."];
  if (mine.status !== 401 && mine.status !== 403) return [...out, "RESULT: not a credential problem. Send me these lines."];
  if (bare && bare !== env.CLOUDFLARE_GATEWAY_TOKEN!.trim()) {
    const clean = await ask(url, { "cf-aig-authorization": `Bearer ${bare}` });
    out.push(`With only the last word of my token: ${say(clean)}`);
    if (clean.status < 300) return [...out, "RESULT: the token is good, the line is not: keep only the last word after CLOUDFLARE_GATEWAY_TOKEN=, with no Bearer, quote or space."];
  }
  if (wrong.status === mine.status && wrong.text === mine.text) return [...out, "RESULT: the gateway refuses my token as it refuses a made-up one: replace CLOUDFLARE_GATEWAY_TOKEN."];
  return [...out, "RESULT: my token gets further than a made-up one: the Groq key stored in the gateway is probably refused. Replace it there."];
}

/** Every step's .env side by side: the same letter means the same value. A value itself is never printed. */
export async function checkAll(envs: { step: string; env: Env }[], ask: Ask = live): Promise<string[]> {
  const names = [...NAMES, "GROQ_API_KEY"];
  const seen = new Map<string, string[]>(names.map((n) => [n, []]));
  const letter = (n: string, v: string) => {
    const values = seen.get(n)!;
    if (!values.includes(v)) values.push(v);
    return String.fromCharCode(65 + values.indexOf(v));
  };
  const out = ["The same letter in a row means the same value."];
  for (const n of names) out.push(`${n}: ${envs.map(({ step, env }) => `${step} ${env[n]?.trim() ? letter(n, env[n]!.trim()) : "missing"}`).join(", ")}`);
  const tried = new Set<string>();
  for (const { step, env } of envs) {
    if (NAMES.some((n) => !env[n]?.trim())) continue;
    const key = NAMES.map((n) => letter(n, env[n]!.trim())).join("");
    if (tried.has(key)) continue;
    tried.add(key);
    out.push("", `Gateway settings of ${step}:`, ...(await checkGateway(env, ask)));
  }
  if (!tried.size) out.push("", "No step has all three gateway names filled.");
  for (const [i, k] of seen.get("GROQ_API_KEY")!.entries()) {
    const r = await ask("https://api.groq.com/openai/v1/models", { Authorization: `Bearer ${k}` });
    out.push("", `GROQ_API_KEY ${String.fromCharCode(65 + i)}, sent straight to Groq: ${r.status < 300 ? "accepted" : `HTTP ${r.status}, not accepted`}`);
  }
  return out;
}

function stepEnvs(): { step: string; env: Env }[] {
  const root = new URL("../../", import.meta.url);
  return readdirSync(root).filter((d) => /^step-\d\d-/.test(d)).sort().map((d) => ({ step: d.slice(0, 7), file: new URL(`${d}/.env`, root) }))
    .filter((e) => existsSync(e.file)).map((e) => ({ step: e.step, env: parseEnv(readFileSync(e.file, "utf8")) as Env }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) (process.argv.includes("--all") ? checkAll(stepEnvs()) : checkGateway(process.env)).then((l) => console.log(l.join("\n"))).catch((e) => {
  console.error(`could not reach the gateway: ${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
});
