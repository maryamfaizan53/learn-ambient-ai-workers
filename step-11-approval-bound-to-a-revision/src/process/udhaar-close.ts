// The month-end udhaar close (founder's choice 2-d, 13 Dec 2026: a Cron starts a Workflow).
// Each step is saved by Workflows; a rerun after a crash skips finished steps. The case file records what
// was read and the decision BEFORE the summary goes out; the owner's check waits with no code running.
import type { Authority } from "../dsor/authority.ts";
import type { Door } from "../dsor/door.ts";
import type { TenantContext } from "../dsor/types.ts";
import type { CaseFile } from "../ssor/case-file.ts";

/** The part of Cloudflare's WorkflowStep this process uses (so it can be tested without workerd). */
export interface Step {
  do<T>(name: string, fn: () => Promise<T>): Promise<T>;
  waitForEvent<T>(name: string, opts: { type: string; timeout: string }): Promise<{ payload: T }>;
}
export type CloseDeps = {
  door: Door;
  authority: Authority;
  caseFile: CaseFile;
  /** Sends a message to the shop's owner; must be idempotent by `key`. */
  notify(ctx: TenantContext, key: string, text: string): Promise<void>;
  /** Step 20: a signed link the owner opens to confirm (a chat reply never approves). Optional until wired. */
  approvalLink?(companyId: string, instanceId: string): Promise<string | undefined>;
  now(): Date;
};
export type CloseParams = { companyId: string; period: string }; // period: yyyy-mm
export type OwnerCheck = { answer: string; userId: string };

// Workflow instance ids allow only letters, digits, '-' and '_' (max 100), so no colons here
// (checked 13 Dec 2026, developers.cloudflare.com/workflows/reference/limits).
export const closeId = (companyId: string, period: string) => `company-${companyId}-close-${period}`;
export const OWNER_CHECK_WAIT = "3 days"; // Claude's default; the founder may change it

const KARACHI_MS = 5 * 3600 * 1000;
/** True when `at` falls on the last calendar day of a month in Karachi time (UTC+5, no DST). */
export function isLastDayInKarachi(at: Date): boolean {
  const k = new Date(at.getTime() + KARACHI_MS);
  const tomorrow = new Date(k.getTime() + 24 * 3600 * 1000);
  return tomorrow.getUTCMonth() !== k.getUTCMonth();
}
export function karachiPeriod(at: Date): string {
  return new Date(at.getTime() + KARACHI_MS).toISOString().slice(0, 7);
}

const YES = new Set(["haan", "han", "ji", "ji haan", "yes", "sahi", "sahi hai", "theek hai"]);

export async function runUdhaarClose(step: Step, deps: CloseDeps, params: CloseParams) {
  const id = closeId(params.companyId, params.period);
  const system: TenantContext = { companyId: params.companyId, userId: "system:close" };
  const matter = `udhaar-close:${params.period}`;

  const balances = await step.do("read balances", async () => {
    await deps.caseFile.openMatter(system, matter, "udhaar-close");
    const b = await deps.door.balances(system); // the door checks the system role: read-only
    await deps.caseFile.observed(system, matter, { what: `balances read for ${params.period}`, evidenceId: `dsor:udhaar_balances@${b.asOf}` }, b.asOf);
    return b;
  });

  await step.do("decide to send summary", async () => {
    await deps.caseFile.decision(system, matter, {
      action: "send the month's udhaar summary to the owner for checking",
      read: [`dsor:udhaar_balances@${balances.asOf}`],
      ksor: [], // no expert rule is approved yet (step 8); when one is, name it and its version here
    }, deps.now().toISOString());
    return true;
  });

  await step.do("send summary", async () => {
    const lines = balances.balances.map((b) => `${b.name}: Rs ${b.balance}`);
    const link = deps.approvalLink ? await deps.approvalLink(params.companyId, id) : undefined;
    const ask = link ? `Sahi hai to ye link khol kar 'Theek hai' dabayein: ${link}\nGhalat hai to 'nahi' likhein.` : "Sahi hai? 'haan' ya 'nahi' likhein.";
    const text = `${params.period} ka udhaar hisaab:\n${lines.join("\n") || "Koi udhaar baaki nahi."}\n${ask}`;
    await deps.notify(system, `${id}:summary`, text);
    return true;
  });

  let check: OwnerCheck;
  try {
    check = (await step.waitForEvent<OwnerCheck>("owner check", { type: "owner-check", timeout: OWNER_CHECK_WAIT })).payload;
  } catch {
    await step.do("record no answer", async () => {
      await deps.caseFile.inferred(system, matter, { what: `no answer from the owner within ${OWNER_CHECK_WAIT}` }, deps.now().toISOString());
      return true;
    });
    return { status: "no_answer" as const };
  }

  // The event's sender is not trusted: the user it names must be the shop's owner, re-checked now.
  const role = await step.do("check who answered", async () => (await deps.authority.roleOf(params.companyId, check.userId)) ?? "none");
  if (role !== "owner") return { status: "refused_event" as const };

  if (!YES.has(check.answer.trim().toLowerCase())) {
    await step.do("record owner said no", async () => {
      await deps.caseFile.reported({ companyId: params.companyId, userId: check.userId }, matter, { what: "owner said the summary is not right" }, deps.now().toISOString());
      return true;
    });
    return { status: "owner_said_no" as const };
  }

  await step.do("record owner confirmed", async () => {
    await deps.caseFile.confirmedByPerson({ companyId: params.companyId, userId: check.userId }, matter, { what: `owner confirmed the ${params.period} udhaar balances` }, deps.now().toISOString());
    return true;
  });
  await step.do("send report", async () => {
    await deps.notify(system, `${id}:report`, `${params.period} ka udhaar hisaab band ho gaya. Shukriya.`);
    return true;
  });
  return { status: "closed" as const };
}
