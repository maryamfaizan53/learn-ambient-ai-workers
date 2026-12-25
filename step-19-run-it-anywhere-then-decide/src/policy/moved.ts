// Step 19: a company that moved to this account. Every approval and standing permission that came along ends here, whatever
// the file said about it: each action asks again. Only the restore calls this, inside its transaction.
import type { Query } from "../db/types.ts";

export async function endEveryApproval(q: Query, company: string, at: string): Promise<{ approvals: number; permissions: number }> {
  const a = await q(`UPDATE approvals SET closed_at = $2 WHERE org_id = $1 AND used_at IS NULL AND closed_at IS NULL RETURNING id`, [company, at]);
  const g = await q(`UPDATE standing_grants SET revoked_at = $2 WHERE org_id = $1 AND revoked_at IS NULL RETURNING id`, [company, at]);
  return { approvals: a.rows.length, permissions: g.rows.length };
}
