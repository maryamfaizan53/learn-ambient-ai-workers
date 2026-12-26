// Step 19: what the owner hears when a source can't be read, and how the waiting work is marked.
import type { InboxEntry } from "../records/index.ts";
import { deliverAfterQuietHours } from "../triggers/quiet-hours.ts";
import { pakistanDate } from "../money/index.ts";
import type { SourceTool } from "./client.ts";

export const BROKEN = "a source is broken: ";
export const ALL_SOURCES: SourceTool[] = ["mail_search", "bank_transactions", "calendar_list", "documents_read"];
const NAME: Record<string, string> = { mail_search: "your mailbox", bank_transactions: "the bank feed", calendar_list: "your calendar", documents_read: "your documents", every_source: "any of your sources (mailbox, bank feed, calendar, documents)" };

/** One item a day for a source, whatever else waits for it. */
export const brokenEntry = (tool: string, about: string, now: string): InboxEntry => ({
  actionKey: `source-broken:${tool}:${pakistanDate(now)}`, taskId: null, revision: null, kind: "stopped",
  text: `I can't read ${NAME[tool] ?? "one of your sources"} right now, so I can't check anything against it. This arrived and waits, unchecked: ${about}. Until I can read it again: look at your mail and your bank yourself, don't act on the options in an open task, and don't take my silence as a quiet day. Nothing was paid or sent. I try again every 15 minutes and go on by myself.`,
  deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false),
});
