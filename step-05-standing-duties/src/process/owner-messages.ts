// Messages for a shop's owner, kept once per key, until the WhatsApp door (step 20) delivers them.
import type { TenantDb } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";

export function createNeonOwnerMessages(db: TenantDb) {
  return {
    notify: (ctx: TenantContext, key: string, text: string) =>
      db.withTenant(ctx.companyId, async (q) => {
        await q(
          `INSERT INTO owner_messages (company_id, key, text) VALUES (current_setting('app.company_id', true), $1, $2)
           ON CONFLICT (company_id, key) DO NOTHING`,
          [key, text],
        );
      }),
    unsent: (ctx: TenantContext) =>
      db.withTenant(ctx.companyId, async (q) =>
        (await q("SELECT key, text FROM owner_messages WHERE sent_at IS NULL ORDER BY seq")).rows as { key: string; text: string }[]),
  };
}
