// Step 11: who may approve what, per duty, as data. Anything not listed is denied: an unknown duty, action or role has
// no entry, so it has no permission. From the reference day: Nadia approves every payment and every message sent in the
// bakery's name; the accountant approves entries and the close, not these.
import type { InboxRole } from "../inbox/views.ts";
import type { ActionName } from "./actions.ts";

export type Matrix = Record<string, Partial<Record<ActionName, InboxRole[]>>>;

export const ROLE_MATRIX: Matrix = {
  "watch-bills": { "send-supplier-reply": ["owner"], "change-payment-run": ["owner"] },
  "fetch-supplier-statement": { "submit-remittance-advice": ["owner"] },
};

/** What a duty's approvals are about, before anything else is looked at. An unknown duty has nothing. */
export const firstAction = (m: Matrix, duty: string): string => (Object.hasOwn(m, duty) && Object.keys(m[duty])[0]) || "none";

export function mayApprove(m: Matrix, duty: string, action: string, role: InboxRole | undefined): { ok: true } | { ok: false; reason: string } {
  const d = Object.hasOwn(m, duty) ? m[duty] : undefined;
  const roles = d && Object.hasOwn(d, action) ? d[action as ActionName] : undefined;
  if (!roles) return { ok: false, reason: `"${action}" isn't an action the duty "${duty}" may take` };
  if (!role) return { ok: false, reason: "only a member of this company can approve" };
  if (!roles.includes(role)) return { ok: false, reason: `the ${role} can't approve "${action}"; only the ${roles.join(" or the ")} can` };
  return { ok: true };
}
