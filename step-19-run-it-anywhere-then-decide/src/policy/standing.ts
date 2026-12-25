// Step 11: which actions may ever run on a standing grant, without a fresh approval. MY DESIGN CALL (NOTES.md, Decisions,
// option B): only read-only work runs on one approval: sorting emails, making the brief, spotting duplicates. That one
// approval is her yes to the duty itself (step 5), so it needs no grant here. An email that leaves, a payment and any
// change to money always need a fresh approval. Both actions the worker has are of that kind, so the list is empty, and
// grant() refuses every request. An action added later is not on the list until I put it here.
import type { ActionName } from "./actions.ts";

export type GrantLimits = { max_amount_pkr: number; max_per_day: number; max_days: number };
export type StandingRule = { status: "pending-design-call" | "decided"; allowed: Partial<Record<ActionName, GrantLimits>> };

export const STANDING_RULE: StandingRule = { status: "decided", allowed: {} };
