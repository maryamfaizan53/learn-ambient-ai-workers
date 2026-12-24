// Step 9: what the worker may remember, and for how long. MY DESIGN CALL (NOTES.md, Decisions, option B, 23 Dec 2026):
// each kind of thing ends on its own date, and then I am asked again. A supplier's payment preference lasts 30 days, how
// something is written 90 days. An alert time is 90 days too; it is part of the duty, so it lives in
// src/duties/alert-time.ts.
import type { Category } from "./schema.ts";

export type MemoryRules = {
  status: "pending-design-call" | "decided";
  /** Days each kind is kept, at the most and when the person names no date. Null: the worker doesn't keep that kind. */
  keep_days: Record<Category, number | null>;
  /** The scopes offered in the question. */
  scopes: ("invoice" | "supplier" | "always")[];
};

export const MEMORY_RULES: MemoryRules = {
  status: "decided",
  keep_days: { suppliers: 30, wording: 90 },
  scopes: ["invoice", "supplier", "always"],
};
