// Step 10: "What did you do today?", answered by code from the activity records and the meter. No model is asked.
import type { TenantDb } from "../db/types.ts";
import { local, zoned } from "../triggers/schedule.ts";
import { activityOf, type Action, type ActivityRow } from "./activity.ts";
import { principalOf } from "./principals.ts";
import type { Meter } from "./spending.ts";

export type Today = { worker: string; accountable: string; date: string; actions: ActivityRow[]; spentUsd: number; limits: { company_month_usd: number }; paidOrSentToOthers: number };

export async function today(db: TenantDb, meter: Meter, orgId: string, now: number, timeZone = "Asia/Karachi"): Promise<Today | undefined> {
  const p = await principalOf(db, orgId);
  if (!p) return undefined;
  const { date } = local(now, timeZone);
  const from = zoned(date, "00:00", timeZone);
  const to = from + 86_400_000;
  const actions = await activityOf(db, orgId, { from: new Date(from).toISOString(), to: new Date(to).toISOString() });
  const spent = (await meter.rows(orgId)).filter((r) => Date.parse(r.at) >= from && Date.parse(r.at) < to).reduce((s, r) => s + (r.costUsd ?? r.reservedUsd), 0);
  return { worker: p.name, accountable: p.accountable.name, date, actions, spentUsd: Math.round(spent * 1e6) / 1e6, limits: { company_month_usd: p.limits.company_month_usd }, paidOrSentToOthers: actions.filter((a) => a.approval).length };
}

const WORDS: Record<Action, string> = {
  "open-task": "Opened a task", "revise-task": "Changed a task's options", "close-task": "Closed a task", draft: "Wrote a draft (not sent)", alert: "Alerted you",
  brief: "Wrote your brief", "keep-for-brief": "Kept for your brief", stop: "Stopped and asked", "send-email": "Emailed you from my own address",
  quarantine: "Put a suspicious item aside", "send-supplier-reply": "With your approval, sent a reply (sandbox)", "change-payment-run": "With your approval, changed the payment run (sandbox)",
  "submit-remittance-advice": "With your approval, sent a payment advice on a supplier's portal (simulation)",
};

export function tell(t: Today, timeZone = "Asia/Karachi"): string {
  if (!t.actions.length) return `${t.date}: I took no action. Spent $${t.spentUsd.toFixed(4)} reading what arrived.`;
  const lines = t.actions.map((a) => `- ${local(Date.parse(a.at), timeZone).hhmm} ${WORDS[a.action]}: ${a.detail}${a.taskId ? ` [${a.taskId}${a.revision ? ` r${a.revision}` : ""}]` : ""}${a.costUsd ? ` ($${a.costUsd.toFixed(4)})` : ""}`);
  return `${t.date}, ${t.worker} (${t.accountable} answers for me):\n${lines.join("\n")}\nSpent today: $${t.spentUsd.toFixed(4)}. Acted on an approval: ${t.paidOrSentToOthers}.`;
}
