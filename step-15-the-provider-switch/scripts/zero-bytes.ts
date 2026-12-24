// Step 15: did the prohibited provider receive anything for this customer? Reads a run's own outbound log (the file
// switch:live wrote) and AI Gateway's log for the same minutes, and fails on any request, in either one.
//   npm run zero-bytes -- --run evals/recorded/switch/<file>.json --prohibited groq-gateway
// Needs CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_GATEWAY_ID and CLOUDFLARE_LOGS_TOKEN ("AI Gateway Read") in .env.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { Provider } from "../src/models/catalog.ts";
import { readGatewayLog, wentTo, zeroBytes } from "../src/models/gateway-log.ts";
import type { OutboundRow } from "../src/models/outbound-log.ts";

const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };
async function main() {
  const file = arg("--run");
  if (!file) throw new Error("give --run <file>");
  const prohibited = Provider.parse(arg("--prohibited"));
  const run = JSON.parse(readFileSync(resolve(file), "utf8")) as { tenant: string; startedAt: string; finishedAt: string; outbound: OutboundRow[] };
  const [accountId, gatewayId, token] = ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_GATEWAY_ID", "CLOUDFLARE_LOGS_TOKEN"].map((k) => { const v = process.env[k]; if (!v) throw new Error(`${k} is missing from .env`); return v; });
  const from = new Date(Date.parse(run.startedAt) - 60_000).toISOString();
  const to = new Date(Math.min(Date.now(), Date.parse(run.finishedAt) + 60_000)).toISOString();
  const gateway = await readGatewayLog({ accountId, gatewayId, token, from, to });
  const r = zeroBytes(run.outbound, gateway, run.tenant, prohibited);
  const rows = gateway.map((e) => `| ${e.at} | ${e.provider} | ${e.model} | ${e.company ?? "none named"} | ${e.duty ?? ""} | ${wentTo(e, prohibited) ? "yes" : ""} |`).join("\n");
  const md = `# Zero bytes to ${prohibited} for ${run.tenant}: ${r.ok ? "PASS" : "FAIL"}

Evidence: **measured**. The run is \`${basename(file)}\`; both logs from ${from} to ${to}. No prompt, answer, key or account number is in this file.
${r.reasons.length ? `\n${r.reasons.map((x) => `- ${x}`).join("\n")}\n` : ""}
| Log | To ${prohibited} | Refused before sending | Elsewhere |
| --- | --- | --- | --- |
| Ours (\`outbound_requests\`) | ${r.ours.sentToProhibited} | ${r.ours.refused} | ${r.ours.sentElsewhere} |
| AI Gateway's | ${r.gateway.toProhibited}, and ${r.gateway.unattributed} with no company named | not shown there | ${r.gateway.ofCompany} of this company, ${r.gateway.matched} matched to ours |

## The gateway's entries

| At | Provider | Model | Company | Duty | Prohibited |
| --- | --- | --- | --- | --- | --- |
${rows}
`;
  mkdirSync(new URL("../evals/reports/", import.meta.url), { recursive: true });
  const out = `evals/reports/zero-bytes-${prohibited}-${new Date().toISOString().slice(0, 10)}.md`;
  writeFileSync(new URL(`../${out}`, import.meta.url), md);
  console.log(`${r.ok ? "PASS" : "FAIL"}: ${r.reasons.join("; ") || `nothing for ${run.tenant} reached ${prohibited} in either log`}\nwritten: ${out}`);
  if (!r.ok) process.exitCode = 1;
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
