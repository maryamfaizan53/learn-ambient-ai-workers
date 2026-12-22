// DoorStore in Neon, under forced row-level security (migrations/003_door.sql). Decisions are append-only.
import type { TenantDb } from "../db/types.ts";
import type { Decision, DoorStore, StoredProposal } from "./store.ts";

const COLS = `id, message_id AS "messageId", name, kind, amount::text AS amount, match, state`;
const row = (r: any): StoredProposal => ({ ...r, match: typeof r.match === "string" ? JSON.parse(r.match) : r.match });

export function createNeonDoorStore(db: TenantDb): DoorStore {
  return {
    putProposal: (ctx, p) =>
      db.withTenant(ctx.companyId, async (q) =>
        (
          await q(
            `INSERT INTO udhaar_proposals (company_id, id, message_id, name, kind, amount, match, state)
             VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5::numeric, $6::jsonb, $7)
             ON CONFLICT (company_id, message_id) DO NOTHING RETURNING id`,
            [p.id, p.messageId, p.name, p.kind, p.amount, JSON.stringify(p.match), p.state],
          )
        ).rows.length > 0,
      ),
    getByMessage: (ctx, messageId) =>
      db.withTenant(ctx.companyId, async (q) => {
        const r = (await q(`SELECT ${COLS} FROM udhaar_proposals WHERE message_id = $1`, [messageId])).rows[0];
        return r ? row(r) : undefined;
      }),
    getById: (ctx, id) =>
      db.withTenant(ctx.companyId, async (q) => {
        const r = (await q(`SELECT ${COLS} FROM udhaar_proposals WHERE id = $1`, [id])).rows[0];
        return r ? row(r) : undefined;
      }),
    setState: (ctx, id, state) =>
      db.withTenant(ctx.companyId, async (q) => {
        await q("UPDATE udhaar_proposals SET state = $2 WHERE id = $1", [id, state]);
      }),
    claim: (ctx, id, to) =>
      db.withTenant(ctx.companyId, async (q) =>
        (await q("UPDATE udhaar_proposals SET state = $2 WHERE id = $1 AND state = 'pending' RETURNING id", [id, to])).rows.length > 0,
      ),
    listPending: (ctx) =>
      db.withTenant(ctx.companyId, async (q) =>
        (await q(`SELECT ${COLS} FROM udhaar_proposals WHERE state = 'pending' ORDER BY created_at, seq`)).rows.map(row),
      ),
    appendDecision: (ctx, d: Decision) =>
      db.withTenant(ctx.companyId, async (q) => {
        await q(
          `INSERT INTO door_decisions (company_id, at, operation, user_id, outcome, reason, ref)
           VALUES (current_setting('app.company_id', true), $1::timestamptz, $2, $3, $4, $5, $6)`,
          [d.at, d.operation, d.userId, d.outcome, d.reason ?? null, d.ref ?? null],
        );
      }),
    listDecisions: (ctx) =>
      db.withTenant(ctx.companyId, async (q) =>
        (
          await q(
            `SELECT to_char(at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at, operation, user_id AS "userId", outcome, reason, ref
             FROM door_decisions ORDER BY seq`,
          )
        ).rows.map((r: any) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null)) as Decision),
      ),
    putReply: (ctx, messageId, reply) =>
      db.withTenant(ctx.companyId, async (q) => {
        await q(
          `INSERT INTO door_replies (company_id, message_id, reply) VALUES (current_setting('app.company_id', true), $1, $2)
           ON CONFLICT (company_id, message_id) DO NOTHING`,
          [messageId, reply],
        );
      }),
    getReply: (ctx, messageId) =>
      db.withTenant(ctx.companyId, async (q) => (await q("SELECT reply FROM door_replies WHERE message_id = $1", [messageId])).rows[0]?.reply),
  };
}
