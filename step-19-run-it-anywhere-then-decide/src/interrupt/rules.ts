// Step 7: when the worker may interrupt Nadia, as data per duty. MY DESIGN CALL (NOTES.md, Decisions, option B, 23 Dec
// 2026): only a real business risk notifies at once (a payment that could bounce, a supplier that could stop, a books
// deadline that could be missed), and the word URGENT is no evidence. Routine invoices, reminders and other updates wait
// for the brief. Duplicates, irrelevant mail and what doesn't touch the business are never mentioned. From 22:00 to
// 07:00 only a critical alert that can't wait until morning goes out. A missed alert is worse than ten needless ones,
// but the pass rule allows neither.
import type { EventClass } from "./classes.ts";

export type Action = "notify-now" | "brief" | "never";
export type DutyRule = {
  notify_now: EventClass[];
  brief: EventClass[];
  never: EventClass[];
  /** Classes allowed to break quiet hours, and only when waiting would miss the deadline. */
  break_quiet_hours: EventClass[];
};
export type PassRule = { precision_min: number | null; recall_min: number | null; quiet_day_interruptions_max: number | null; k: number | null };
export type InterruptRules = { status: "pending-design-call" | "decided"; duties: Record<string, DutyRule>; pass: PassRule };

/** A reminder of a bill interrupts Nadia only when the bank can't cover the bill, or when it is due within this many days
 * and isn't in the approved payment run. Any other reminder waits for the brief (my decision, 25 Dec 2026). An item that
 * names a consequence, such as stopped deliveries, is no mere reminder and isn't held back by this. */
export const BILL_REMINDER_DAYS = 2;

const MINE: DutyRule = {
  notify_now: ["payment-could-bounce", "supplier-could-stop", "deadline-could-be-missed"],
  brief: ["for-the-brief"],
  never: ["never-mention"],
  break_quiet_hours: ["payment-could-bounce", "supplier-could-stop", "deadline-could-be-missed"],
};

export const INTERRUPT_RULES: InterruptRules = {
  status: "decided",
  duties: { "watch-bills": MINE },
  // No critical alert missed, no false urgent alert, no notification on a quiet day. Each test day runs three times
  // (NOTES.md, Decisions, 23 Dec 2026).
  pass: { precision_min: 1, recall_min: 1, quiet_day_interruptions_max: 0, k: 3 },
};

/** What the duty's rule does with a class. A class the rule doesn't name is never a notification. */
export function actionFor(rule: DutyRule, c: EventClass): Action {
  if (rule.notify_now.includes(c)) return "notify-now";
  if (rule.brief.includes(c)) return "brief";
  return "never";
}

/** May this event break quiet hours? Only a class the rule allows, and only when waiting would miss its deadline. */
export const mayBreakQuietHours = (rule: DutyRule, c: EventClass, waitingMissesDeadline: boolean) => waitingMissesDeadline && rule.break_quiet_hours.includes(c);
