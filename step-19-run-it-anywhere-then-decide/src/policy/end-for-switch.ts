// Step 15, my design call: what she approved while one model did the work is not a permission for the next one. Every
// approval not used yet, and every standing permission, ends for that duty when its model changes; she is asked again.
// An action already under way was authorised by her and by code, not by a model, so it is still settled from its receipt.
import type { Query } from "../db/types.ts";

export async function endPermissionsTx(q: Query, duty: string, at: string): Promise<number> {
  const a = await q(`UPDATE approvals SET closed_at = $2 WHERE duty = $1 AND used_at IS NULL AND closed_at IS NULL AND expires_at > $2 RETURNING id`, [duty, at]);
  const g = await q(`UPDATE standing_grants SET revoked_at = $2 WHERE duty = $1 AND revoked_at IS NULL AND expires_at > $2 RETURNING id`, [duty, at]);
  return a.rows.length + g.rows.length;
}
