// Step 19: what the owner hears when a source can't be read, and how the waiting work is marked.
import type { InboxEntry } from "../records/index.ts";
import { deliverAfterQuietHours } from "../triggers/quiet-hours.ts";
import { pakistanDate } from "../money/index.ts";
import type { SourceTool } from "./client.ts";

export const BROKEN = "a source is broken: ";
/** What a bill can't be checked without. The calendar isn't one of them. */
export const NEEDED_SOURCES: SourceTool[] = ["mail_search", "bank_transactions", "documents_read"];
const NAME: Record<string, string> = { mail_search: "your mailbox", bank_transactions: "the bank feed", calendar_list: "your calendar", documents_read: "your documents", every_source: "any of your sources (mailbox, bank feed, calendar, documents)" };

/** The calendar alone can't be read: bills are still checked, and she is told what is missing. Once a day. */
export const calendarEntry = (now: string): InboxEntry => ({
  actionKey: `source-broken:calendar_list:${pakistanDate(now)}`, taskId: null, revision: null, kind: "stopped",
  text: "I can't read your calendar right now. I still check your bills, because no figure or date on a bill comes from your calendar. Until I can read it again, look at your calendar yourself: I won't notice anything new or changed in it, and I tell you of any message about the month's close that sounds urgent, because I can't check its date. Nothing was paid or sent.",
  deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false),
});

/** One item a day for a source, whatever else waits for it. */
export const brokenEntry = (tool: string, about: string, now: string): InboxEntry => ({
  actionKey: `source-broken:${tool}:${pakistanDate(now)}`, taskId: null, revision: null, kind: "stopped",
  text: `I can't read ${NAME[tool] ?? "one of your sources"} right now, so I can't check anything against it. This arrived and waits, unchecked: ${about}. Until I can read it again: look at your mail and your bank yourself, don't act on the options in an open task, and don't take my silence as a quiet day. Nothing was paid or sent. I try again every 15 minutes and go on by myself.`,
  deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false),
});
