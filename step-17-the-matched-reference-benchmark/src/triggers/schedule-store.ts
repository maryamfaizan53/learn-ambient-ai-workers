// Step 6: the record of scheduled runs (`duty_runs`, migration 028). Claiming a duty's tick and running it are one
// decision: a second claim of the same tick (a retried Cron, two isolates) is refused, so a tick runs once.
// Step 12: a claim is a lease, not a promise. A worker killed in the middle of a run never says it ended, so a later wake
// takes that run up again, three attempts at most; what a run writes has its own key, so it is written once.
import type { TenantDb } from "../db/types.ts";
import { LEASE_MS } from "./dedupe.ts";

export const MAX_RUNS = 3;
export type LostRun = { duty: string; tick: number; missed: number; attempt: number; /** False: the last attempt was lost too. */ again: boolean };

export interface ScheduleStore {
  lastTick(orgId: string, duty: string): Promise<number | null>;
  /** True only for the call that claimed this duty's tick. */
  claim(orgId: string, duty: string, tick: number, missed: number, now: number): Promise<boolean>;
  /** The run ended, well or badly: it is never taken up again. */
  end(orgId: string, duty: string, tick: number, now: number): Promise<void>;
  /** The runs whose worker died: each is claimed by this call alone. */
  lost(orgId: string, now: number): Promise<LostRun[]>;
  runs(orgId: string, duty: string): Promise<{ tick: number; missed: number }[]>;
  /** The scheduler's last wake for this company: every tick up to it was handled. */
  lastWake(orgId: string): Promise<number | null>;
  setLastWake(orgId: string, at: number): Promise<void>;
}

export function createMemoryScheduleStore(): ScheduleStore {
  const m = new Map<string, { tick: number; missed: number; lease: number; attempts: number; ended: boolean }[]>();
  const wakes = new Map<string, number>();
  const k = (o: string, d: string) => `${o}\u0000${d}`;
  return {
    async lastTick(o, d) {
      const r = m.get(k(o, d)) ?? [];
      return r.length ? Math.max(...r.map((x) => x.tick)) : null;
    },
    async claim(o, d, tick, missed, now) {
      const r = m.get(k(o, d)) ?? m.set(k(o, d), []).get(k(o, d))!;
      if (r.some((x) => x.tick === tick)) return false;
      r.push({ tick, missed, lease: now + LEASE_MS, attempts: 1, ended: false });
      return true;
    },
    async end(o, d, tick) {
      for (const r of m.get(k(o, d)) ?? []) if (r.tick === tick) r.ended = true;
    },
    async lost(o, now) {
      const out: LostRun[] = [];
      for (const [key, rows] of m) {
        const [org, duty] = key.split("\u0000");
        if (org !== o) continue;
        for (const r of rows.filter((x) => !x.ended && x.lease <= now)) {
          const again = r.attempts < MAX_RUNS;
          if (again) Object.assign(r, { attempts: r.attempts + 1, lease: now + LEASE_MS });
          else r.ended = true;
          out.push({ duty, tick: r.tick, missed: r.missed, attempt: r.attempts, again });
        }
      }
      return out;
    },
    async runs(o, d) {
      return (m.get(k(o, d)) ?? []).map(({ tick, missed }) => ({ tick, missed }));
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
    claim: (o, d, tick, missed, now) => db.withTenant(o, async (q) => (await q(`INSERT INTO duty_runs (org_id, duty_id, tick, missed, lease_until) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING tick`, [d, new Date(tick).toISOString(), missed, new Date(now + LEASE_MS).toISOString()])).rows.length === 1),
    end: (o, d, tick, now) => db.withTenant(o, async (q) => {
      await q(`UPDATE duty_runs SET ended_at = $3 WHERE duty_id = $1 AND tick = $2 AND ended_at IS NULL`, [d, new Date(tick).toISOString(), new Date(now).toISOString()]);
    }),
    lost: (o, now) => db.withTenant(o, async (q) => {
      const at = new Date(now).toISOString();
      const gone = (await q(`UPDATE duty_runs SET ended_at = $1 WHERE ended_at IS NULL AND lease_until <= $1 AND attempts >= $2 RETURNING duty_id, tick, missed, attempts`, [at, MAX_RUNS])).rows;
      const again = (await q(`UPDATE duty_runs SET attempts = attempts + 1, lease_until = $2 WHERE ended_at IS NULL AND lease_until <= $1 RETURNING duty_id, tick, missed, attempts`, [at, new Date(now + LEASE_MS).toISOString()])).rows;
      const row = (more: boolean) => (r: any): LostRun => ({ duty: r.duty_id, tick: new Date(r.tick).getTime(), missed: r.missed, attempt: r.attempts, again: more });
      return [...gone.map(row(false)), ...again.map(row(true))];
    }),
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
