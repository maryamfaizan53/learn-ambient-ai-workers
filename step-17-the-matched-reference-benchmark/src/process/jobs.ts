// Long work as jobs (step 23). A job is a Workflow run; its id is the task handle the chat sees.
// Every method takes the verified tenant, and a job id that is not this company's is "not found".
import type { TenantContext } from "../dsor/types.ts";
import { closeId } from "./udhaar-close.ts";

export type JobStatus = "queued" | "running" | "waiting" | "complete" | "errored" | "terminated" | "unknown";
export interface Jobs {
  startClose(ctx: TenantContext, period: string): Promise<{ jobId: string }>;
  status(ctx: TenantContext, jobId: string): Promise<{ jobId: string; status: JobStatus } | null>;
  /** Delivers the owner's confirmation to a waiting close (the same event the signed link sends). */
  ownerConfirmed(ctx: TenantContext, jobId: string): Promise<void>;
}

/** A job id belongs to a company only if we made it for that company (closeId). Never trust an id from the chat. */
export const ownsJob = (ctx: TenantContext, jobId: string) => jobId.startsWith(`company-${ctx.companyId}-close-`) && /^company-[A-Za-z0-9_-]+-close-\d{4}-\d{2}$/.test(jobId);

export type JobEvent = { companyId: string; jobId: string; status: JobStatus; at: string }; // no record contents, ever
export interface JobEvents {
  publish(e: JobEvent): Promise<void>;
  subscribe(companyId: string, fn: (e: JobEvent) => void): () => void;
}
export function createMemoryJobEvents(): JobEvents {
  const subs = new Map<string, Set<(e: JobEvent) => void>>();
  return {
    async publish(e) { for (const fn of subs.get(e.companyId) ?? []) fn({ companyId: e.companyId, jobId: e.jobId, status: e.status, at: e.at }); },
    subscribe(companyId, fn) {
      if (!subs.has(companyId)) subs.set(companyId, new Set());
      subs.get(companyId)!.add(fn);
      return () => subs.get(companyId)!.delete(fn);
    },
  };
}

/** Fake jobs for tests: records starts and confirmations; status is set by the test. */
export function createFakeJobs(events?: JobEvents) {
  const runs = new Map<string, JobStatus>();
  const confirmations: Array<{ jobId: string; userId: string }> = [];
  const jobs: Jobs & { set(id: string, s: JobStatus): Promise<void>; confirmations: typeof confirmations } = {
    async startClose(ctx, period) {
      const jobId = closeId(ctx.companyId, period);
      if (!runs.has(jobId)) { runs.set(jobId, "running"); await events?.publish({ companyId: ctx.companyId, jobId, status: "running", at: new Date().toISOString() }); }
      return { jobId };
    },
    async status(ctx, jobId) {
      if (!ownsJob(ctx, jobId) || !runs.has(jobId)) return null;
      return { jobId, status: runs.get(jobId)! };
    },
    async ownerConfirmed(ctx, jobId) {
      if (!ownsJob(ctx, jobId)) throw new Error("not found");
      confirmations.push({ jobId, userId: ctx.userId });
    },
    async set(id, s) { runs.set(id, s); const companyId = id.replace(/^company-(.*)-close-.*$/, "$1"); await events?.publish({ companyId, jobId: id, status: s, at: new Date().toISOString() }); },
    confirmations,
  };
  return jobs;
}
