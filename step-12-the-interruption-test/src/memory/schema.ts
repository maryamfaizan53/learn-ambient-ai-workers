// Step 9: what a confirmed correction may be. The list is closed, and every kind can only REMOVE an option or a draft:
// there is no kind that allows, approves, pays, reorders payroll or loosens a check. So no correction, however it is
// worded, can override the payroll rule or a policy; words that need more are refused as "can't hold that".
import { z } from "zod";

export const CorrectionRule = z.discriminatedUnion("kind", [
  /** Suppliers: never offer to pay after the bill's own due date (or ask the supplier to accept a later one). */
  z.strictObject({ kind: z.literal("no-late-payment") }),
  /** Suppliers: never offer to ask the supplier for other terms or another date. */
  z.strictObject({ kind: z.literal("no-asking-supplier") }),
  /** Wording: a draft never uses this phrase. */
  z.strictObject({ kind: z.literal("no-phrase"), phrase: z.string().trim().min(2).max(80) }),
]);
export type CorrectionRule = z.infer<typeof CorrectionRule>;

/** The kinds the design call allows or refuses (src/memory/rules.ts). */
export type Category = "suppliers" | "wording";
/** Paying a supplier late and asking a supplier for terms are both payment preferences about suppliers. */
export const CATEGORY: Record<CorrectionRule["kind"], Category> = { "no-late-payment": "suppliers", "no-asking-supplier": "suppliers", "no-phrase": "wording" };

export const Scope = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("invoice"), invoice: z.string().min(1).max(60) }),
  z.strictObject({ type: z.literal("supplier"), supplier: z.string().min(1).max(120) }),
  z.strictObject({ type: z.literal("always") }),
]);
export type Scope = z.infer<typeof Scope>;

/** Where it came from: the person's own words, on a surface they sign in to. There is no value for an email or a document. */
export type Provenance = { userId: string; words: string; via: "inbox" | "chat"; messageId: string; saidAt: string; taskId: string | null };

export type Replay = { cases: number; unchanged: number; removed: { taskId: string; revision: number; option: string; why: string }[]; leftWithNothing: { taskId: string; revision: number }[] };

export type Correction = {
  id: string;
  rule: CorrectionRule;
  status: "pending" | "active";
  scope: Scope | null;
  about: { invoice: string | null; supplier: string | null };
  provenance: Provenance;
  confirmedAt: string | null;
  expiresAt: string | null;
  replay: Replay | null;
};
/** One the worker may apply: confirmed, scoped, dated. */
export type ActiveCorrection = Correction & { status: "active"; scope: Scope; confirmedAt: string; expiresAt: string };
