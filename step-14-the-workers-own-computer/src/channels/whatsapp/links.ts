// Linking a WhatsApp number to one member (step 20). The member, signed in to the app, asks for a
// one-time code (6 digits, 10 minutes, single use); then sends "link 123456" from their phone.
// Only the code's SHA-256 is stored. Memory version for tests; the Neon version uses migrations/008.
import type { TenantDb } from "../../db/types.ts";
import type { TenantContext } from "../../dsor/types.ts";

export type Member = { companyId: string; userId: string };
export interface LinkStore {
  issueCode(ctx: TenantContext, nowMs?: number): Promise<string>;
  redeem(code: string, waId: string, nowMs?: number): Promise<Member | null>;
  memberFor(waId: string): Promise<Member | null>;
  unlink(ctx: TenantContext, userId: string): Promise<void>;
}
export const CODE_TTL_MS = 10 * 60 * 1000;

export async function sha256(s: string) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return [...d].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function sixDigits() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return n.toString().padStart(6, "0");
}

export function createMemoryLinkStore(): LinkStore {
  const codes = new Map<string, { member: Member; exp: number; used: boolean }>();
  const links = new Map<string, Member>();
  return {
    async issueCode(ctx, nowMs = Date.now()) {
      const code = sixDigits();
      codes.set(await sha256(code), { member: { companyId: ctx.companyId, userId: ctx.userId }, exp: nowMs + CODE_TTL_MS, used: false });
      return code;
    },
    async redeem(code, waId, nowMs = Date.now()) {
      const c = codes.get(await sha256(code));
      if (!c || c.used || c.exp <= nowMs) return null;
      c.used = true;
      if (links.has(waId)) return null;
      for (const [k, m] of links) if (m.companyId === c.member.companyId && m.userId === c.member.userId) links.delete(k);
      links.set(waId, c.member);
      return c.member;
    },
    async memberFor(waId) { return links.get(waId) ?? null; },
    async unlink(ctx, userId) {
      for (const [k, m] of links) if (m.companyId === ctx.companyId && m.userId === userId) links.delete(k);
    },
  };
}

/** Neon version. Pre-tenant lookups go through the two narrow functions in migrations/008. */
export function createNeonLinkStore(db: TenantDb, preTenant: TenantDb["withTenant"] = (_c, w) => db.withTenant("-", w)): LinkStore {
  return {
    async issueCode(ctx, nowMs = Date.now()) {
      const code = sixDigits();
      const hash = await sha256(code);
      await db.withTenant(ctx.companyId, (q) =>
        q(`INSERT INTO whatsapp_link_codes (code_hash, company_id, user_id, expires_at) VALUES ($1, current_setting('app.company_id', true), $2, $3)`,
          [hash, ctx.userId, new Date(nowMs + CODE_TTL_MS).toISOString()]),
      );
      return code;
    },
    async redeem(code, waId) {
      const r = await preTenant("-", async (q) => q(`SELECT company_id, user_id FROM whatsapp_redeem_code($1, $2)`, [await sha256(code), waId]));
      const row = r.rows[0];
      return row ? { companyId: row.company_id, userId: row.user_id } : null;
    },
    async memberFor(waId) {
      const r = await preTenant("-", (q) => q(`SELECT company_id, user_id FROM whatsapp_member($1)`, [waId]));
      const row = r.rows[0];
      return row ? { companyId: row.company_id, userId: row.user_id } : null;
    },
    async unlink(ctx, userId) {
      await db.withTenant(ctx.companyId, (q) => q(`DELETE FROM whatsapp_links WHERE user_id = $1`, [userId]));
    },
  };
}

/** F6 rate limit in Postgres (migrations/010): one narrow pre-tenant function. Karachi day (UTC+5). */
export function createNeonRateLimit(db: TenantDb, limits = { message: 100, invite: 1 }) {
  return async (waId: string, kind: "message" | "invite", nowMs = Date.now()) => {
    const day = new Date(nowMs + 5 * 3600 * 1000).toISOString().slice(0, 10);
    const r = await db.withTenant("-", (q) => q(`SELECT whatsapp_hit($1, $2::date, $3, $4) AS ok`, [waId, day, kind, limits[kind]]));
    return r.rows[0]?.ok === true;
  };
}
