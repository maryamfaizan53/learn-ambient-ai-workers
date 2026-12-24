// Step 42: the weekly metrics brief, built every Monday at 8 AM Karachi by the Cron and sent to the founder
// without anyone starting it. Counts only: shops are "shop 1..n" in a fixed order, never names or numbers.
// Sources: usage rows (step 25), payments (step 37), the outreach funnel (step 41), service levels (step 35).
import { fromPaisa, toPaisa } from "../money.ts";
import { replyLevel } from "./service-levels.ts";

export type BriefRow = { companyId: string; kind: string; outcome: string | null; costUsd: number; durationMs?: number; createdAt: string };
export type BriefInput = { weekStart: string; rows: BriefRow[]; payments: Array<{ amount: string; paidAt: string }>; funnel?: Record<string, number> };

const DAY = 86400_000;
const inWeek = (iso: string, start: string) => {
  const t = Date.parse(iso);
  const s = Date.parse(`${start}T00:00:00+05:00`);
  return t >= s && t < s + 7 * DAY;
};
const prevWeek = (start: string) => new Date(Date.parse(`${start}T00:00:00Z`) - 7 * DAY).toISOString().slice(0, 10);

function week(rows: BriefRow[], payments: BriefInput["payments"], start: string) {
  const r = rows.filter((x) => inWeek(x.createdAt, start));
  const entries = r.filter((x) => x.kind === "entry");
  const decided = entries.filter((x) => x.outcome);
  const accepted = decided.filter((x) => x.outcome === "accepted").length;
  const p = payments.filter((x) => inWeek(x.paidAt, start));
  return {
    activeShops: new Set(entries.map((x) => x.companyId)).size,
    entries: entries.length,
    firstHaan: decided.length ? accepted / decided.length : null,
    costUsd: r.reduce((s, x) => s + x.costUsd, 0),
    reply: replyLevel(r),
    paid: fromPaisa(p.reduce((s, x) => s + toPaisa(x.amount), 0n)),
    payments: p.length,
  };
}

const pct = (v: number | null) => (v === null ? "n/a" : `${Math.round(v * 100)}%`);
const delta = (a: number, b: number) => (a === b ? "same" : a > b ? `+${a - b}` : `${a - b}`);

export function weeklyBrief(input: BriefInput): { text: string; thisWeek: ReturnType<typeof week> } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.weekStart)) throw new Error("weekStart must be YYYY-MM-DD (a Monday, Karachi)");
  const now = week(input.rows, input.payments, input.weekStart);
  const before = week(input.rows, input.payments, prevWeek(input.weekStart));
  const thisWeekEntries = input.rows.filter((x) => x.kind === "entry" && inWeek(x.createdAt, input.weekStart));
  const shops = [...new Set(thisWeekEntries.map((x) => x.companyId))].sort();
  const perShop = shops.map((c, i) => `shop ${i + 1}: ${thisWeekEntries.filter((x) => x.companyId === c).length}`);
  const f = input.funnel ?? {};
  const lines = [
    `Ledger Desk, week of ${input.weekStart} (Karachi)`,
    `Active shops: ${now.activeShops} (${delta(now.activeShops, before.activeShops)} vs last week)`,
    `Entries: ${now.entries} (${delta(now.entries, before.entries)}); first "haan": ${pct(now.firstHaan)} (last week ${pct(before.firstHaan)})`,
    `Replies within 1 minute: ${pct(now.reply.share)} of ${now.reply.measured} timed`,
    `Model cost: $${now.costUsd.toFixed(4)}`,
    `Payments: ${now.payments}, Rs ${now.paid}`,
    `Referral funnel (all time): ${["contacted", "demo", "pilot", "paying", "lost"].map((k) => `${k} ${f[k] ?? 0}`).join(", ")}`,
    perShop.length ? `Entries per shop: ${perShop.join("; ")}` : "No shop sent an entry this week.",
  ];
  if (now.activeShops < before.activeShops) lines.push("Watch: fewer active shops than last week. Her stop rule (step 27): stop if 3 shops stop.");
  return { text: lines.join("\n"), thisWeek: now };
}

/** The Monday (Karachi) that starts the week before `at`: the brief at 8 AM Monday covers the 7 days just ended. */
export function lastWeekStart(at: Date): string {
  const k = new Date(at.getTime() + 5 * 3600_000);
  const dow = (k.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - (dow + 7) * DAY).toISOString().slice(0, 10);
}
