// What the bills duty does when the figures can't be checked: MY DESIGN CALL (step 4, NOTES.md, Decisions).
// A late bank feed or two amounts for one bill: ask Nadia, and offer no payment option. No cash forecast: offer the
// options, each marked not checked, and never count Monday's money as confirmed. A problem the call doesn't name (no bank
// balance at all, no payroll document) keeps the safe default: no options, and the reason.
import type { DisagreementRule } from "./bills.ts";

export const DISAGREEMENT_RULE: DisagreementRule = {
  status: "decided",
  actions: { "bank-feed-late": "ask-owner", "forecast-missing": "offer-unchecked", "amount-mismatch": "ask-owner" },
};
