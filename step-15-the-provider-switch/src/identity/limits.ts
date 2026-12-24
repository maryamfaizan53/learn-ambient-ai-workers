// Step 10, my design call: Nadia sets the worker's spending limits. They are rows she adds and nobody changes; the meter
// reads the newest one. Only the person who answers for the worker can add one: checked here from the verified sign-in,
// and again by the database. No tool, email or model has a path to this file; only the /limits page calls setLimits.
import { z } from "zod";
import type { TenantDb } from "../db/types.ts";
import { esc } from "../inbox/web.ts";
import { liftTx } from "../stops/stops.ts";
import { local } from "../triggers/schedule.ts";
import type { Limits } from "./introduction.ts";
import { principalOf } from "./principals.ts";
import type { Meter } from "./spending.ts";

const usd = z.coerce.number().min(0).max(1000);
/** A task's limit fits in the day's, and the day's in the month's: otherwise the larger one could never be reached. */
export const LimitsInput = z
  .strictObject({ task_usd: usd, duty_day_usd: usd, company_month_usd: usd })
  .refine((l) => l.task_usd <= l.duty_day_usd && l.duty_day_usd <= l.company_month_usd, "a task's limit can't be above the day's, nor the day's above the month's");

export type Who = { orgId: string; userId: string; role: string };
export type SetResult = { ok: true; limits: Limits } | { ok: false; reason: string };
const text = (l: Limits) => `$${l.task_usd} for one task, $${l.duty_day_usd} for one duty in a day, $${l.company_month_usd} for the whole company in a month`;

/** May this person set the limits? Only the owner who answers for the worker. */
async function mine(db: TenantDb, who: Who): Promise<boolean> {
  return who.role === "owner" && (await principalOf(db, who.orgId))?.accountable.userId === who.userId;
}

export async function setLimits(db: TenantDb, who: Who, input: unknown, at: string): Promise<SetResult> {
  if (!(await mine(db, who))) return { ok: false, reason: "Only the owner who answers for the worker sets its limits. Nothing changed." };
  const l = LimitsInput.safeParse(input);
  if (!l.success) return { ok: false, reason: `Those limits can't be used: ${l.error.issues.map((i) => i.message).join("; ")}. Nothing changed.` };
  await db.withTenant(who.orgId, async (q) => {
    await q(`INSERT INTO spending_limits (org_id, limits, set_by, at) VALUES (current_setting('app.company_id', true), $1, $2, $3)`, [JSON.stringify(l.data), who.userId, at]);
    await liftTx(q, "spending", who.userId, at); // step 12: her new limits are what ends a spending stop; the next call is checked against them
  });
  return { ok: true, limits: l.data };
}

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };

/** GET /limits shows them; POST /limits reads new ones back; POST /limits/yes, her yes, applies them. */
export async function handleLimits(req: Request, d: { db: TenantDb; meter: Meter; now(): string; waiting(orgId: string): Promise<unknown[]> }, who: Who): Promise<Response> {
  const url = new URL(req.url);
  if (!(await mine(d.db, who))) return new Response("Only the owner who answers for the worker can see and set its limits.", { status: 403 });
  let say = "";
  let ask: Limits | undefined;
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const f = await req.formData();
    // An empty box is not a zero.
    const input = Object.fromEntries(["task_usd", "duty_day_usd", "company_month_usd"].map((k) => [k, String(f.get(k) ?? "").trim() || "missing"]));
    if (url.pathname === "/limits/yes") {
      const r = await setLimits(d.db, who, input, d.now());
      say = r.ok ? `Done. The limits are now ${text(r.limits)}. Work that waits goes on within 15 minutes if there is room.` : r.reason;
    } else {
      const l = LimitsInput.safeParse(input);
      if (l.success) ask = l.data;
      else say = "Give all three amounts in dollars, from the smallest (a task) to the largest (a month). Nothing changed.";
    }
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const now = (await principalOf(d.db, who.orgId))!.limits;
  const month = local(Date.parse(d.now()), "Asia/Karachi").date.slice(0, 7);
  const spent = (await d.meter.rows(who.orgId)).filter((r) => local(Date.parse(r.at), "Asia/Karachi").date.startsWith(month)).reduce((s, r) => s + (r.costUsd ?? r.reservedUsd), 0);
  const waiting = (await d.waiting(who.orgId)).length;
  const box = (k: keyof Limits, label: string) => `<p><label>${label} ($) <input name="${k}" type="number" min="0" max="1000" step="0.01" value="${now[k]}" required></label></p>`;
  const hidden = (l: Limits) => Object.entries(l).map(([k, v]) => `<input type="hidden" name="${k}" value="${v}">`).join("");
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Spending limits</title><h1>What I may spend</h1>${say ? `<p role="status">${esc(say)}</p>` : ""}${
    ask ? `<p role="status">New limits: ${esc(text(ask))}. Is that right? Nothing changes until you say yes.</p><form method="post" action="/limits/yes">${hidden(ask)}<button>Yes</button></form>` : ""
  }<p>Now: ${esc(text(now))}. Spent this month: $${spent.toFixed(4)}.${waiting ? ` ${waiting} item(s) wait for room.` : ""}</p><p>At a limit I stop at once and ask you here.</p><form method="post" action="/limits">${box("task_usd", "One task")}${box("duty_day_usd", "One duty in a day")}${box("company_month_usd", "The whole company in a month")}<button>Read these back to me</button></form></html>`;
  return new Response(html, { headers: HEADERS });
}
