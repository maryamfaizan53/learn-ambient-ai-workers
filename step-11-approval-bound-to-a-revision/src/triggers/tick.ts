// Step 6: one Cron wake. For every tenant and every active scheduled duty: the run it owes, claimed once, run once with
// the duty's budget (a catch-up gets one budget, never one per missed tick). The tenant comes from the worker's own
// list of companies, never from the Cron or a request.
import { alertTime } from "../duties/alert-time.ts";
import type { DutyStore } from "../duties/store.ts";
import type { DutySpec } from "../duties/schema.ts";
import { due, type TenantClock } from "./schedule.ts";
import type { ScheduleStore } from "./schedule-store.ts";

export type RunDuty = (r: { tenant: string; duty: string; spec: DutySpec; tick: number; missed: number; budget: DutySpec["budget"]; now: number }) => Promise<void>;

export async function onTick(d: { tenants: TenantClock[]; duties: DutyStore; runs: ScheduleStore; run: RunDuty; now: number; log?: (l: Record<string, unknown>) => void }): Promise<{ ran: { tenant: string; duty: string; tick: string; missed: number }[] }> {
  const ran: { tenant: string; duty: string; tick: string; missed: number }[] = [];
  for (const clock of d.tenants) {
    const lastWake = await d.runs.lastWake(clock.tenant);
    for (const duty of await d.duties.list(clock.tenant)) {
      const owed = due(duty, clock, { lastTick: await d.runs.lastTick(clock.tenant, duty.id), lastWake }, d.now);
      if (!owed || !(await d.runs.claim(clock.tenant, duty.id, owed.tick, owed.missed))) continue;
      try {
        await d.run({ tenant: clock.tenant, duty: duty.id, spec: { ...duty.spec, quiet_hours: alertTime(duty, new Date(d.now).toISOString()).quiet_hours }, tick: owed.tick, missed: owed.missed, budget: duty.spec.budget, now: d.now });
      } catch (e) {
        // The tick stays claimed: a failed brief is reported, not run again on every wake (and not billed twice).
        (d.log ?? ((l) => console.log(JSON.stringify(l))))({ at: "tick", tenant: clock.tenant, duty: duty.id, error: e instanceof Error ? e.name : "error" });
      }
      ran.push({ tenant: clock.tenant, duty: duty.id, tick: new Date(owed.tick).toISOString(), missed: owed.missed });
    }
    await d.runs.setLastWake(clock.tenant, d.now);
  }
  return { ran };
}
