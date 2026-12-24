// Step 10, my design call: what is written to the worker's address is kept in its record, as it arrived, and a copy goes
// to the person who answers for the worker. The text is data here too: nothing in it is ever followed.
import type { TenantDb } from "../db/types.ts";

export type Received = { sourceId: string; messageId: string; from: string | null; verified: boolean; subject: string; body: string; at: string };

/** Keeps the message, once. False when its copy to the owner has already gone. */
export const keepReceived = (db: TenantDb, orgId: string, r: Received): Promise<boolean> =>
  db.withTenant(orgId, async (q) => {
    await q(
      `INSERT INTO received_emails (org_id, message_id, source_id, from_address, verified, subject, body, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`,
      [r.messageId, r.sourceId, r.from, r.verified, r.subject, r.body, r.at],
    );
    return (await q(`SELECT copied_at FROM received_emails WHERE message_id = $1`, [r.messageId])).rows[0].copied_at === null;
  });

export const markCopied = (db: TenantDb, orgId: string, messageId: string, at: string): Promise<void> =>
  db.withTenant(orgId, async (q) => { await q(`UPDATE received_emails SET copied_at = $2 WHERE message_id = $1 AND copied_at IS NULL`, [messageId, at]); });

/** The kept mail, in the shape the inbox shows its other sources. */
export const receivedItems = (db: TenantDb, orgId: string) =>
  db.withTenant(orgId, async (q) =>
    (await q(`SELECT * FROM received_emails ORDER BY at, message_id`)).rows.map((r) => ({
      source_id: r.source_id as string, at: new Date(r.at).toISOString(), summary: `Email${r.from_address ? ` from ${r.from_address}` : ""}${r.verified ? "" : " (sender not verified)"}: ${r.subject || "no subject"}`,
    })));
