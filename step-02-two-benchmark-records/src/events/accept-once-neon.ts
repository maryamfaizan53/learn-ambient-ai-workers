// Accept-once in Neon: the "done" row and the handler's own writes can share one transaction when the
// handler uses the given query; a handler with outside effects must still be idempotent by the event id.
import type { TenantDb } from "../db/types.ts";
import type { AcceptOnce } from "./accept-once.ts";

export function createNeonAcceptOnce(db: TenantDb): AcceptOnce {
  return {
    handle: (ctx, consumer, eventId, handler) =>
      db.withTenant(ctx.companyId, async (q) => {
        const claimed = await q(
          `INSERT INTO processed_events (company_id, consumer, event_id) VALUES (current_setting('app.company_id', true), $1, $2)
           ON CONFLICT DO NOTHING RETURNING event_id`,
          [consumer, eventId],
        );
        if (claimed.rows.length === 0) return "already_done";
        await handler(); // if this throws, the transaction rolls back and the claim with it, so it is redelivered
        return "handled";
      }),
  };
}
