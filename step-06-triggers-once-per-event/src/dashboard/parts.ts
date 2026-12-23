// Step 38: generative UI, the safe way. The model never writes HTML or a query: it picks a LAYOUT, a short
// list of part names from this fixed library (founder's "9.a": today's total, who owes how much, waiting
// entries, 7-day trend). The server validates the layout, reads every number through the door (so the role
// contract and the company from the sign-in apply to each part), computes in code, and returns the same
// facts as text. A part the person's role may not see comes back as "not allowed", never as made-up data.
import { z } from "zod";
import { Refused, karachiDate, type Door } from "../dsor/door.ts";
import { fromPaisa, toPaisa } from "../money.ts";
import type { TenantContext } from "../dsor/types.ts";
import { may, type Role } from "../auth/roles.ts";

export const PART_NAMES = ["today_total", "who_owes", "waiting", "trend_7d"] as const;
export type PartName = (typeof PART_NAMES)[number];
export const MAX_ROWS = 20;

export const Layout = z.strictObject({
  parts: z.array(z.enum(PART_NAMES)).min(1).max(PART_NAMES.length)
    .refine((p) => new Set(p).size === p.length, "each part at most once")
    .describe("Which parts to show, in order. today_total = aaj ka total; who_owes = kis par kitna udhaar; waiting = pakki karne wali entries; trend_7d = pichle 7 din"),
});
export type Layout = z.infer<typeof Layout>;

const Money = z.string().regex(/^-?\d+\.\d{2}$/);
export const Part = z.union([
  z.strictObject({ part: z.enum(PART_NAMES), notAllowed: z.literal(true) }),
  z.object({ part: z.literal("today_total"), day: z.string(), udhaar: Money, repayment: Money, entries: z.number().int() }),
  z.object({ part: z.literal("who_owes"), rows: z.array(z.object({ name: z.string(), balance: Money })), total: Money, more: z.number().int() }),
  z.object({ part: z.literal("waiting"), rows: z.array(z.object({ proposalId: z.string(), question: z.string() })), more: z.number().int() }),
  z.object({ part: z.literal("trend_7d"), days: z.array(z.object({ day: z.string(), udhaar: Money, repayment: Money })) }),
]);
export type Part = z.infer<typeof Part>;
export const Dashboard = z.object({ asOf: z.string(), currency: z.literal("PKR"), parts: z.array(Part) });
export type Dashboard = z.infer<typeof Dashboard>;

/** Signed paisa: a balance can be below zero when a customer paid back more than they owed. */
const signed = (a: string) => (a.startsWith("-") ? -toPaisa(a.slice(1)) : toPaisa(a));
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);

async function build(door: Door, ctx: TenantContext, role: Role | undefined, part: PartName, today: string): Promise<Part> {
  switch (part) {
    case "today_total": {
      const d = await door.dailyList(ctx, { day: today });
      return { part, day: d.day, udhaar: d.totals.udhaar, repayment: d.totals.repayment, entries: d.entries.length };
    }
    case "who_owes": {
      const b = await door.balances(ctx);
      const sorted = [...b.balances].sort((x, y) => (signed(y.balance) > signed(x.balance) ? 1 : signed(y.balance) < signed(x.balance) ? -1 : x.name.localeCompare(y.name)));
      const total = fromPaisa(sorted.reduce((s, r) => s + signed(r.balance), 0n));
      return { part, rows: sorted.slice(0, MAX_ROWS).map((r) => ({ name: r.name, balance: r.balance })), total, more: Math.max(0, sorted.length - MAX_ROWS) };
    }
    case "waiting": {
      // door.pending() is a plain read (its callers check the role), so the role table is checked here.
      if (!may(role, "udhaar_pending")) throw new Refused("not allowed: udhaar_pending");
      const p = await door.pending(ctx);
      return { part, rows: p.slice(0, MAX_ROWS).map((x) => ({ proposalId: x.proposalId, question: x.question })), more: Math.max(0, p.length - MAX_ROWS) };
    }
    case "trend_7d": {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = await door.dailyList(ctx, { day: addDays(today, -i) });
        days.push({ day: d.day, udhaar: d.totals.udhaar, repayment: d.totals.repayment });
      }
      return { part, days };
    }
  }
}

/** Builds the dashboard for the signed-in member. The layout is validated here, whatever the caller sent. */
export async function buildDashboard(door: Door, tenant: { ctx: TenantContext; role?: Role }, layout: unknown, now: Date = new Date()): Promise<Dashboard> {
  const { parts } = Layout.parse(layout);
  const today = karachiDate(now);
  const out: Part[] = [];
  for (const name of parts) {
    try { out.push(await build(door, tenant.ctx, tenant.role, name, today)); }
    catch (e) { if (e instanceof Refused) out.push({ part: name, notAllowed: true }); else throw e; }
  }
  return Dashboard.parse({ asOf: now.toISOString(), currency: "PKR", parts: out });
}

/** The same facts as plain text, so the answer is complete in a client with no screen. */
export function dashboardText(d: Dashboard): string {
  const lines: string[] = [`Ledger Desk, as of ${d.asOf} (Rs):`];
  for (const p of d.parts) {
    if ("notAllowed" in p) { lines.push(`\n${p.part}: not allowed for your role.`); continue; }
    if (p.part === "today_total") lines.push(`\nAaj (${p.day}): udhaar Rs ${p.udhaar}, wapsi Rs ${p.repayment}, ${p.entries} entries.`);
    if (p.part === "who_owes") lines.push(`\nKis par kitna (total Rs ${p.total}):`, ...(p.rows.map((r) => `${r.name}: Rs ${r.balance}`)), ...(p.rows.length ? [] : ["No one."]), ...(p.more ? [`(+${p.more} more)`] : []));
    if (p.part === "waiting") lines.push(`\nPakki karne wali entries (${p.rows.length + p.more}):`, ...(p.rows.map((r, i) => `${i + 1}. ${r.question} (id ${r.proposalId})`)), ...(p.rows.length ? [] : ["None."]));
    if (p.part === "trend_7d") lines.push(`\nPichle 7 din (udhaar / wapsi):`, ...p.days.map((x) => `${x.day}: Rs ${x.udhaar} / Rs ${x.repayment}`));
  }
  return lines.join("\n");
}
