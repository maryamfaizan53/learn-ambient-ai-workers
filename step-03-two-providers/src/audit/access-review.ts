// The monthly access review (step 33): each company's owner gets the list of who has which role, to confirm.
// Queued once per company and month in owner_messages (sent by the founder by hand until the Meta app, D4),
// and recorded in the audit log. Member ids only: the owner knows their own people.
import type { TenantContext } from "../dsor/types.ts";
import type { AuditLog } from "./audit.ts";

export type Member = { userId: string; role: string };
export type AccessReviewDeps = {
  members(companyId: string): Promise<Member[]>;
  notify(ctx: TenantContext, key: string, text: string): Promise<void>;
  audit: Pick<AuditLog, "record">;
};

export const accessReviewKey = (companyId: string, month: string) => `company-${companyId}-accessreview-${month}`;

export function formatAccessReview(month: string, members: Member[]): string {
  const lines = [`${month}: Ledger Desk mein aap ki dukaan tak kis ki pohanch hai`];
  if (members.length === 0) lines.push("Is waqt koi member nahi.");
  members.forEach((m, i) => lines.push(`${i + 1}. ${m.userId}: ${m.role}`));
  lines.push("Yeh list sahi hai? 'haan' likhein, ya batayein kis ko hatana hai.");
  return lines.join("\n");
}

export async function runAccessReview(deps: AccessReviewDeps, p: { companyId: string; month: string }) {
  const members = await deps.members(p.companyId);
  const system: TenantContext = { companyId: p.companyId, userId: "system:access-review" };
  await deps.notify(system, accessReviewKey(p.companyId, p.month), formatAccessReview(p.month, members));
  await deps.audit.record({ companyId: p.companyId, actor: system.userId }, "access_review", { month: p.month, members: members.length });
  return { status: "queued" as const, members: members.length };
}
