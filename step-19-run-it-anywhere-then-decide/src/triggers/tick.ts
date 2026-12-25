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
  const log = d.log ?? ((l: Record<string, unknown>) => console.log(JSON.stringify(l)));
  for (const clock of d.tenants) {
    const lost = await d.runs.lost(clock.tenant, d.now);
    const lastWake = await d.runs.lastWake(clock.tenant);
    for (const duty of await d.duties.list(clock.tenant)) {
      const lastTick = await d.runs.lastTick(clock.tenant, duty.id);
      const fresh = due(duty, clock, { lastTick, lastWake }, d.now);
      let owed = fresh && (await d.runs.claim(clock.tenant, duty.id, fresh.tick, fresh.missed, d.now)) ? fresh : undefined;
      // Step 12: a run whose worker died. The latest one is done again, unless a newer tick is owed or she has paused it.
      for (const l of lost.filter((x) => x.duty === duty.id)) {
        log({ at: "tick", tenant: clock.tenant, duty: duty.id, lost: new Date(l.tick).toISOString(), attempt: l.attempt, again: l.again });
        if (!l.again) continue;
        if (!fresh && l.tick === lastTick && duty.status === "active") owed = { duty: duty.id, tick: l.tick, missed: l.missed };
        else await d.runs.end(clock.tenant, duty.id, l.tick, d.now);
      }
      if (!owed) continue;
      try {
        await d.run({ tenant: clock.tenant, duty: duty.id, spec: { ...duty.spec, quiet_hours: alertTime(duty, new Date(d.now).toISOString()).quiet_hours }, tick: owed.tick, missed: owed.missed, budget: duty.spec.budget, now: d.now });
      } catch (e) {
        // The tick stays claimed: a failed brief is reported, not run again on every wake (and not billed twice).
        log({ at: "tick", tenant: clock.tenant, duty: duty.id, error: e instanceof Error ? e.name : "error" });
      }
      await d.runs.end(clock.tenant, duty.id, owed.tick, d.now);
      ran.push({ tenant: clock.tenant, duty: duty.id, tick: new Date(owed.tick).toISOString(), missed: owed.missed });
    }
    await d.runs.setLastWake(clock.tenant, d.now);
  }
  return { ran };
}
