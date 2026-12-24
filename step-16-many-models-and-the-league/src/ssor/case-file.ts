// The case file (the book's SSoR): one append-only record per matter (for slice 2, one shop's month of udhaar).
// Follows the core rules of the SSoR design (an idea, not a spec; built small here, no package):
// - append-only: corrections supersede, nothing is edited;
// - origin assigned here from the source, never passed in by the writer;
// - two times: validAt (when it was true) and recordedAt (when we recorded it);
// - decisions name what they read and the KSoR document versions relied on, recorded BEFORE the action;
// - DSoR evidence enters by ID only; the case file never authorizes an action.
import { randomUUID } from "node:crypto";
import type { TenantContext } from "../dsor/types.ts";

export type Origin = "observed" | "confirmed" | "reported" | "inferred";
export type RecordType = "episode" | "claim" | "decision";
export type CaseRecord = {
  id: string;
  matterId: string;
  type: RecordType;
  origin: Origin;
  body: Record<string, unknown>;
  validAt: string;
  recordedAt: string;
  supersedes?: string;
  recordedBy: string;
};
export type DecisionBody = { action: string; read: string[]; ksor: { doc: string; version: string }[] };

/** The storage underneath: it takes a fully formed record. Only the CaseFile below decides origins. */
export interface CaseStore {
  openMatter(ctx: TenantContext, matterId: string, kind: string): Promise<boolean>;
  hasMatter(ctx: TenantContext, matterId: string): Promise<boolean>;
  append(ctx: TenantContext, r: Omit<CaseRecord, "recordedAt">): Promise<void>;
  list(ctx: TenantContext, matterId: string): Promise<CaseRecord[]>;
}

export function caseFileOver(store: CaseStore) {
  async function add(ctx: TenantContext, matterId: string, type: RecordType, origin: Origin, body: object, validAt: string, supersedes?: string) {
    if (!(await store.hasMatter(ctx, matterId))) throw new Error(`no matter ${matterId} in this company`);
    const id = randomUUID();
    await store.append(ctx, { id, matterId, type, origin, body: { ...body }, validAt: new Date(validAt).toISOString(), recordedBy: ctx.userId, ...(supersedes ? { supersedes } : {}) });
    return id;
  }
  return {
    openMatter: (ctx: TenantContext, matterId: string, kind: string) => store.openMatter(ctx, matterId, kind),
    /** From the system that is the authority (the DSoR door). Evidence by ID, never retyped. */
    observed: (ctx: TenantContext, m: string, body: { what: string; evidenceId: string }, validAt: string) => add(ctx, m, "episode", "observed", body, validAt),
    /** A person with authority said so (the signed-in owner). */
    confirmedByPerson: (ctx: TenantContext, m: string, body: { what: string }, validAt: string) => add(ctx, m, "claim", "confirmed", body, validAt),
    /** Anyone else (a customer's message, an email). */
    reported: (ctx: TenantContext, m: string, body: { what: string }, validAt: string) => add(ctx, m, "claim", "reported", body, validAt),
    /** A model's inference. */
    inferred: (ctx: TenantContext, m: string, body: { what: string }, validAt: string) => add(ctx, m, "claim", "inferred", body, validAt),
    /** Recorded before the action it describes. */
    decision: (ctx: TenantContext, m: string, body: DecisionBody, validAt: string) => add(ctx, m, "decision", "inferred", body, validAt),
    /** A correction: a new record that supersedes `oldId`, with the origin of its own source. */
    correct: (ctx: TenantContext, m: string, oldId: string, origin: "reported" | "inferred", body: { what: string }, validAt: string) => add(ctx, m, "claim", origin, body, validAt, oldId),
    history: (ctx: TenantContext, m: string) => store.list(ctx, m),
    /** What stands now: every record not superseded by a later one. */
    async current(ctx: TenantContext, m: string) {
      const all = await store.list(ctx, m);
      const gone = new Set(all.map((r) => r.supersedes).filter(Boolean));
      return all.filter((r) => !gone.has(r.id));
    },
  };
}
export type CaseFile = ReturnType<typeof caseFileOver>;

export function createMemoryCaseFile(): CaseFile {
  const matters = new Map<string, Set<string>>();
  const records = new Map<string, CaseRecord[]>();
  let tick = Date.now();
  return caseFileOver({
    async openMatter(ctx, matterId) {
      const s = matters.get(ctx.companyId) ?? (matters.set(ctx.companyId, new Set()), matters.get(ctx.companyId)!);
      if (s.has(matterId)) return false;
      s.add(matterId);
      return true;
    },
    async hasMatter(ctx, matterId) {
      return matters.get(ctx.companyId)?.has(matterId) ?? false;
    },
    async append(ctx, r) {
      const list = records.get(ctx.companyId) ?? (records.set(ctx.companyId, []), records.get(ctx.companyId)!);
      tick = Math.max(tick + 1, Date.now());
      list.push(structuredClone({ ...r, recordedAt: new Date(tick).toISOString() }));
    },
    async list(ctx, matterId) {
      return (records.get(ctx.companyId) ?? []).filter((r) => r.matterId === matterId).map((r) => structuredClone(r));
    },
  });
}
