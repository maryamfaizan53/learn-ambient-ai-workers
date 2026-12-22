// What the bills duty does when the figures can't be checked: the founder's step 4 design call.
// Until it is written in NOTES.md and committed, the status stays pending and the worker refuses to offer options
// whenever a source is late, missing or disagrees (the safe default; see src/duties/bills.ts).
// After the call: set status to "decided" and one action per problem: "refuse", "offer-unchecked" or "ask-owner".
import type { DisagreementRule } from "./bills.ts";

export const DISAGREEMENT_RULE: DisagreementRule = {
  status: "pending-design-call",
  actions: {},
};
