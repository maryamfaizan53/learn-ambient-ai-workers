// Formats the end-of-day list for the owner's WhatsApp, in Roman Urdu. Pure: no database, no sending.
// Wording is a draft; the founder checks it with the shops.
import { rupees } from "../money.ts";
import type { Door } from "../dsor/door.ts";

export type DailyList = Awaited<ReturnType<Door["dailyList"]>>;

const MAX_LINES = 60; // keeps one message well under WhatsApp's 4,096-character limit

export function formatDailyList(list: DailyList): string {
  const lines: string[] = [`${list.day} ki list (Ledger Desk)`];
  if (list.entries.length === 0) lines.push("Aaj koi entry nahi hui.");
  list.entries.slice(0, MAX_LINES).forEach((e, i) => {
    const what = e.kind === "udhaar" ? "udhaar liya" : "wapas diye";
    lines.push(`${i + 1}. ${e.name}: ${rupees(e.amount)} ${what}`);
  });
  if (list.entries.length > MAX_LINES) lines.push(`...aur ${list.entries.length - MAX_LINES} entries (poori list founder se maangein).`);
  if (list.entries.length > 0) {
    lines.push(`Kul udhaar diya: ${rupees(list.totals.udhaar)}`);
    lines.push(`Kul wapas mila: ${rupees(list.totals.repayment)}`);
  }
  if (list.waiting > 0) lines.push(list.waiting === 1 ? `1 entry abhi jawab ka intezar kar rahi hai ("sahi hai?").` : `${list.waiting} entries abhi jawab ka intezar kar rahi hain ("sahi hai?").`);
  lines.push("Koi ghalti ho to isi chat mein bata dein.");
  return lines.join("\n");
}
