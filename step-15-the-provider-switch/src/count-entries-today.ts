// The one read-only tool of the first worker: how many entries the shop recorded today.
// Spec: venture/product/spec.md. Reads only; the company comes from the sign-in, never from the question.

export type Entry = { id: string; companyId: string; at: string; deleted: boolean };

const KARACHI_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5, no daylight saving
const CUT_OFF_HOUR = 4; // founder's choice (b): the business day ends at 4 AM Karachi time
const DAY_MS = 24 * 60 * 60 * 1000;

/** The business day an instant belongs to, as a whole number of days. */
function businessDay(instant: Date): number {
  const shifted = instant.getTime() + KARACHI_OFFSET_MS - CUT_OFF_HOUR * 60 * 60 * 1000;
  return Math.floor(shifted / DAY_MS);
}

export function countEntriesToday(entries: readonly Entry[], companyId: string, now: Date): number {
  if (!companyId) throw new Error("company is required and must come from the signed-in user");
  const today = businessDay(now);
  return entries.filter((e) => e.companyId === companyId && !e.deleted && businessDay(new Date(e.at)) === today).length;
}
