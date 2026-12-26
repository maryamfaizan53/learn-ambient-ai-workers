// Step 18: may this item wait until next month? Asked only when the month's checks are used up, so no model is asked: code
// reads the item and the books. When the books can't answer, the item is urgent. A false yes costs one check; a false no
// could cost a delivery or payday.
import { billNamedIn, saysDeliveriesStop, type Event } from "../duties/bills.ts";
import { atRisk, calendarUnread, closeDeadlines } from "../interrupt/classify.ts";
import { addDays, pakistanDate } from "../money/index.ts";
import type { Books, SourceRow } from "../money/ledger.ts";
import { asksForNewAccount } from "../quarantine/signs.ts";

const WEEK = 7;
const QUIET_PROBLEMS = ["bank-feed-late", "forecast-missing"];
/** While payday or a bill is at risk, a letter about money can change the answer. */
const MONEY = /\b(pay(?:ment|roll|day|ing)?|paid|transfer|settlement|invoice|cheque|refund|due|rs\.?|pkr)\b/i;
const FAILED = /\b(bounced?|dishonou?red|returned unpaid|payment (?:has )?failed|insufficient (?:funds|balance)|overdue|last (?:notice|reminder)|legal (?:action|notice))\b/i;

export function urgentByCode(e: Event, w: { books: Books; rows: SourceRow[]; openTasks: number; now: string }): string | undefined {
  const today = pakistanDate(w.now), week = addDays(today, WEEK);
  // A bank feed that is a day old, or no forecast, doesn't change what a letter says. Anything else missing does.
  const blind = w.books.problems.filter((p) => e.kind !== "message" || !QUIET_PROBLEMS.includes(p.kind));
  if (blind.length || !w.books.payroll) return "the books can't say whether it can wait";
  const risk = atRisk(w.books, w.now), words = `${e.summary}\n${e.text ?? ""}`;
  const atStake = "payroll or a bill due this week isn't covered";
  if (risk && e.kind !== "message") return atStake;
  if (e.kind === "bank_row") return w.openTasks ? "an open task's options must be checked against the new balance" : undefined;
  if (asksForNewAccount(e)) return "it asks for payment into another account";
  if (saysDeliveriesStop(e)) return "it says deliveries could stop";
  if (FAILED.test(words)) return "it says a payment failed or is overdue";
  const bill = billNamedIn(e, w.books);
  if (bill && bill.due <= week) return `it is about ${bill.invoice}, due ${bill.due}`;
  if (/\bclose\b/i.test(words) && calendarUnread(w.rows)) return "it is about the close, and the calendar can't be read";
  if (/\bclose\b/i.test(words) && closeDeadlines(w.rows as never).some((d) => d >= today && d <= week)) return "it is about the close, due this week";
  return risk && MONEY.test(words) ? atStake : undefined;
}
