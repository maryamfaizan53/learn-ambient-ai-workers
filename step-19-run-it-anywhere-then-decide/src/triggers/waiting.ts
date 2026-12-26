// Step 10: work that stopped at a limit (or while the worker was switched off) is taken up again when there is room. Each
// Cron wake looks at what waits: the envelope is opened again with the same checks as the first time (the signature, the
// company, the principal), claimed again, and handled once. What stops again goes on waiting, with no second notice.
import type { Meter } from "../identity/spending.ts";
import { spendKeyOf } from "../identity/spending.ts";
import { DUTY as BILLS } from "../duties/bills.ts";
import type { Records } from "../records/index.ts";
import { NEEDED_SOURCES, BROKEN } from "../sources/broken.ts";
import type { Kind } from "../allowance/plan.ts";
import { open } from "./envelope.ts";
import { local } from "./schedule.ts";
import { handleOne, StillProcessing, type IntakeDeps } from "./intake.ts";

const dailyLook = (now: string) => { const t = local(Date.parse(now), "Asia/Karachi").hhmm; return t >= "08:00" && t < "08:15"; };

/** Room for at least one small model call: below this there is no point in starting. */
const SMALL_CALL_USD = 0.005;

export async function resumeWaiting(tenant: string, d: IntakeDeps & { records: Records; meter: Meter; /** Step 18: are there checks left this month? */ checksLeft?: (tenant: string, kind: Kind, now: string) => Promise<boolean> }): Promise<{ resumed: number; still: number }> {
  const out = { resumed: 0, still: 0 };
  if (d.principalOf && (await d.principalOf(tenant))?.status !== "on") return out;
  const waiting = await d.records.waiting(tenant);
  // Step 15: while no model may do the work, nothing is taken up: a first call that works would be paid for every wake.
  if (waiting.length && d.modelReady && !(await d.modelReady(tenant))) return { resumed: 0, still: waiting.length };
  // Step 19: what waits for a broken source is tried again only when every source a bill needs reads, so no model is paid on every wake.
  let reads: boolean | undefined;
  const sourcesRead = async () => (reads ??= await (async () => { const s = (await d.billsFor(tenant)).sources, at = d.now(); return Promise.all(NEEDED_SOURCES.map((t) => s.call(t, { as_of: at }))).then(() => true, () => false); })());
  for (const w of waiting) {
    if (w.why.startsWith(BROKEN) && !(await sourcesRead())) {
      out.still++;
      continue;
    }
    const opened = await open(w.envelope, d.signingKey, d.isTenant);
    if (!opened.ok || opened.envelope.tenant !== tenant) {
      out.still++; // kept for a person to look at, never handled
      continue;
    }
    const source = String((opened.envelope.item as { source_id?: string }).source_id ?? opened.envelope.source_event_id);
    const room = await d.meter.room({ companyId: tenant, duty: opened.envelope.duty ?? BILLS, spendKey: spendKeyOf(source), kind: "model", service: "resume", maxUsd: SMALL_CALL_USD });
    if (!room.ok) {
      out.still++;
      continue;
    }
    // Step 18: with no checks left, what waits is looked at by code once a day, at 08:00: a bill it names may be due by now.
    if (d.checksLeft && w.why.startsWith("allowance: ") && !dailyLook(d.now()) && !(await d.checksLeft(tenant, opened.envelope.kind === "message" ? "email" : "monitoring", d.now()))) {
      out.still++;
      continue;
    }
    try {
      if ((await handleOne(opened.envelope, d)) === "waiting") out.still++;
      else {
        await d.records.resumed(tenant, w.eventKey, d.now());
        out.resumed++;
      }
    } catch (e) {
      if (!(e instanceof StillProcessing)) throw e;
      out.still++; // its first claim hasn't run out yet: the next wake
    }
  }
  return out;
}
