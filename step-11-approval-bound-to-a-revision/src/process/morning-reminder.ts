// The morning reminder (founder's choice 3-d, 13 Dec 2026): a Cron at 8 AM Karachi starts this Workflow
// for each shop, with a stable id per shop and day, so a second start finds the first.
import type { TenantContext } from "../dsor/types.ts";

export type ReminderStep = { do<T>(name: string, fn: () => Promise<T>): Promise<T> };
export type ReminderDeps = { notify(ctx: TenantContext, key: string, text: string): Promise<void> };

const KARACHI_MS = 5 * 3600 * 1000;
export const karachiDay = (at: Date) => new Date(at.getTime() + KARACHI_MS).toISOString().slice(0, 10);
export const reminderId = (companyId: string, at: Date) => `company-${companyId}-reminder-${karachiDay(at)}`; // Workflows ids: no colons

export async function runMorningReminder(step: ReminderStep, deps: ReminderDeps, p: { companyId: string; day: string }) {
  const key = `company-${p.companyId}-reminder-${p.day}`;
  await step.do("send reminder", async () => {
    await deps.notify({ companyId: p.companyId, userId: "system:reminder" }, key, "Assalam o alaikum! Kal ki udhaar entries bhej dein, agar koi reh gayi ho.");
    return true;
  });
  return { status: "sent" as const };
}
