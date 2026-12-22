// The native adapter: Ledger Desk's own udhaar records in Postgres (Neon), under forced row-level security.
// Same contract as the fake adapter (test/contract/).
import type { TenantDb } from "../db/types.ts";
import type { UdhaarPort } from "./types.ts";

export function createNativeNeonUdhaarPort(db: TenantDb): UdhaarPort {
  return {
    listCustomers: (ctx) =>
      db.withTenant(ctx.companyId, async (q) => (await q("SELECT id::text, name FROM customers ORDER BY created_at, id")).rows),

    addCustomer: (ctx, name) =>
      db.withTenant(ctx.companyId, async (q) =>
        (await q("INSERT INTO customers (company_id, name) VALUES (current_setting('app.company_id', true), $1) RETURNING id::text, name", [name])).rows[0],
      ),

    postMovement: (ctx, m) =>
      db.withTenant(ctx.companyId, async (q) => {
        const found = await q("SELECT 1 FROM customers WHERE id::text = $1", [m.customerId]);
        if (found.rows.length === 0) throw new Error("customer not found in this company");
        const r = await q(
          `INSERT INTO udhaar_movements (company_id, idem_key, customer_id, kind, amount, currency, at)
           VALUES (current_setting('app.company_id', true), $1, $2::uuid, $3, $4::numeric, $5, $6::timestamptz)
           ON CONFLICT (company_id, idem_key) DO NOTHING RETURNING idem_key`,
          [m.key, m.customerId, m.kind, m.amount, m.currency, m.at],
        );
        if (r.rows.length === 0) return { status: "duplicate" };
        // The outbox row, in the same transaction as the posting: both happen or neither.
        await q(
          `INSERT INTO outbox (company_id, type, payload)
           SELECT current_setting('app.company_id', true), 'udhaar.movement_posted',
                  jsonb_build_object('key', idem_key, 'customerId', customer_id::text, 'kind', kind, 'amount', amount::text,
                                     'currency', currency, 'at', to_char(at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
           FROM udhaar_movements WHERE idem_key = $1`,
          [m.key],
        );
        return { status: "posted" };
      }),

    listMovements: (ctx, range) =>
      db.withTenant(ctx.companyId, async (q) =>
        (
          await q(
            `SELECT idem_key AS key, customer_id::text AS "customerId", kind, amount::text AS amount, currency,
                    to_char(at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS at
             FROM udhaar_movements
             WHERE ($1::timestamptz IS NULL OR at >= $1::timestamptz) AND ($2::timestamptz IS NULL OR at < $2::timestamptz)
             ORDER BY at, idem_key`,
            [range?.from ?? null, range?.to ?? null],
          )
        ).rows,
      ),

    unsentEvents: (ctx) =>
      db.withTenant(ctx.companyId, async (q) =>
        (await q(`SELECT event_id::text AS "eventId", type, payload FROM outbox WHERE sent_at IS NULL ORDER BY seq`)).rows.map((r: any) => ({
          ...r,
          payload: typeof r.payload === "string" ? JSON.parse(r.payload) : r.payload,
        })),
      ),

    markSent: (ctx, ids) =>
      db.withTenant(ctx.companyId, async (q) => {
        await q("UPDATE outbox SET sent_at = clock_timestamp() WHERE event_id::text = ANY($1::text[]) AND sent_at IS NULL", [ids]);
      }),
  };
}
