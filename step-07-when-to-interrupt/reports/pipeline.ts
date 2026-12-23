// Step 48: the weekly pipeline report. Counts leads by segment and stage, and works out CAC by channel
// from the founder's minutes and any cash spent, divided by the shops won in that channel. Labels only:
// a lead is "shop n", never a name or a number. Money in exact paisa.
import { fromPaisa, toPaisa } from "../src/money.ts";

export const STAGES = ["contacted", "replied", "demo", "pilot", "paying", "lost"] as const;
export type Stage = (typeof STAGES)[number];
export type Lead = { label: string; segment: string; channel: string; stage: Stage; minutes: number; cashPkr?: string };
export type PipelineInput = { week: string; leads: Lead[]; founderRatePerHourPkr: string };

const LABEL = /^shop \d+$/;

export function pipelineReport(input: PipelineInput) {
  if (!/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(input.week)) throw new Error(`week must be YYYY-Www: ${input.week}`);
  for (const l of input.leads) {
    if (!LABEL.test(l.label)) throw new Error(`lead labels must be "shop n", not names: ${l.label}`);
    if (!STAGES.includes(l.stage)) throw new Error(`unknown stage: ${l.stage}`);
    if (!Number.isFinite(l.minutes) || l.minutes < 0) throw new Error(`minutes must be 0 or more: ${l.label}`);
  }
  const rate = toPaisa(input.founderRatePerHourPkr);
  const segments = [...new Set(input.leads.map((l) => l.segment))].sort();
  const bySegment = segments.map((segment) => {
    const mine = input.leads.filter((l) => l.segment === segment);
    const counts = Object.fromEntries(STAGES.map((s) => [s, mine.filter((l) => l.stage === s).length])) as Record<Stage, number>;
    return { segment, total: mine.length, ...counts };
  });
  const channels = [...new Set(input.leads.map((l) => l.channel))].sort();
  const cacByChannel = channels.map((channel) => {
    const mine = input.leads.filter((l) => l.channel === channel);
    const minutes = mine.reduce((s, l) => s + l.minutes, 0);
    const time = (rate * BigInt(Math.round(minutes))) / 60n;
    const cash = mine.reduce((s, l) => s + toPaisa(l.cashPkr ?? "0.00"), 0n);
    const won = mine.filter((l) => l.stage === "paying").length;
    return { channel, leads: mine.length, won, minutes, costPkr: fromPaisa(time + cash), cacPkr: won === 0 ? null : fromPaisa((time + cash) / BigInt(won)) };
  });
  return { week: input.week, bySegment, cacByChannel };
}
