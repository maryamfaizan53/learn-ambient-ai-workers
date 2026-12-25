// Step 14: the gate before anything happens on a company's computer. It denies unless all of it holds now: the worker is
// on, the duty is active and not stopped, the tool is one of the five, the job is one this company's file gives this duty,
// and the file is in the working folder. What isn't listed is denied. Nothing here can approve or pay.
import { computerFileOf, type CompanyComputer, type Job } from "../computer/company-file.ts";
import { isFile } from "../computer/folder.ts";
import type { TenantDb } from "../db/types.ts";
import type { DutyStore } from "../duties/store.ts";
import { principalOf } from "../identity/principals.ts";
import { activeStops, whyStopped } from "../stops/stops.ts";

export const COMPUTER_TOOLS = ["start_computer", "run_job", "read_file", "save_folder", "stop_computer"] as const;
export type ComputerTool = (typeof COMPUTER_TOOLS)[number];
export type ComputerRequest = { tenant: string; duty: string; task: string; tool: string; job?: string; month?: string; name?: string };

export async function authorizeComputer(d: { db: TenantDb; duties: Pick<DutyStore, "get">; now(): string; file?: CompanyComputer }, r: ComputerRequest): Promise<{ ok: true; job?: Job } | { ok: false; reason: string }> {
  const no = (reason: string) => ({ ok: false as const, reason });
  if (!(COMPUTER_TOOLS as readonly string[]).includes(r.tool)) return no(`"${r.tool}" isn't something my computer does`);
  // Stopping is always allowed: it is never the unsafe side.
  if (r.tool === "stop_computer") return { ok: true };
  const p = await principalOf(d.db, r.tenant);
  if (!p || p.status !== "on") return no("I am switched off at this company");
  if ((await d.duties.get(r.tenant, r.duty))?.status !== "active") return no("this duty isn't active");
  const why = whyStopped(await activeStops(d.db, r.tenant, d.now()), r.duty, r.task);
  if (why) return no(why);
  const file = d.file ?? computerFileOf(r.tenant);
  const jobs = Object.hasOwn(file.jobs, r.duty) ? file.jobs[r.duty] : [];
  if (!jobs.length) return no("this duty has no computer at this company");
  if (r.tool === "run_job") {
    const job = jobs.find((j) => j === r.job);
    return job ? { ok: true, job } : no("that isn't one of the approved scripts, and I run nothing else");
  }
  if (r.tool === "read_file" && !isFile(r.month ?? "", r.name ?? "")) return no("that isn't a file in the working folder");
  return { ok: true };
}
