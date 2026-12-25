// The governed door (DSoR) for slice 2. Every operation runs one pipeline, in order:
// identity -> company -> authority re-checked -> permission (denied by default) -> idempotency ->
// fresh state -> controls -> decision recorded (refusals too) -> intent before any side effect -> port.
// It follows the DSoR specification's section 21 ideas; it is not a conformance claim.
// Proposals, decisions and replies live in a DoorStore (Neon in production), so a restart loses nothing.
import { matchWithRules, type NameRules } from "../udhaar/name-tool.ts";
import { fromPaisa, rupees, toPaisa } from "../money.ts";
import { matchName } from "../udhaar/names.ts";
import { batchIdOf, parseOpeningBalances } from "../import/opening-balances.ts";
import type { Authority } from "./authority.ts";
import { may } from "../auth/roles.ts";
import { createMemoryDoorStore, type Decision, type DoorStore, type StoredProposal } from "./store.ts";
import type { MovementKind, TenantContext, UdhaarPort } from "./types.ts";

export type { Decision } from "./store.ts";
export type Operation = Decision["operation"];
// Role contract "a" (founder, 12 Dec 2026): only the owner. One table for every door: src/auth/roles.ts.

export class Refused extends Error {}

/** "YYYY-MM-DD" in Karachi (UTC+5, no daylight saving). */
export const karachiDate = (at: Date) => new Date(at.getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);

/** Step 37: may this company start new work? Throws (any error) when not; the door logs it as a refusal. */
export type PaidGate = (ctx: TenantContext, today: string) => Promise<unknown>;

/** Step 43: told what the owner did with each answered proposal, to record as experience. Never blocks the answer. */
export type ExperienceSink = (ctx: TenantContext, e: { id: string; name: string; kind: string; amount: string; match: { kind: "exact" | "similar" | "none"; name?: string }; answer: "yes" | "no" | "new_customer"; release?: number }) => Promise<void>;

/** Step 44: the shop's name rules for one assignment (the released ones, or the canary's for about one in ten). */
export type NameRulesSource = { rulesFor(ctx: TenantContext, key: string): Promise<{ version: number; rules: NameRules }> };

export function createDoor(opts: { port: UdhaarPort; authority: Authority; store?: DoorStore; now?: () => Date; paid?: PaidGate; experience?: ExperienceSink; names?: NameRulesSource }) {
  const { port, authority } = opts;
  const store = opts.store ?? createMemoryDoorStore();
  const now = opts.now ?? (() => new Date());
  const log = (ctx: TenantContext, d: Omit<Decision, "at" | "userId">) =>
    store.appendDecision(ctx, { at: now().toISOString(), userId: ctx.userId, ...d });

  async function admit(ctx: TenantContext, operation: Operation) {
    if (!ctx?.companyId || !ctx?.userId) throw new Refused("not allowed: no verified identity");
    const role = await authority.roleOf(ctx.companyId, ctx.userId); // re-checked every call
    if (!may(role, operation)) {
      await log(ctx, { operation, outcome: "refused", reason: role ? `role ${role}` : "not a member" });
      throw new Refused(`not allowed: ${operation}`);
    }
  }

  // Step 37: new work (a new entry, an import) needs a paid or pilot plan; reading and answering a waiting
  // entry never do, so an unpaid owner can still see the books and say "haan" to what was already sent.
  async function requirePaid(ctx: TenantContext, operation: Operation) {
    if (!opts.paid) return;
    try { await opts.paid(ctx, karachiDate(now())); }
    catch (e) {
      await log(ctx, { operation, outcome: "refused", reason: "not paid" });
      throw new Refused((e as Error).message || "not paid");
    }
  }

  return {
    store,
    decisions: (ctx: TenantContext) => store.listDecisions(ctx),
    /** Entries waiting for the owner's answer, oldest first. Read-only. */
    pending: async (ctx: TenantContext) => (await store.listPending(ctx)).map(describe),

    async proposeUdhaar(ctx: TenantContext, input: { messageId: string; customerName: string; kind: MovementKind; amount: string }) {
      await admit(ctx, "propose_udhaar");
      await requirePaid(ctx, "propose_udhaar");
      const amount = fromPaisa(toPaisa(input.amount));
      if (toPaisa(amount) <= 0n) {
        await log(ctx, { operation: "propose_udhaar", outcome: "refused", reason: "amount must be above zero" });
        throw new Refused("amount must be above zero");
      }
      const seen = await store.getByMessage(ctx, input.messageId); // idempotency: same message, same proposal
      if (seen) return describe(seen);
      const customers = await port.listCustomers(ctx); // fresh state
      // Step 44: the typed name tool with the shop's own rules when a release exists; no model either way.
      const match = opts.names ? matchWithRules(input.customerName, customers, (await opts.names.rulesFor(ctx, input.messageId)).rules) : matchName(input.customerName, customers);
      const p: StoredProposal = { id: `${ctx.companyId}:${input.messageId}`, messageId: input.messageId, name: input.customerName.trim(), kind: input.kind, amount, match, state: "pending" };
      if (!(await store.putProposal(ctx, p))) return describe((await store.getByMessage(ctx, input.messageId))!);
      await log(ctx, { operation: "propose_udhaar", outcome: "allowed", ref: p.id });
      return describe(p);
    },

    async confirmUdhaar(ctx: TenantContext, input: { proposalId: string; answer: "yes" | "no" | "new_customer" }) {
      await admit(ctx, "confirm_udhaar");
      const p = await store.getById(ctx, input.proposalId);
      if (!p) {
        await log(ctx, { operation: "confirm_udhaar", outcome: "refused", reason: "proposal not found", ref: input.proposalId });
        throw new Refused("proposal not found");
      }
      if (p.state === "posted") return { status: "already_posted" as const };
      if (p.state === "unknown") return { status: "OUTCOME_UNKNOWN" as const }; // a person settles it, never a retry
      if (p.state === "discarded") return { status: "discarded" as const };
      const learn = async () => {
        if (!opts.experience) return;
        const match = p.match.kind === "new" ? { kind: "none" as const } : { kind: p.match.kind, name: (p.match as { name?: string }).name };
        const release = opts.names ? (await opts.names.rulesFor(ctx, p.messageId)).version : undefined;
        try { await opts.experience(ctx, { id: p.id, name: p.name, kind: p.kind, amount: p.amount, match, answer: input.answer, release }); }
        catch (e) { console.error("experience record failed", (e as Error).name); } // a lesson log never blocks the books; the name only, as a database message can quote values
      };
      // Code review, 17 Dec 2026: two answers at once (two links, WhatsApp and an AI app) both saw "pending". Now
      // each answer must move the proposal out of pending in one database step; the one that loses gets the result.
      const settled = async () => {
        const now_ = (await store.getById(ctx, p.id))!.state;
        return { status: now_ === "posted" ? ("already_posted" as const) : now_ === "discarded" ? ("discarded" as const) : ("OUTCOME_UNKNOWN" as const) };
      };
      if (input.answer === "no") {
        if (!(await store.claim(ctx, p.id, "discarded"))) return settled();
        await log(ctx, { operation: "confirm_udhaar", outcome: "discarded", ref: p.id });
        await learn();
        return { status: "discarded" as const };
      }
      // "unknown" while posting: if this request dies half way, a person settles it (never a blind retry).
      if (!(await store.claim(ctx, p.id, "unknown"))) return settled();
      await log(ctx, { operation: "confirm_udhaar", outcome: "intent", ref: p.id }); // intent before any side effect
      try {
        let customerId: string;
        if (p.match.kind === "exact") customerId = p.match.id;
        else if (p.match.kind === "similar" && input.answer === "yes") customerId = p.match.id;
        else customerId = (await port.addCustomer(ctx, p.name)).id;
        const r = await port.postMovement(ctx, { key: p.messageId, customerId, kind: p.kind, amount: p.amount, currency: "PKR", at: now().toISOString() });
        await store.setState(ctx, p.id, "posted");
        await log(ctx, { operation: "confirm_udhaar", outcome: r.status === "posted" ? "posted" : "duplicate", ref: p.id });
        if (r.status === "posted") await learn();
        return { status: r.status === "posted" ? ("posted" as const) : ("already_posted" as const) };
      } catch (e) {
        if ((e as { nothingPosted?: boolean })?.nothingPosted) { // the books said "not now" before posting anything
          await store.setState(ctx, p.id, "pending"); // nothing was posted: it waits again
          await log(ctx, { operation: "confirm_udhaar", outcome: "refused", reason: (e as Error).message.slice(0, 200), ref: p.id });
          throw new Refused((e as Error).message);
        }
        await store.setState(ctx, p.id, "unknown");
        await log(ctx, { operation: "confirm_udhaar", outcome: "outcome_unknown", ref: p.id });
        return { status: "OUTCOME_UNKNOWN" as const };
      }
    },

    /**
     * Step 26: a shop's opening balances (founder's 11a: never pilot metrics). Without confirmBatch it only
     * previews; with the batch id from that preview it posts each row once (key "opening:<batch>:<n>").
     * A malformed file, or a confirm for a different file than the one previewed, is refused and recorded.
     */
    async importOpeningBalances(ctx: TenantContext, input: { csv: string; confirmBatch?: string; asOf?: string }) {
      await admit(ctx, "import_opening_balances");
      await requirePaid(ctx, "import_opening_balances");
      const parsed = parseOpeningBalances(input.csv);
      if (!parsed.ok) {
        await log(ctx, { operation: "import_opening_balances", outcome: "refused", reason: parsed.errors.slice(0, 5).join("; ") });
        throw new Refused(`file refused: ${parsed.errors.slice(0, 5).join("; ")}`);
      }
      const batchId = await batchIdOf(parsed.rows);
      const total = fromPaisa(parsed.rows.reduce((s, r) => s + toPaisa(r.amount), 0n));
      if (!input.confirmBatch) return { status: "preview" as const, batchId, rows: parsed.rows, total, currency: "PKR" as const };
      if (input.confirmBatch !== batchId) {
        await log(ctx, { operation: "import_opening_balances", outcome: "refused", reason: "batch does not match the preview", ref: input.confirmBatch });
        throw new Refused("this file does not match the one you previewed");
      }
      await log(ctx, { operation: "import_opening_balances", outcome: "intent", ref: batchId });
      const at = input.asOf ?? now().toISOString();
      let posted = 0, duplicates = 0;
      try {
        for (const [i, row] of parsed.rows.entries()) {
          const m = matchName(row.name, await port.listCustomers(ctx)); // fresh state each row
          const customerId = m.kind === "exact" ? m.id : (await port.addCustomer(ctx, row.name)).id;
          const r = await port.postMovement(ctx, { key: `opening:${batchId}:${i}`, customerId, kind: "udhaar", amount: row.amount, currency: "PKR", at });
          if (r.status === "posted") posted++; else duplicates++;
        }
      } catch {
        await log(ctx, { operation: "import_opening_balances", outcome: "outcome_unknown", ref: batchId });
        return { status: "OUTCOME_UNKNOWN" as const, batchId, posted, duplicates }; // a person settles it; re-confirming is safe (keys)
      }
      await log(ctx, { operation: "import_opening_balances", outcome: posted ? "posted" : "duplicate", ref: batchId });
      return { status: "imported" as const, batchId, posted, duplicates, total, currency: "PKR" as const };
    },

    async balances(ctx: TenantContext) {
      await admit(ctx, "udhaar_balances");
      const [customers, movements] = await Promise.all([port.listCustomers(ctx), port.listMovements(ctx)]);
      await log(ctx, { operation: "udhaar_balances", outcome: "allowed" });
      const asOf = now().toISOString();
      // One pass over the entries (was one pass per customer). Every entry is still read: each balance cites its entries.
      const byCustomer = new Map<string, typeof movements>();
      for (const m of movements) (byCustomer.get(m.customerId) ?? byCustomer.set(m.customerId, []).get(m.customerId)!).push(m);
      const balances = customers
        .map((c) => {
          const mine = byCustomer.get(c.id) ?? [];
          const total = mine.reduce((s, m) => s + (m.kind === "udhaar" ? toPaisa(m.amount) : -toPaisa(m.amount)), 0n);
          return { name: c.name, balance: fromPaisa(total), currency: "PKR" as const, entries: mine.length, entryKeys: mine.map((m) => m.key) };
        })
        .filter((b) => b.entries > 0);
      return { asOf, balances };
    },

    /**
     * The end-of-day list (founder, 15 Dec 2026). Read-only: one Karachi calendar day's posted entries
     * (midnight to midnight, because it is sent at 12; founder's "list 12 bje jay"), exact totals, and how
     * many entries still wait for "sahi hai?". The reply on every entry stays (her "han har entry pe sahi wala jawab").
     */
    async dailyList(ctx: TenantContext, opts: { day?: string } = {}) {
      await admit(ctx, "daily_list");
      const at = now();
      const day = opts.day ?? karachiDate(at);
      // Only that Karachi day from the books (UTC+5, no daylight saving); the filter below stays as a check.
      const start = new Date(`${day}T00:00:00+05:00`);
      const range = { from: start.toISOString(), to: new Date(start.getTime() + 24 * 3600 * 1000).toISOString() };
      const [customers, movements, waiting] = await Promise.all([port.listCustomers(ctx), port.listMovements(ctx, range), store.listPending(ctx)]);
      await log(ctx, { operation: "daily_list", outcome: "allowed" });
      const nameOf = new Map(customers.map((c) => [c.id, c.name]));
      const entries = movements
        .filter((m) => karachiDate(new Date(m.at)) === day)
        .sort((a, b) => a.at.localeCompare(b.at))
        .map((m) => ({ key: m.key, name: nameOf.get(m.customerId) ?? "?", kind: m.kind, amount: m.amount, at: m.at }));
      const sum = (k: MovementKind) => fromPaisa(entries.filter((e) => e.kind === k).reduce((s, e) => s + toPaisa(e.amount), 0n));
      return { asOf: at.toISOString(), day, entries, totals: { udhaar: sum("udhaar"), repayment: sum("repayment"), currency: "PKR" as const }, waiting: waiting.length };
    },

    /**
     * Every posted entry of the company, oldest first, with each customer's running balance after it.
     * Read-only. Founder's answer to "which file?" (16 Dec 2026): CSV, with every entry, its date and the balance.
     */
    async exportBooks(ctx: TenantContext) {
      await admit(ctx, "export_books");
      const [customers, movements] = await Promise.all([port.listCustomers(ctx), port.listMovements(ctx)]);
      const nameOf = new Map(customers.map((c) => [c.id, c.name]));
      const running = new Map<string, bigint>();
      const rows = [...movements]
        .sort((a, b) => a.at.localeCompare(b.at) || a.key.localeCompare(b.key))
        .map((m) => {
          const after = (running.get(m.customerId) ?? 0n) + (m.kind === "udhaar" ? toPaisa(m.amount) : -toPaisa(m.amount));
          running.set(m.customerId, after);
          return { date: karachiDate(new Date(m.at)), at: m.at, customer: nameOf.get(m.customerId) ?? "?", kind: m.kind, amount: m.amount, balanceAfter: fromPaisa(after), currency: "PKR" as const, entryKey: m.key };
        });
      await log(ctx, { operation: "export_books", outcome: "allowed", ref: `rows:${rows.length}` });
      return { asOf: now().toISOString(), rows };
    },
  };

  function describe(p: StoredProposal) {
    const what = p.kind === "udhaar" ? `${p.name} ne ${rupees(p.amount)} ka udhaar liya` : `${p.name} ne ${rupees(p.amount)} wapas diye`;
    const question = p.match.kind === "similar" ? `${what}. ${p.match.name} wale hi? sahi hai?` : `${what}. sahi hai?`;
    return { proposalId: p.id, question, state: p.state };
  }
}

export type Door = ReturnType<typeof createDoor>;
