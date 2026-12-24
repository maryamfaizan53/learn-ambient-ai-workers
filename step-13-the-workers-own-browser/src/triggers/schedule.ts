// Step 6: schedules, per tenant, computed in the tenant's own time zone. A Cron Trigger wakes the worker every 15
// minutes; for each active duty with a schedule, `due` finds the latest scheduled time that has passed and not run.
// After downtime that is one catch-up run per duty, standing in for every tick it missed, with one budget.
import { z } from "zod";
import type { DutyRow } from "../duties/store.ts";

export const TenantClock = z.strictObject({
  tenant: z.string(),
  timeZone: z.string(), // an IANA zone, e.g. Asia/Karachi
  /** The tenant's working days. Default: Monday to Friday, the bank days. */
  workingDays: z.array(z.enum(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])).default(["Mon", "Tue", "Wed", "Thu", "Fri"]),
});
export type TenantClock = z.infer<typeof TenantClock>;

const DAY = 86_400_000;

/** The local date, time and weekday of an instant in a zone. */
export function local(t: number, timeZone: string): { date: string; hhmm: string; weekday: string } {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hhmm: `${p.hour}:${p.minute}`, weekday: p.weekday };
}

/** The instant a local date and time names in a zone (zones without DST, or outside a DST gap). */
export function zoned(date: string, hhmm: string, timeZone: string): number {
  const guess = Date.parse(`${date}T${hhmm}:00Z`);
  const seen = local(guess, timeZone);
  const offset = Date.parse(`${seen.date}T${seen.hhmm}:00Z`) - guess;
  return guess - offset;
}

/** The scheduled instants of a duty in (after, upTo], oldest first. */
export function ticks(schedule: NonNullable<DutyRow["spec"]["schedule"]>, clock: TenantClock, after: number, upTo: number): number[] {
  const out: number[] = [];
  for (let d = after - DAY; d <= upTo + DAY; d += DAY) {
    const day = local(d, clock.timeZone);
    if (schedule.days === "working-days" && !clock.workingDays.includes(day.weekday as never)) continue;
    if (schedule.days !== "working-days" && schedule.days !== "every-day" && !schedule.days.startsWith(day.weekday.toLowerCase())) continue; // step 13: one weekday
    const t = zoned(day.date, schedule.at, clock.timeZone);
    if (t > after && t <= upTo && !out.includes(t)) out.push(t);
  }
  return out.sort((a, b) => a - b);
}

export type Due = { duty: string; tick: number; missed: number };

/**
 * The run a duty owes now, if any: the latest tick after `since` (the scheduler's last wake, or the duty's last run if
 * later), and how many earlier ticks it stands in for. On the very first wake there is no history, so only a tick in
 * the last `firstWakeMs` counts: a new worker never runs yesterday's brief. Never more than `lookbackMs` back (a week).
 * A paused, draft or cancelled duty owes nothing.
 */
export function due(duty: DutyRow, clock: TenantClock, since: { lastTick: number | null; lastWake: number | null }, now: number, o: { lookbackMs?: number; firstWakeMs?: number } = {}): Due | undefined {
  const s = duty.spec;
  if (duty.status !== "active" || !s.schedule || !s.events.includes("schedule")) return undefined;
  const known = Math.max(since.lastTick ?? -Infinity, since.lastWake ?? -Infinity);
  const from = Math.max(Number.isFinite(known) ? known : now - (o.firstWakeMs ?? 15 * 60_000), now - (o.lookbackMs ?? 7 * DAY));
  const t = ticks(s.schedule, clock, from, now);
  if (!t.length) return undefined;
  return { duty: duty.id, tick: t.at(-1)!, missed: t.length - 1 };
}
