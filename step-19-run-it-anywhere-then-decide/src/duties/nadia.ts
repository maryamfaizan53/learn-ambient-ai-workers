// Nadia's four standing duties (docs/reference-day.md), as create requests in the shape the owner's words become.
// My step 1 design call: the first release takes on the morning brief and watch-bills; chase-what's-missing and
// keep-the-close-moving are recorded now but stay drafts until sending is allowed (step 11). The close's date is Imran's
// to set (my step 5 design call), so her words are kept but no deadline comes from them.
import type { DutyChange } from "./schema.ts";

export const NADIA = { orgId: "sunrise-bakery", userId: "u-nadia", role: "owner" as const };
export const IMRAN = { orgId: "sunrise-bakery", userId: "u-imran", role: "accountant" as const }; // her accountant (synthetic)

export const NADIA_DUTIES: { change: DutyChange; words: string; activateNow: boolean }[] = [
  {
    words: "Every working day at 07:30, a short brief in my inbox: the balance, what's due this week, decisions due today and what's open for the close. No notification.",
    activateNow: true,
    change: { op: "create", duty_id: "morning-brief", unmapped: [], fields: { kind: "morning-brief", title: "Morning brief", instruction: "Every working day at 07:30, a short brief in my inbox: the balance, what's due this week, decisions due today and what's open for the close. No notification.", sources: ["mail", "bank", "calendar", "documents"], events: ["schedule"], schedule: { days: "working-days", at: "07:30" }, notify: "brief-only" } },
  },
  {
    words: "Watch my bills and deadlines. If something puts a payment or the close at risk, prepare options. Ask before you pay or send anything.",
    activateNow: true,
    change: { op: "create", duty_id: "watch-bills", unmapped: [], fields: { kind: "watch-bills", title: "Watch my bills and deadlines", instruction: "Watch my bills and deadlines. If something puts a payment or the close at risk, prepare options. Ask before you pay or send anything.", sources: ["mail", "bank", "documents"], events: ["supplier-email", "bank-row", "document-change"], notify: "alert-when-urgent" } },
  },
  {
    words: "Notice a receipt, an invoice or an answer the close needs, and prepare the request. Show me the exact message before it goes.",
    activateNow: false,
    change: { op: "create", duty_id: "chase-missing", unmapped: [], fields: { kind: "chase-missing", title: "Chase what's missing", instruction: "Notice a receipt, an invoice or an answer the close needs, and prepare the request. Show me the exact message before it goes.", sources: ["mail", "documents"], events: ["supplier-email", "document-change"], notify: "brief-only" } },
  },
  {
    words: "Keep February's close moving until it's done on 5 March: pick up again after I answer or Imran approves, and remind me before the deadline.",
    activateNow: false,
    change: { op: "create", duty_id: "keep-close-moving", unmapped: [], fields: { kind: "keep-close-moving", title: "Keep the close moving", instruction: "Keep February's close moving until it's done on 5 March: pick up again after I answer or Imran approves, and remind me before the deadline.", sources: ["mail", "calendar", "documents"], events: ["supplier-email", "calendar-change", "document-change"], stop_condition: { when: "February's books are closed" }, notify: "alert-when-urgent" } },
  },
];

/** Step 14: the duty that uses the worker's computer. */
export const CLOSE_DUTY: { change: DutyChange; words: string } = {
  words: "On close day, prepare last month's workbook for Imran: match the bank to the books, show what is open, and say where every number came from. Never post, pay or send anything.",
  change: { op: "create", duty_id: "prepare-close-workbook", unmapped: [], fields: { kind: "prepare-close-workbook", title: "Prepare the close workbook", instruction: "On close day, prepare last month's workbook for Imran: match the bank to the books, show what is open, and say where every number came from. Never post, pay or send anything.", sources: ["bank", "documents"], events: ["schedule"], schedule: { days: "working-days", at: "09:00" }, notify: "alert-when-urgent" } },
};

/** Step 13: the duty that uses the browser. Kept apart from the four of the reference day. */
export const STATEMENT_DUTY: { change: DutyChange; words: string } = {
  words: "Every Thursday, fetch Metro Flour's statement from their portal and check it against my books. Tell me only if something doesn't match. Never pay, and ask me before you send them anything.",
  change: { op: "create", duty_id: "fetch-supplier-statement", unmapped: [], fields: { kind: "fetch-supplier-statement", title: "Fetch the supplier's statement", instruction: "Every Thursday, fetch Metro Flour's statement from their portal and check it against my books. Tell me only if something doesn't match. Never pay, and ask me before you send them anything.", sources: ["mail", "bank", "documents"], events: ["schedule", "supplier-email"], schedule: { days: "thursdays", at: "08:00" }, notify: "alert-when-urgent" } },
};
