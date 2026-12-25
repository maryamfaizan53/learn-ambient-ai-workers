// Step 18: /allowance. The owner sees what the month has used, and approves more, with the price in front of her. Only a
// signed-in owner's click gets here: no email, tool or model can raise a limit.
import { createNeonBilling, monthlyPrice } from "../billing/billing.ts";
import type { TenantDb } from "../db/types.ts";
import { esc } from "../inbox/web.ts";
import { answersForTheWorker, type Who } from "../switch/policy.ts";
import { createAllowance } from "./allowance.ts";
import { KIND_WORDS, MONITORING, type Kind } from "./plan.ts";

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };

export async function handleAllowance(req: Request, d: { db: TenantDb; now(): string; waiting(orgId: string): Promise<{ why: string }[]>; extra?: { monitoring: number; email: number; feePkr: string | null } }, who: Who): Promise<Response> {
  const url = new URL(req.url);
  if (!(await answersForTheWorker(d.db, who))) return new Response("Only the owner who answers for the worker can see and approve its checks.", { status: 403 });
  const a = createAllowance(d.db), billing = createNeonBilling(d.db), ctx = { companyId: who.orgId } as never;
  const extra = d.extra ?? MONITORING.extra;
  let say = "";
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const f = await req.formData(), to = String(f.get("do"));
    if (to === "extra") say = (await a.approveExtra(who, String(f.get("id")), d.now(), extra)).say;
    else if (to === "add" || to === "remove") {
      const ok = await billing.setMonitoring(ctx, to === "add");
      say = !ok ? "This shop has no plan to change. Nothing changed." : to === "add" ? `Monitoring is in your plan. Your next payment is Rs ${monthlyPrice(true)} a month.` : "Monitoring is no longer in your plan. I stopped watching.";
    } else say = "Nothing changed.";
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const s = await a.status(who.orgId, d.now()), account = await billing.account(ctx);
  const waiting = (await d.waiting(who.orgId)).filter((w) => w.why.startsWith("allowance: ")).length;
  const button = (value: string, label: string, more = "") => `<form method="post" action="/allowance"><input type="hidden" name="do" value="${value}">${more}<button>${esc(label)}</button></form>`;
  const li = (Object.keys(KIND_WORDS) as Kind[]).map((k) => `<li>${KIND_WORDS[k]}: ${s.used[k]} used, ${s.limit[k]} in the month</li>`).join("");
  const more = !s.hasAddOn ? "" : extra.feePkr === null ? "<p>Extra checks have no price yet, so I can't offer them here.</p>" : button("extra", `Approve ${extra.monitoring} more monitoring checks and ${extra.email} more email checks for Rs ${extra.feePkr}`, `<input type="hidden" name="id" value="${crypto.randomUUID()}">`);
  const plan = !account ? "<p>This is a pilot shop: monitoring is included and nothing is charged.</p>" : account.monitoring ? button("remove", "Take monitoring out of my plan") : button("add", `Add monitoring for Rs ${MONITORING.pricePkr} a month`);
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>This month's checks</title><h1>This month's checks (${s.period})</h1>${say ? `<p role="status">${esc(say)}</p>` : ""}<ul>${li}</ul><p>${s.over} done past the limit because they were urgent. ${waiting} waiting.</p><p>At the limit, what isn't urgent waits. Critical safety alerts never stop because of this limit.</p>${more}<h2>Your plan</h2>${plan}</html>`;
  return new Response(html, { headers: HEADERS });
}
