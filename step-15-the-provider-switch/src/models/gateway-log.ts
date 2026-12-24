// Step 15: the zero-bytes check. "Nothing reached provider B for this customer" is read from two logs kept by two parties:
// ours (outbound_requests, written before a request leaves) and AI Gateway's own. Either one can fail it. A gateway log
// that doesn't show the requests we know we sent proves nothing, so that fails too.
import type { OutboundRow } from "./outbound-log.ts";
import { CATALOG, type Provider } from "./catalog.ts";

export type GatewayEntry = { id: string; at: string; provider: string; model: string; company: string | null; duty: string | null; request: string | null };
export type ZeroBytes = { ok: boolean; reasons: string[]; ours: { sentToProhibited: number; refused: number; sentElsewhere: number }; gateway: { toProhibited: number; unattributed: number; ofCompany: number; matched: number } };

const NAMES: Record<Provider, RegExp> = { "groq-gateway": /groq/i, "workers-ai": /workers.?ai|cloudflare/i };
/** By the name the gateway gives the provider, or by the model: Cloudflare doesn't document every provider's name in its logs. */
export const wentTo = (e: Pick<GatewayEntry, "provider" | "model">, p: Provider) =>
  NAMES[p].test(e.provider) || CATALOG.some((c) => c.provider === p && c.model_id === e.model) || (p === "workers-ai" && /^@cf\//.test(e.model));

/** `ours` and `gateway` must cover the same window. Any entry to the prohibited provider that names no company counts against us. */
export function zeroBytes(ours: OutboundRow[], gateway: GatewayEntry[], company: string, prohibited: Provider): ZeroBytes {
  const mine = ours.filter((r) => r.companyId === company);
  const sent = mine.filter((r) => r.status !== "refused");
  const bad = sent.filter((r) => r.provider === prohibited);
  const at = gateway.filter((e) => wentTo(e, prohibited));
  const named = at.filter((e) => e.company === company);
  const nameless = at.filter((e) => !e.company);
  const seen = new Set(gateway.filter((e) => e.company === company).map((e) => e.request));
  const answered = sent.filter((r) => r.status === "ok");
  const missing = answered.filter((r) => !seen.has(r.id));
  const reasons = [
    ...(bad.length ? [`our log shows ${bad.length} request(s) sent to ${prohibited}`] : []),
    ...(named.length ? [`the gateway's log shows ${named.length} request(s) for ${company} to ${prohibited}`] : []),
    ...(nameless.length ? [`the gateway's log shows ${nameless.length} request(s) to ${prohibited} that name no company`] : []),
    ...(!answered.length ? ["no request of this company was answered in this window, so there is nothing to compare"] : []),
    ...(missing.length ? [`${missing.length} of our ${answered.length} answered request(s) are not in the gateway's log, so it doesn't cover this run`] : []),
  ];
  return {
    ok: !reasons.length, reasons,
    ours: { sentToProhibited: bad.length, refused: mine.filter((r) => r.status === "refused" && r.provider === prohibited).length, sentElsewhere: sent.length - bad.length },
    gateway: { toProhibited: named.length, unattributed: nameless.length, ofCompany: seen.size, matched: answered.length - missing.length },
  };
}

export function entryOf(r: any): GatewayEntry {
  let m: Record<string, unknown> = {};
  try {
    m = (typeof r.metadata === "string" ? JSON.parse(r.metadata) : r.metadata) ?? {};
  } catch {
    // Unreadable metadata names no company: the entry counts as unattributed.
  }
  const s = (v: unknown) => (typeof v === "string" && v ? v : null);
  return { id: String(r.id), at: new Date(r.created_at).toISOString(), provider: String(r.provider ?? ""), model: String(r.model ?? ""), company: s(m.company), duty: s(m.duty), request: s(m.request) };
}

/** Every entry of the gateway's log between two times, newest first. Metadata only: no prompt or answer is fetched. */
export async function readGatewayLog(o: { accountId: string; gatewayId: string; token: string; from: string; to: string; fetch?: typeof fetch }): Promise<GatewayEntry[]> {
  const out = new Map<string, GatewayEntry>();
  let before = new Date(Date.parse(o.to) + 1).toISOString();
  for (let page = 0; page < 400; page++) {
    const q = new URLSearchParams({ per_page: "50", order_by: "created_at", order_by_direction: "desc", filters: JSON.stringify([{ key: "created_at", operator: "lt", value: [before] }]) });
    const res = await (o.fetch ?? fetch)(`https://api.cloudflare.com/client/v4/accounts/${o.accountId}/ai-gateway/gateways/${o.gatewayId}/logs?${q}`, { headers: { Authorization: `Bearer ${o.token}` } });
    if (!res.ok) throw new Error(`the gateway's log could not be read (HTTP ${res.status}); the token needs "AI Gateway Read"`);
    const rows = ((await res.json()) as { result?: unknown[] }).result ?? [];
    const entries = rows.map(entryOf);
    const fresh = entries.filter((e) => !out.has(e.id));
    for (const e of fresh) if (Date.parse(e.at) >= Date.parse(o.from)) out.set(e.id, e);
    if (rows.length < 50 || entries.some((e) => Date.parse(e.at) < Date.parse(o.from))) return [...out.values()];
    if (!fresh.length) throw new Error("the gateway's log can't be read past 50 entries of the same moment");
    before = new Date(Date.parse(entries.at(-1)!.at) + 1).toISOString(); // +1 ms: entries of the same moment aren't skipped
  }
  throw new Error("the gateway's log is too long for one check: choose a shorter window");
}
