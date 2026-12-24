// Step 11's test world: the reference day up to 08:45 (the Monday ask is on revision 2), with the sandbox's own MCP
// servers in memory: the reading one for the worker, and the acting one that only the policy gets. Nothing is mocked in
// between, so a test changes the sources or breaks the connection, never the gate.
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport, type McpServer } from "@modelcontextprotocol/server";
import { buildActionsServer, buildSourcesServer } from "../../sources/src/server.ts";
import { memorySandbox } from "../../sources/src/sandbox.ts";
import type { Tenant } from "../../src/contracts/fixtures.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { NADIA_DUTIES } from "../../src/duties/nadia.ts";
import type { InboxRole } from "../../src/inbox/views.ts";
import { approve, show } from "../../src/policy/approve.ts";
import { authorize, type PolicyDeps, type Request } from "../../src/policy/authorize.ts";
import { actionsClient, type ActionsClient } from "../../src/policy/sandbox.ts";
import type { StandingRule } from "../../src/policy/standing.ts";
import { sourcesClient, type SourceItem, type SourcesClient } from "../../src/sources/client.ts";
import { TEST_INTRODUCTION } from "../identity/harness.ts";
import { CS, SB, world } from "../triggers/world.ts";

export { CS, SB };
export const T = (hm: string, day = "2027-03-03") => `${day}T${hm}:00+05:00`;
export const ASK = "ask-pay-monday-8-march";
export const NADIA = { companyId: SB, userId: "u-nadia", role: "owner" as const };
export const IMRAN = { companyId: SB, userId: "u-imran", role: "accountant" as const };
export const VIEWER = { companyId: SB, userId: "u-bilal", role: "viewer" as const };
export const SANA = { companyId: CS, userId: "u-sana", role: "owner" as const };

/** For the cases that test how a grant works. The founder's own rule (src/policy/standing.ts) allows no grant at all. */
export const TEST_STANDING: StandingRule = { status: "decided", allowed: { "send-supplier-reply": { max_amount_pkr: 100_000, max_per_day: 1, max_days: 30 } } };

async function connected(server: McpServer) {
  const client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(b);
  await client.connect(a);
  return client;
}

export async function policyWorld(o: { until?: string } = {}) {
  const w = await world();
  const db = w.db!;
  const roles: Record<string, InboxRole | undefined> = { [`${SB}/u-nadia`]: "owner", [`${SB}/u-imran`]: "accountant", [`${SB}/u-bilal`]: "viewer", [`${CS}/u-sana`]: "owner" };
  const store = { [SB]: memorySandbox(), [CS]: memorySandbox() } as Record<string, ReturnType<typeof memorySandbox>>;
  // Crescent Sweets' owner has the same duty.
  const bills = NADIA_DUTIES.find((d) => d.change.duty_id === "watch-bills")!;
  const sana = { orgId: CS, userId: "u-sana", role: "owner" as const };
  const c = await requestChange(w.duties, sana, bills.change, bills.words);
  if (!c.ok) throw new Error(c.reason);
  await confirm(w.duties, sana, c.dutyId, c.version, "haan");
  await w.publish(SB, T("00:00"), T(o.until ?? "08:45"));
  await w.drain(T(o.until ?? "08:45"));
  w.clock.t = Date.parse(T(o.until ?? "08:45"));

  const extra: Record<string, (SourceItem & { tool: string })[]> = { [SB]: [], [CS]: [] };
  const edit: { row?: (r: SourceItem) => SourceItem } = {};
  /** What goes wrong with the acting connection, one entry per call: "lost" acts and loses the answer, "never" fails before acting. */
  const faults: ("lost" | "never" | "wrong-receipt" | "unreadable")[] = [];
  const calls = { perform: 0, receipt: 0 };

  const depsFor = async (tenant: string): Promise<PolicyDeps> => {
    const reading = sourcesClient(await connected(buildSourcesServer({ tenant: tenant as Tenant, sandbox: store[tenant] })));
    const acting = actionsClient(await connected(buildActionsServer({ tenant: tenant as Tenant, sandbox: store[tenant] })));
    const sources: SourcesClient = {
      async call(tool, args) {
        const rows = [...(await reading.call(tool, args)), ...extra[tenant].filter((x) => x.tool === tool && Date.parse(x.at) <= Date.parse(args.as_of)).map(({ tool: _t, ...x }) => x as SourceItem)];
        return edit.row ? rows.map(edit.row) : rows;
      },
      close: async () => {},
    };
    const actions: ActionsClient = {
      async perform(action, a) {
        calls.perform++;
        const f = faults.shift();
        if (f === "never") throw new Error("connection refused");
        const r = await acting.perform(action, a);
        if (f === "lost") throw new Error("timed out");
        if (f === "wrong-receipt" && "receipt" in r) return { receipt: { ...r.receipt, params: { ...r.receipt.params, amount_pkr: 1, to: "someone@else.example.com" } } };
        return r;
      },
      async receipt(k) {
        calls.receipt++;
        if (faults[0] === "unreadable") { faults.shift(); throw new Error("timed out"); }
        return acting.receipt(k);
      },
      close: async () => {},
    };
    return { db, records: w.records, duties: w.duties, sources, actions, now: () => new Date(w.clock.t).toISOString(), introduction: TEST_INTRODUCTION, company: tenant === SB ? "Sunrise Bakery" : "Crescent Sweets", privateWords: ["Dr. Haroon", "Haroon"], roleOf: async (org, u) => roles[`${org}/${u}`] };
  };
  const d = await depsFor(SB);
  const task = (await w.records.openTasks(SB))[0];
  const shown = async () => {
    const r = await show(d, NADIA, task.id, task.currentRevision, ASK);
    if (!r.ok) throw new Error(r.reason);
    return r.actions;
  };
  return {
    ...w, db, d, depsFor, roles, store, extra, edit, faults, calls, task, shown,
    /** Nadia presses Approve on exactly what she was shown. */
    yes: async (who: { companyId: string; userId: string; role: InboxRole } = NADIA) => approve(d, who, { taskId: task.id, revision: task.currentRevision, option: ASK, hashes: (await shown()).map((a) => a.hash) }),
    /** Stores her approval without acting on it: what a crash right after her click leaves. */
    async approvedOnly() {
      const real = d.actions.perform;
      const stop = { ...d, crashAt: "inside-the-transaction" as const };
      const a = await shown();
      await approve(stop, NADIA, { taskId: task.id, revision: task.currentRevision, option: ASK, hashes: a.map((x) => x.hash) }).catch(() => {});
      d.actions.perform = real;
      return a;
    },
    request: (a: { action: string; params: unknown }, over: Partial<Request> = {}): Request => ({ tenant: SB, person: { userId: "u-nadia" }, duty: "watch-bills", task: task.id, action: a.action, parameters: a.params, revision: task.currentRevision, option: ASK, ...over }),
    authorize,
    later: (min: number) => { w.clock.t += min * 60_000; },
    receipts: (tenant = SB) => store[tenant].all(),
    /** A new bank row, as the feed would deliver it. */
    bankRow: (id: string, amount: number, balance: number) => {
      extra[SB].push({ tool: "bank_transactions", source_id: id, at: new Date(w.clock.t).toISOString(), summary: `Debit of ${amount}`, content: "", kind: "bank_row", amount: { amount, currency: "PKR" }, direction: "debit", balance_after: { amount: balance, currency: "PKR" } } as never);
    },
  };
}
