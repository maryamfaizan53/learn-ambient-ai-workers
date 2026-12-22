// Step 47: a sandbox shop a prospect can try on their own, with made-up data, reset every night. Only a company whose
// slug starts with "sandbox-" can be reset; the reset empties its books and posts the same made-up entries again
// through the door (proposal, then the owner's yes), so the sandbox shows exactly what a real shop sees.
import type { Door } from "../dsor/door.ts";
import type { TenantContext } from "../dsor/types.ts";
import { resetSandboxBooks, type Query } from "../deletion/delete-company.ts";

/** Made-up customers and entries (never a real person). */
export const SANDBOX_ENTRIES = [
  { customerName: "Demo Customer A", kind: "udhaar", amount: "1200" },
  { customerName: "Demo Customer B", kind: "udhaar", amount: "800" },
  { customerName: "Demo Customer A", kind: "repayment", amount: "500" },
  { customerName: "Demo Customer C", kind: "udhaar", amount: "350.50" },
] as const;

export async function resetSandbox(q: Query, door: Door, owner: TenantContext, day: string): Promise<{ removed: number; posted: number }> {
  const removed = await resetSandboxBooks(q, owner.companyId);
  let posted = 0;
  for (const [i, e] of SANDBOX_ENTRIES.entries()) {
    const p = await door.proposeUdhaar(owner, { messageId: `sandbox-${day}-${i}`, customerName: e.customerName, kind: e.kind, amount: e.amount });
    if ((await door.confirmUdhaar(owner, { proposalId: p.proposalId, answer: e.customerName === "Demo Customer A" && i > 0 ? "yes" : "new_customer" })).status === "posted") posted++;
  }
  // One entry left waiting, so a prospect can try answering "haan" themselves.
  await door.proposeUdhaar(owner, { messageId: `sandbox-${day}-waiting`, customerName: "Demo Customer B", kind: "repayment", amount: "200" });
  return { removed, posted };
}
