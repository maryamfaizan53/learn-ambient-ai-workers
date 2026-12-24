// Step 5: discovery, work the owner didn't assign. It reads only the sources her active duties watch (finding work is
// never a reason to open a new source), starts nothing, and returns two kinds of finding:
//   - a follow-up for the morning brief: a supplier's question nobody answered, older than the threshold (never an alert);
//   - a proposed duty: a pattern no duty covers, with the event IDs behind it, status `proposed`, level 1.
// Only the owner turns a proposal into a duty (src/duties/duties.ts confirm); a declined one isn't raised again before
// the date she gave. The thresholds are the founder's (discovery-thresholds.ts).
import { DEFAULTS, readBack, type DutySpec } from "./schema.ts";
import type { DutyRow, DutyStore } from "./store.ts";
import type { SourceItem, SourcesClient, SourceTool } from "../sources/client.ts";

export type Thresholds = { status: "pending-design-call" | "decided"; question_age_days: number; pattern_months: number; large_bill_pkr: number; payroll_window_days: number };
export type FollowUp = { kind: "unanswered-question"; source_id: string; from: string; asked_on: string; age_days: number; text: string };
export type Proposal = { spec: DutySpec; evidence: string[]; readBack: string };
export type Findings = { followUps: FollowUp[]; proposals: Proposal[]; read: SourceTool[]; skipped?: string };

const TOOL: Record<DutySpec["sources"][number], SourceTool> = { mail: "mail_search", bank: "bank_transactions", calendar: "calendar_list", documents: "documents_read" };
const day = (at: string) => new Date(Date.parse(at) + 5 * 3600_000).toISOString().slice(0, 10);
const days = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
const domain = (from: unknown) => String(from ?? "").split("@")[1]?.toLowerCase() ?? "";

export async function discover(args: { orgId: string; owner: string; duties: DutyRow[]; sources: SourcesClient; now: string; t: Thresholds; ownerDomains: string[] }): Promise<Findings> {
  const { duties, sources, now, t } = args;
  if (t.status !== "decided") return { followUps: [], proposals: [], read: [], skipped: "the discovery thresholds are a pending design call" };
  const active = duties.filter((d) => d.status === "active");
  const watched = [...new Set(active.flatMap((d) => d.spec.sources))];
  const read = watched.map((s) => TOOL[s]);
  const items: (SourceItem & { kind?: string })[] = (await Promise.all(read.map((tool) => sources.call(tool, { as_of: now })))).flat();

  // Follow-ups: a supplier's question with no reply from the company, older than the threshold.
  const followUps: FollowUp[] = [];
  if (watched.includes("mail")) {
    const replies = new Set(items.filter((i) => args.ownerDomains.includes(domain(i.from)) && i.in_reply_to).map((i) => String(i.in_reply_to)));
    for (const m of items.filter((i) => i.message_id && !args.ownerDomains.includes(domain(i.from)) && !i.routine && /\?/.test(`${i.summary} ${i.content ?? ""}`))) {
      const age = days(day(m.at), day(now));
      if (age >= t.question_age_days && !replies.has(String(m.message_id)) && !followUps.some((f) => f.source_id === m.source_id)) followUps.push({ kind: "unanswered-question", source_id: m.source_id, from: String(m.from), asked_on: day(m.at), age_days: age, text: m.summary });
    }
  }

  // Patterns: a supplier's large bills falling due in payroll week, in enough months, that no duty plans for.
  const proposals: Proposal[] = [];
  if (watched.includes("documents")) {
    const payrolls = items.filter((i) => /payroll/.test(i.source_id) && i.due).map((i) => String(i.due));
    const bills = items.filter((i) => /-doc-/.test(i.source_id) && i.due && (i.amount as { amount?: number } | undefined)?.amount && !/payroll|forecast|payment-run/.test(i.source_id));
    const bySupplier = new Map<string, { months: Set<string>; evidence: string[] }>();
    for (const b of bills) {
      const amount = (b.amount as { amount: number }).amount;
      const near = payrolls.some((p) => Math.abs(days(p, String(b.due))) <= t.payroll_window_days);
      if (amount < t.large_bill_pkr || !near) continue;
      const supplier = String(b.supplier ?? b.summary.split(" invoice")[0]).trim();
      const e = bySupplier.get(supplier) ?? { months: new Set(), evidence: [] };
      e.months.add(String(b.due).slice(0, 7));
      e.evidence.push(b.source_id);
      for (const p of items.filter((i) => /payroll/.test(i.source_id) && String(i.due).slice(0, 7) === String(b.due).slice(0, 7))) if (!e.evidence.includes(p.source_id)) e.evidence.push(p.source_id);
      bySupplier.set(supplier, e);
    }
    for (const [supplier, e] of bySupplier) {
      if (e.months.size < t.pattern_months) continue;
      const id = `plan-${supplier.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-payroll-week`.slice(0, 48);
      const existing = duties.find((d) => d.id === id);
      if (existing && existing.status !== "declined") continue; // proposed, active, paused or cancelled: already decided or waiting
      if (existing?.raiseAgainAfter && day(now) < existing.raiseAgainAfter) continue;
      const spec: DutySpec = {
        ...DEFAULTS,
        id,
        kind: "payroll-week-bills",
        title: `Plan ${supplier}'s large bills around payroll`,
        owner: args.owner,
        instruction: `${supplier}'s bills of Rs ${t.large_bill_pkr.toLocaleString("en-US")} or more have fallen due in payroll week in ${e.months.size} months (${[...e.months].sort().join(", ")}). A week before each one, check payroll stays covered and prepare options.`,
        sources: ["bank", "documents"],
        events: ["document-change", "bank-row"],
        scope: { from_domains: ["*"], min_amount_pkr: t.large_bill_pkr, ignore_routine: true },
        notify: "brief-only",
        target_level: 1,
      };
      proposals.push({ spec, evidence: e.evidence, readBack: readBack(spec, "proposed") });
    }
  }
  return { followUps, proposals, read };
}

/** Records each proposal as a duty with status `proposed`, proposed by the worker, with its evidence. Starts nothing. */
export async function recordProposals(store: DutyStore, orgId: string, proposals: Proposal[]): Promise<string[]> {
  const made: string[] = [];
  for (const p of proposals) {
    const existing = await store.get(orgId, p.spec.id);
    if (existing?.status === "declined") {
      // raised again after the date the owner gave: a new pending version and back to proposed
      await store.addPending(orgId, p.spec.id, { spec: p.spec, requestedBy: "worker", request: "discovery", readBack: p.readBack });
      await store.setStatus(orgId, p.spec.id, "proposed", null);
      made.push(p.spec.id);
    } else if (await store.create(orgId, { spec: p.spec, status: "proposed", proposedBy: "worker", evidence: p.evidence }, { spec: p.spec, requestedBy: "worker", request: "discovery", readBack: p.readBack })) made.push(p.spec.id);
  }
  return made;
}

