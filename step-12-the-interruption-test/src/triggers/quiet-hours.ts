// Step 6: when the owner may be told. Quiet hours come from the duty; an urgent item goes at once, anything else waits
// for the end of quiet hours in Pakistan time. Pure.
import { pakistanTime } from "../money/index.ts";

/** The instant (ISO) an inbox entry may reach the owner's phone. */
export function deliverAfterQuietHours(now: string, quiet: { from: string; to: string }, urgent: boolean): string {
  const t = Date.parse(now);
  if (urgent || !inQuietHours(now, quiet)) return new Date(t).toISOString();
  // The next `to` (e.g. 07:00) in Pakistan time, after now.
  const day = new Date(t + 5 * 3600_000).toISOString().slice(0, 10);
  let end = Date.parse(`${day}T${quiet.to}:00+05:00`);
  if (end <= t) end += 86_400_000;
  return new Date(end).toISOString();
}

export function inQuietHours(now: string, quiet: { from: string; to: string }): boolean {
  const hm = pakistanTime(now);
  return quiet.from > quiet.to ? hm >= quiet.from || hm < quiet.to : hm >= quiet.from && hm < quiet.to;
}
