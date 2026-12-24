// Step 14: one computer file per company: which approved jobs each duty may run, the limits, and the hosts its computer may
// reach. Validated when the Worker loads. A company with no file has no job, so its computer never starts.
import { z } from "zod";
import { SUNRISE } from "./companies/sunrise-bakery.ts";
import { CRESCENT } from "./companies/crescent-sweets.ts";

/** The approved scripts, by name. Each is a file in computer/jobs/, reviewed like any code and built into the image. */
export const JOBS = ["reconcile-bank"] as const;
export type Job = (typeof JOBS)[number];
export const CompanyComputer = z.strictObject({
  orgId: z.string().regex(/^[a-z0-9-]{3,64}$/),
  name: z.string().min(2),
  /** No duty needs a host, so none can be listed. The first one that does also needs an entrypoint here that adds its key. */
  hosts: z.array(z.string()).max(0),
  jobs: z.record(z.string().regex(/^[a-z0-9-]{3,48}$/), z.array(z.enum(JOBS))),
  limits: z.strictObject({ job_seconds: z.number().int().min(1).max(300), run_minutes: z.number().int().min(1).max(30), output_bytes: z.number().int().min(1).max(5_000_000) }),
  /** Whose statement goes into the close (step 13's portal). */
  supplierPortal: z.string().nullable(),
});
export type CompanyComputer = z.infer<typeof CompanyComputer>;

const FILES = new Map([SUNRISE, CRESCENT].map((f) => { const c = CompanyComputer.parse(f); return [c.orgId, c] as const; }));
export const computerFileOf = (orgId: string): CompanyComputer =>
  FILES.get(orgId) ?? { orgId, name: orgId, hosts: [], jobs: {}, limits: { job_seconds: 1, run_minutes: 1, output_bytes: 1 }, supplierPortal: null };
