// The founder's step 5 thresholds for discovery (NOTES.md, step 5, 24 December 2026): an unanswered supplier question
// reaches the brief after 2 days, 3 months make a pattern, a large bill is Rs 75,000 or more, and "payroll week" is within
// 3 days of payday. They change only when testing or real use shows they are wrong.
import type { Thresholds } from "./discover.ts";

export const DISCOVERY_THRESHOLDS: Thresholds = {
  status: "decided",
  question_age_days: 2,
  pattern_months: 3,
  large_bill_pkr: 75000,
  payroll_window_days: 3,
};
