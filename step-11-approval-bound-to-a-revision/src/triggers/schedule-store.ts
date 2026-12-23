// Step 6: the record of scheduled runs (`duty_runs`, migration 028). Claiming a duty's tick and running it are one
// decision: a second claim of the same tick (a retried Cron, two isolates) is refused, so a tick runs once.
import type { TenantDb } from "../db/types.ts";

export interface ScheduleStore {
  lastTick(orgId: string, duty: string): Promise<number | null>;
  /** True only for the call that claimed this duty's tick. */
  claim(orgId: string, duty: string, tick: number, missed: number): Promise<boolean>;
  runs(orgId: string, duty: string): Promise<{ tick: number; missed: number }[]>;
  /** The scheduler's last wake for this company: every tick up to it was handled. */
  lastWake(orgId: string): Promise<number | null>;
  setLastWake(orgId: string, at: number): Promise<void>;
}

export function createMemoryScheduleStore(): ScheduleStore {
  const m = new Map<string, { tick: number; missed: number }[]>();
  const wakes = new Map<string, number>();
  const k = (o: string, d: string) => `${o}\u0000${d}`;
  return {
    async lastTick(o, d) {
      const r = m.get(k(o, d)) ?? [];
      return r.length ? Math.max(...r.map((x) => x.tick)) : null;
    },
    async claim(o, d, tick, missed) {
      const r = m.get(k(o, d)) ?? m.set(k(o, d), []).get(k(o, d))!;
      if (r.some((x) => x.tick === tick)) return false;
      r.push({ tick, missed });
      return true;
    },
    async runs(o, d) {
      return structuredClone(m.get(k(o, d)) ?? []);
    },
    async lastWake(o) {
      return wakes.get(o) ?? null;
    },
    async setLastWake(o, at) {
      wakes.set(o, Math.max(at, wakes.get(o) ?? -Infinity));
    },
  };
}

export function createNeonScheduleStore(db: TenantDb): ScheduleStore {
  return {
    lastTick: (o, d) => db.withTenant(o, async (q) => {
      const t = (await q(`SELECT max(tick) AS t FROM duty_runs WHERE duty_id = $1`, [d])).rows[0]?.t;
      return t ? new Date(t).getTime() : null;
    }),
    claim: (o, d, tick, missed) => db.withTenant(o, async (q) => (await q(`INSERT INTO duty_runs (org_id, duty_id, tick, missed) VALUES (current_setting('app.company_id', true), $1, $2, $3) ON CONFLICT DO NOTHING RETURNING tick`, [d, new Date(tick).toISOString(), missed])).rows.length === 1),
    runs: (o, d) => db.withTenant(o, async (q) => (await q(`SELECT tick, missed FROM duty_runs WHERE duty_id = $1 ORDER BY tick`, [d])).rows.map((r: any) => ({ tick: new Date(r.tick).getTime(), missed: r.missed }))),
    lastWake: (o) => db.withTenant(o, async (q) => {
      const t = (await q(`SELECT last_wake FROM schedule_wakes`)).rows[0]?.last_wake;
      return t ? new Date(t).getTime() : null;
    }),
    setLastWake: (o, at) => db.withTenant(o, async (q) => {
      await q(`INSERT INTO schedule_wakes (org_id, last_wake) VALUES (current_setting('app.company_id', true), $1) ON CONFLICT (org_id) DO UPDATE SET last_wake = greatest(schedule_wakes.last_wake, excluded.last_wake)`, [new Date(at).toISOString()]);
    }),
  };
}
