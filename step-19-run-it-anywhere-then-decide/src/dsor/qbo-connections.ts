// Step 45: each company's QuickBooks connection, sealed at rest, refreshed before it expires, found only from the
// verified company; and the router that picks a company's adapter from its settings, with no tool changed.
import type { TenantDb } from "../db/types.ts";
import type { TenantContext, UdhaarPort } from "./types.ts";
import type { Connection, ConnectionSource } from "./quickbooks.ts";

type Tokens = { access: string; refresh: string };

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function aesKey(secret: string) {
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

/** Seals tokens with AES-GCM; the company id is bound as additional data, so a row copied to another company fails. */
export async function sealTokens(secret: string, companyId: string, t: Tokens): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(`org:${companyId}:qbo`) }, await aesKey(secret), new TextEncoder().encode(JSON.stringify(t)));
  return `${b64(iv)}.${b64(new Uint8Array(ct))}`;
}
export async function unsealTokens(secret: string, companyId: string, sealed: string): Promise<Tokens> {
  const [iv, ct] = sealed.split(".");
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv), additionalData: new TextEncoder().encode(`org:${companyId}:qbo`) }, await aesKey(secret), unb64(ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

export type Refresh = (refreshToken: string) => Promise<{ access: string; refresh: string; expiresInSeconds: number }>;

export function createQboConnections(db: TenantDb, opts: { sealKey: string; refresh: Refresh; now?: () => Date }) {
  const now = opts.now ?? (() => new Date());
  return {
    /** Saves (or replaces) the company's connection from the OAuth callback. Inactive until the owner activates it. */
    async save(ctx: TenantContext, c: { realmId: string; access: string; refresh: string; expiresInSeconds: number }) {
      const sealed = await sealTokens(opts.sealKey, ctx.companyId, { access: c.access, refresh: c.refresh });
      await db.withTenant(ctx.companyId, (q) => q(
        `INSERT INTO vendor_connections (company_id, vendor, realm_id, sealed, expires_at, connected_by) VALUES ($1, 'quickbooks-online', $2, $3, $4, $5)
         ON CONFLICT (company_id) DO UPDATE SET realm_id = EXCLUDED.realm_id, sealed = EXCLUDED.sealed, expires_at = EXCLUDED.expires_at,
           connected_by = EXCLUDED.connected_by, connected_at = clock_timestamp(), active = false, item_id = NULL`,
        [ctx.companyId, c.realmId, sealed, new Date(now().getTime() + c.expiresInSeconds * 1000).toISOString(), ctx.userId]));
    },
    /** The owner chooses the QuickBooks item for udhaar lines and switches the adapter on (or off). */
    async activate(ctx: TenantContext, itemId: string | null): Promise<boolean> {
      return db.withTenant(ctx.companyId, async (q) => (await q(
        `UPDATE vendor_connections SET item_id = coalesce($2, item_id), active = ($2 IS NOT NULL) WHERE company_id = $1 RETURNING company_id`, [ctx.companyId, itemId])).rows.length === 1);
    },
    async adapterOf(companyId: string): Promise<"native-neon" | "quickbooks"> {
      return db.withTenant(companyId, async (q) => ((await q(`SELECT 1 FROM vendor_connections WHERE company_id = $1 AND active`, [companyId])).rows.length ? "quickbooks" : "native-neon"));
    },
    /** The connection for one company: unsealed, refreshed when it expires within 5 minutes, and re-sealed. */
    source(): ConnectionSource {
      return {
        forCompany: (companyId) => db.withTenant(companyId, async (q) => {
          const row = (await q(`SELECT realm_id, item_id, sealed, expires_at FROM vendor_connections WHERE company_id = $1 AND active FOR UPDATE`, [companyId])).rows[0];
          if (!row) return null;
          let t = await unsealTokens(opts.sealKey, companyId, row.sealed);
          if (new Date(row.expires_at).getTime() - now().getTime() < 5 * 60_000) {
            const r = await opts.refresh(t.refresh);
            t = { access: r.access, refresh: r.refresh };
            await q(`UPDATE vendor_connections SET sealed = $2, expires_at = $3 WHERE company_id = $1`,
              [companyId, await sealTokens(opts.sealKey, companyId, t), new Date(now().getTime() + r.expiresInSeconds * 1000).toISOString()]);
          }
          return { realmId: row.realm_id, accessToken: t.access, itemId: row.item_id } satisfies Connection;
        }),
      };
    },
  };
}

/** One port for the door; each call goes to the adapter the company chose in its settings. Tools never change. */
export function createRoutedUdhaarPort(ports: Record<"native-neon" | "quickbooks", UdhaarPort>, adapterOf: (companyId: string) => Promise<"native-neon" | "quickbooks">): UdhaarPort {
  const pick = async (ctx: TenantContext) => ports[await adapterOf(ctx.companyId)];
  return {
    listCustomers: async (ctx) => (await pick(ctx)).listCustomers(ctx),
    addCustomer: async (ctx, name) => (await pick(ctx)).addCustomer(ctx, name),
    postMovement: async (ctx, m) => (await pick(ctx)).postMovement(ctx, m),
    listMovements: async (ctx, range) => (await pick(ctx)).listMovements(ctx, range),
    unsentEvents: async (ctx) => (await pick(ctx)).unsentEvents(ctx),
    markSent: async (ctx, ids) => (await pick(ctx)).markSent(ctx, ids),
  };
}

/** The QuickBooks adapter's events go to the same Neon outbox as native-neon's, under the same row-level security. */
export function createNeonEvents(db: TenantDb, native: Pick<UdhaarPort, "unsentEvents" | "markSent">): import("./quickbooks.ts").EventSink {
  return {
    add: (ctx, e) => db.withTenant(ctx.companyId, (q) => q(`INSERT INTO outbox (company_id, type, payload) VALUES ($1, $2, $3::jsonb)`, [ctx.companyId, e.type, JSON.stringify(e.payload)])).then(() => undefined),
    unsent: (ctx) => native.unsentEvents(ctx),
    markSent: (ctx, ids) => native.markSent(ctx, ids),
  };
}
