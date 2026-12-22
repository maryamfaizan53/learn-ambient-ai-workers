// The founder's step 5 thresholds for discovery, each with a reason in NOTES.md: how old an unanswered supplier
// question must be before it reaches the brief, how many months make a pattern, what counts as a large bill, and how
// close to payday is "payroll week". Until they are written down and committed, discovery doesn't run.
import type { Thresholds } from "./discover.ts";

export const DISCOVERY_THRESHOLDS: Thresholds = {
  status: "pending-design-call",
  question_age_days: 0,
  pattern_months: 0,
  large_bill_pkr: 0,
  payroll_window_days: 0,
};
