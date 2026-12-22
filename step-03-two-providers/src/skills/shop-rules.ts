// Step 39: the shop's own skill (founder's "10.a": its udhaar limit and the owner's rules), versioned.
// A new version is a DRAFT; only the shop's owner approves it (audited), and only the latest approved
// version is ever served. The limit is guidance the skill gives the AI app, not a control in the door:
// a limit the door enforces would be a KSoR control, approved by the expert (not built).
import { z } from "zod";
import type { TenantDb } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";
import { AMOUNT_PATTERN, fromPaisa, toPaisa } from "../money.ts";
import { PERSONAL } from "../feedback/feedback.ts";

export const ShopRulesInput = z.strictObject({
  udhaarLimit: z.string().regex(AMOUNT_PATTERN).refine((a) => Number(a) > 0, "above zero").nullable()
    .describe("Most udhaar one customer should owe, in rupees, e.g. \"5000\". null for no limit."),
  rules: z.array(z.string().trim().min(3).max(200)).max(10)
    .describe("The owner's own rules, one short line each, e.g. \"Naye customer ko 1000 se zyada udhaar nahi\"."),
});
export type ShopRulesInput = z.infer<typeof ShopRulesInput>;
export type ShopRules = ShopRulesInput & { version: number; state: "draft" | "approved"; approvedAt?: string };

export class NotPersonal extends Error {}
/** The rules travel to the AI app: no phone numbers, emails or ID numbers in them. Refused, not cleaned. */
export function checkRules(input: ShopRulesInput) {
  for (const r of input.rules) if (PERSONAL.some((re) => re.test(r))) throw new NotPersonal("a rule looks like it holds personal details (a phone, email or ID number); write it without them");
}

export const SKILL_NAME = "shop-rules";
/** The skill's SKILL.md, built from the approved settings. Plain text from the owner, set in a list. */
export function renderShopRules(r: ShopRules): string {
  const limit = r.udhaarLimit
    ? `- Udhaar limit: one customer should not owe more than **Rs ${r.udhaarLimit}**. Before proposing new udhaar, check the customer's balance with \`udhaar_balances\`; if the new entry takes them over the limit, say so to the owner and still let the owner decide. Never refuse or change the entry yourself.`
    : "- No udhaar limit is set for this shop.";
  const rules = r.rules.length ? r.rules.map((x) => `- ${x.replace(/\s+/g, " ")}`).join("\n") : "- None yet.";
  return `---
name: ${SKILL_NAME}
description: This shop's own udhaar rules, set and approved by the shop's owner (version ${r.version}). Use whenever you propose an udhaar entry or answer a question about who may get udhaar in this shop.
metadata:
  version: "${r.version}"
---

# This shop's rules (version ${r.version})

These are the shop owner's own rules, approved by the owner in Ledger Desk. They guide what you tell the owner. They never let you post, confirm or change an entry: every entry is still proposed with \`propose_udhaar\` and posted only after the owner says yes.

${limit}

## The owner's rules

${rules}
`;
}

export type ShopRulesStore = {
  /** Saves the input as a new draft version; returns it. */
  draft(ctx: TenantContext, input: ShopRulesInput): Promise<ShopRules>;
  /** Approves that draft version. Returns undefined if there is no such draft. */
  approve(ctx: TenantContext, version: number): Promise<ShopRules | undefined>;
  latestApproved(companyId: string): Promise<ShopRules | undefined>;
  latestDraft(companyId: string): Promise<ShopRules | undefined>;
};

export function createMemoryShopRulesStore(now: () => Date = () => new Date()): ShopRulesStore {
  const byCompany = new Map<string, ShopRules[]>();
  const list = (c: string) => byCompany.get(c) ?? (byCompany.set(c, []), byCompany.get(c)!);
  return {
    async draft(ctx, input) { const l = list(ctx.companyId); const r: ShopRules = { ...input, udhaarLimit: input.udhaarLimit && fromPaisa(toPaisa(input.udhaarLimit)), rules: [...input.rules], version: l.length + 1, state: "draft" }; l.push(r); return { ...r }; },
    async approve(ctx, version) {
      const r = list(ctx.companyId).find((x) => x.version === version && x.state === "draft");
      if (!r) return undefined;
      r.state = "approved"; r.approvedAt = now().toISOString();
      return { ...r };
    },
    async latestApproved(c) { const r = [...list(c)].reverse().find((x) => x.state === "approved"); return r && { ...r }; },
    async latestDraft(c) { const r = [...list(c)].reverse().find((x) => x.state === "draft"); return r && { ...r }; },
  };
}

const rowOf = (r: any): ShopRules => ({
  version: Number(r.version), udhaarLimit: r.udhaar_limit ?? null, rules: r.rules ?? [],
  state: r.state, ...(r.approved_at ? { approvedAt: new Date(r.approved_at).toISOString() } : {}),
});

export function createNeonShopRulesStore(db: TenantDb): ShopRulesStore {
  const COLS = "version, udhaar_limit::text, rules, state, approved_at";
  return {
    draft: (ctx, input) => db.withTenant(ctx.companyId, async (q) => rowOf((await q(
      `INSERT INTO company_skills (company_id, version, udhaar_limit, rules, created_by)
       VALUES (current_setting('app.company_id', true), (SELECT coalesce(max(version), 0) + 1 FROM company_skills), $1::numeric, $2::jsonb, $3)
       RETURNING ${COLS}`, [input.udhaarLimit, JSON.stringify(input.rules), ctx.userId])).rows[0])),
    approve: (ctx, version) => db.withTenant(ctx.companyId, async (q) => {
      const r = (await q(`UPDATE company_skills SET state = 'approved', approved_by = $2, approved_at = clock_timestamp()
                          WHERE version = $1 AND state = 'draft' RETURNING ${COLS}`, [version, ctx.userId])).rows[0];
      return r ? rowOf(r) : undefined;
    }),
    latestApproved: (c) => db.withTenant(c, async (q) => { const r = (await q(`SELECT ${COLS} FROM company_skills WHERE state = 'approved' ORDER BY version DESC LIMIT 1`)).rows[0]; return r ? rowOf(r) : undefined; }),
    latestDraft: (c) => db.withTenant(c, async (q) => { const r = (await q(`SELECT ${COLS} FROM company_skills WHERE state = 'draft' ORDER BY version DESC LIMIT 1`)).rows[0]; return r ? rowOf(r) : undefined; }),
  };
}
