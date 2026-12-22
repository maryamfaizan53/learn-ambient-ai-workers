// Feedback intake (step 26). One structured item per bug, request, praise or confusion, company from the
// verified tenant only. The description must not carry personal details: a phone number, an email or a long
// digit run is refused (the founder writes "Grocer A's customer", never a name).
import { z } from "zod";
import type { TenantDb } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";

export const FeedbackInput = z.strictObject({
  kind: z.enum(["bug", "request", "praise", "confusion"]),
  description: z.string().trim().min(1).max(280),
  correlationId: z.string().max(80).optional(),
});
export type FeedbackInput = z.infer<typeof FeedbackInput>;
export type FeedbackItem = FeedbackInput & { source: "owner" | "staff" | "founder"; createdAt: string };

export const PERSONAL = [/\+?\d[\d\s-]{8,}\d/, /[^\s@]+@[^\s@]+\.[^\s@]+/, /\b\d{5}-?\d{7}-?\d\b/]; // phone, email, CNIC-shaped
export function looksPersonal(text: string): boolean {
  return PERSONAL.some((r) => r.test(text));
}

export interface FeedbackStore {
  add(ctx: TenantContext, item: unknown, source: FeedbackItem["source"]): Promise<void>;
  list(ctx: TenantContext): Promise<FeedbackItem[]>;
}

export class PersonalDetails extends Error {}

function check(input: unknown): FeedbackInput {
  const item = FeedbackInput.parse(input);
  if (looksPersonal(item.description)) throw new PersonalDetails("remove the phone number, email or ID number and try again");
  return item;
}

export function createMemoryFeedbackStore(): FeedbackStore {
  const rows: Array<FeedbackItem & { companyId: string }> = [];
  return {
    async add(ctx, input, source) { rows.push({ ...check(input), source, companyId: ctx.companyId, createdAt: new Date().toISOString() }); },
    async list(ctx) { return rows.filter((r) => r.companyId === ctx.companyId).map(({ companyId: _c, ...r }) => r); },
  };
}

export function createNeonFeedbackStore(db: TenantDb): FeedbackStore {
  return {
    add: async (ctx, input, source) => {
      const item = check(input);
      return db.withTenant(ctx.companyId, async (q) => {
        await q(`INSERT INTO feedback_items (company_id, kind, correlation_id, description, source) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4)`,
          [item.kind, item.correlationId ?? null, item.description, source]);
      });
    },
    list: (ctx) => db.withTenant(ctx.companyId, async (q) =>
      (await q(`SELECT kind, correlation_id, description, source, created_at FROM feedback_items ORDER BY seq`)).rows.map((r: any) => ({
        kind: r.kind, correlationId: r.correlation_id ?? undefined, description: r.description, source: r.source, createdAt: new Date(r.created_at).toISOString(),
      }))),
  };
}
