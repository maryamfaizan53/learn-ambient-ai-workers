// The duty record: `duties` and its append-only `duty_versions` (migrations 026, 027). Only src/duties/ writes them.
// The tenant always comes from the verified identity, set per transaction for row-level security.
import { liftTx, stopTx } from "../stops/stops.ts";
import type { TenantDb } from "../db/types.ts";
import { DutySpec, type DutyStatus } from "./schema.ts";

export type DutyRow = { id: string; owner: string; status: DutyStatus; currentVersion: number; proposedBy: "owner" | "accountant" | "worker"; evidence: string[]; raiseAgainAfter: string | null; spec: DutySpec; /** When the owner said yes to the current version; null while it waits. */ confirmedAt: string | null };
export type VersionRow = { version: number; spec: DutySpec; state: "pending-confirmation" | "applied" | "superseded" | "rejected"; requestedBy: string; confirmedBy: string | null; request: string; readBack: string };

export interface DutyStore {
  get(orgId: string, id: string): Promise<DutyRow | undefined>;
  list(orgId: string): Promise<DutyRow[]>;
  versions(orgId: string, id: string): Promise<VersionRow[]>;
  /** A new duty with its first version pending (status draft or proposed). False if the ID exists. */
  create(orgId: string, d: { spec: DutySpec; status: "draft" | "proposed"; proposedBy: DutyRow["proposedBy"]; evidence: string[] }, v: Omit<VersionRow, "version" | "state" | "confirmedBy">): Promise<boolean>;
  addPending(orgId: string, id: string, v: Omit<VersionRow, "version" | "state" | "confirmedBy">): Promise<number>;
  /** Applies a pending version: it becomes current, the one before is superseded, and the duty takes `status`. */
  apply(orgId: string, id: string, version: number, confirmedBy: string, status: DutyStatus, at: string): Promise<boolean>;
  setStatus(orgId: string, id: string, status: DutyStatus, raiseAgainAfter?: string | null): Promise<void>;
}

const clone = <T>(x: T): T => structuredClone(x);

export function createMemoryDutyStore(): DutyStore {
  type Row = Omit<DutyRow, "spec">;
  const orgs = new Map<string, Map<string, { row: Row; versions: VersionRow[] }>>();
  const org = (o: string) => orgs.get(o) ?? orgs.set(o, new Map()).get(o)!;
  const view = (r: { row: Omit<DutyRow, "spec">; versions: VersionRow[] }): DutyRow => clone({ ...r.row, spec: r.versions.find((v) => v.version === r.row.currentVersion)!.spec });
  return {
    async get(o, id) {
      const r = org(o).get(id);
      return r && view(r);
    },
    async list(o) {
      return [...org(o).values()].map(view);
    },
    async versions(o, id) {
      return clone(org(o).get(id)?.versions ?? []);
    },
    async create(o, d, v) {
      if (org(o).has(d.spec.id)) return false;
      org(o).set(d.spec.id, { row: { id: d.spec.id, owner: d.spec.owner, status: d.status, currentVersion: 1, proposedBy: d.proposedBy, evidence: d.evidence, raiseAgainAfter: null, confirmedAt: null }, versions: [{ ...clone(v), version: 1, state: "pending-confirmation", confirmedBy: null }] });
      return true;
    },
    async addPending(o, id, v) {
      const r = org(o).get(id);
      if (!r) throw new Error(`no duty ${id}`);
      for (const x of r.versions) if (x.state === "pending-confirmation") x.state = "rejected"; // one pending change at a time
      const n = r.versions.length + 1;
      r.versions.push({ ...clone(v), version: n, state: "pending-confirmation", confirmedBy: null });
      return n;
    },
    async apply(o, id, version, by, status, at) {
      const r = org(o).get(id);
      const v = r?.versions.find((x) => x.version === version);
      if (!r || !v || v.state !== "pending-confirmation") return false;
      for (const x of r.versions) if (x.state === "applied") x.state = "superseded";
      v.state = "applied";
      v.confirmedBy = by;
      r.row.currentVersion = version;
      r.row.status = status;
      r.row.confirmedAt = at;
      return true;
    },
    async setStatus(o, id, status, after) {
      const r = org(o).get(id);
      if (!r) throw new Error(`no duty ${id}`);
      r.row.status = status;
      if (after !== undefined) r.row.raiseAgainAfter = after;
    },
  };
}

const vrow = (r: any): VersionRow => ({ version: r.version, spec: DutySpec.parse(r.spec), state: r.state, requestedBy: r.requested_by, confirmedBy: r.confirmed_by, request: r.request, readBack: r.read_back });

export function createNeonDutyStore(db: TenantDb): DutyStore {
  const load = async (q: any, id: string): Promise<DutyRow | undefined> => {
    const d = (await q(`SELECT * FROM duties WHERE id = $1`, [id])).rows[0];
    if (!d) return undefined;
    const v = (await q(`SELECT spec, state, coalesce(confirmed_at, created_at) AS since FROM duty_versions WHERE duty_id = $1 AND version = $2`, [id, d.current_version])).rows[0];
    return { id: d.id, owner: d.owner_id, status: d.status, currentVersion: d.current_version, proposedBy: d.proposed_by, evidence: d.evidence, raiseAgainAfter: d.raise_again_after ? new Date(d.raise_again_after).toISOString().slice(0, 10) : null, spec: DutySpec.parse(v.spec), confirmedAt: v.state === "applied" ? new Date(v.since).toISOString() : null };
  };
  const insertVersion = (q: any, id: string, n: number, v: Omit<VersionRow, "version" | "state" | "confirmedBy">) =>
    q(`INSERT INTO duty_versions (org_id, duty_id, version, spec, state, requested_by, request, read_back) VALUES (current_setting('app.company_id', true), $1, $2, $3, 'pending-confirmation', $4, $5, $6)`, [id, n, JSON.stringify(v.spec), v.requestedBy, v.request, v.readBack]);
  return {
    get: (o, id) => db.withTenant(o, (q) => load(q, id)),
    list: (o) =>
      db.withTenant(o, async (q) => {
        const out: DutyRow[] = [];
        for (const r of (await q(`SELECT id FROM duties ORDER BY created_at, id`)).rows) out.push((await load(q, r.id))!);
        return out;
      }),
    versions: (o, id) => db.withTenant(o, async (q) => (await q(`SELECT * FROM duty_versions WHERE duty_id = $1 ORDER BY version`, [id])).rows.map(vrow)),
    create: (o, d, v) =>
      db.withTenant(o, async (q) => {
        const ins = await q(`INSERT INTO duties (org_id, id, instruction, owner_id, status, current_version, proposed_by, evidence) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, 1, $5, $6) ON CONFLICT DO NOTHING RETURNING id`, [d.spec.id, d.spec.instruction, d.spec.owner, d.status, d.proposedBy, JSON.stringify(d.evidence)]);
        if (!ins.rows.length) return false;
        await insertVersion(q, d.spec.id, 1, v);
        return true;
      }),
    addPending: (o, id, v) =>
      db.withTenant(o, async (q) => {
        const n = (await q(`SELECT max(version) AS n FROM duty_versions WHERE duty_id = $1`, [id])).rows[0]?.n;
        if (n === null || n === undefined) throw new Error(`no duty ${id}`);
        await q(`UPDATE duty_versions SET state = 'rejected' WHERE duty_id = $1 AND state = 'pending-confirmation'`, [id]);
        await insertVersion(q, id, n + 1, v);
        return n + 1;
      }),
    apply: (o, id, version, by, status, at) =>
      db.withTenant(o, async (q) => {
        const ok = (await q(`UPDATE duty_versions SET state = 'applied', confirmed_by = $3, confirmed_at = $4 WHERE duty_id = $1 AND version = $2 AND state = 'pending-confirmation' RETURNING version`, [id, version, by, at])).rows.length === 1;
        if (!ok) return false;
        await q(`UPDATE duty_versions SET state = 'superseded' WHERE duty_id = $1 AND state = 'applied' AND version <> $2`, [id, version]);
        const before = await load(q, id);
        await q(`UPDATE duties SET current_version = $2, status = $3 WHERE id = $1`, [id, version, status]);
        // Step 12: a source she took off a duty is a stop record, in this same transaction; one she puts back lifts it.
        const now = (await load(q, id))!.spec.sources as string[], had = (before?.spec.sources ?? []) as string[];
        for (const s of had.filter((x) => !now.includes(x))) await stopTx(q, { scope: "connector", target: s, duty: id, why: "taken off this duty by its owner", setBy: by, at, until: null });
        for (const s of now.filter((x) => !had.includes(x))) await liftTx(q, "connector", by, at, { target: s, duty: id });
        return true;
      }),
    setStatus: (o, id, status, after) =>
      db.withTenant(o, async (q) => {
        if (after === undefined) await q(`UPDATE duties SET status = $2 WHERE id = $1`, [id, status]);
        else await q(`UPDATE duties SET status = $2, raise_again_after = $3 WHERE id = $1`, [id, status, after]);
      }),
  };
}
