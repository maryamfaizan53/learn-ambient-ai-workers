// Step 9, my design call (NOTES.md, Decisions, 23 Dec 2026): an alert time I set is kept 90 days, then I am asked again.
// "Alert time" is the two duty fields that say when and whether I may be alerted: `quiet_hours` and `notify`. After 90
// days without a new yes they go back to the defaults, the morning brief says so, and nothing else in the duty changes.
// Every read-back shows both fields, so a yes to any change of the duty confirms them again. A duty that keeps the
// defaults has no alert time of mine to end, and a brief never alerts, so it has no `notify` to ask about.
import { confirm, requestChange, type Outcome } from "./duties.ts";
import { DEFAULTS, type DutySpec, type Identity } from "./schema.ts";
import type { DutyRow, DutyStore } from "./store.ts";

export const ALERT_TIME_DAYS = 90;
const DAY = 86_400_000;

export type AlertTime = Pick<DutySpec, "quiet_hours" | "notify">;
const DEFAULT: AlertTime = { quiet_hours: DEFAULTS.quiet_hours, notify: DEFAULTS.notify };
type Confirmed = Pick<DutyRow, "spec" | "confirmedAt">;

/** Did the owner set an alert time of her own on this duty? */
export const hasOwnAlertTime = (s: DutySpec): boolean =>
  s.quiet_hours.from !== DEFAULT.quiet_hours.from || s.quiet_hours.to !== DEFAULT.quiet_hours.to || (s.kind !== "morning-brief" && s.notify !== DEFAULT.notify);

/** When her alert time stops holding; null when the duty keeps the defaults. */
export const alertTimeEnds = (d: Confirmed): string | null => (hasOwnAlertTime(d.spec) && d.confirmedAt ? new Date(Date.parse(d.confirmedAt) + ALERT_TIME_DAYS * DAY).toISOString() : null);

/** The alert time that holds now: hers for 90 days after her last yes, then the defaults. */
export function alertTime(d: Confirmed | undefined, now: string): AlertTime & { ended: boolean } {
  if (!d) return { ...DEFAULT, ended: false };
  const ends = alertTimeEnds(d);
  if (ends && Date.parse(ends) <= Date.parse(now)) return { ...DEFAULT, ended: true };
  return { quiet_hours: d.spec.quiet_hours, notify: d.spec.notify, ended: false };
}

export const alertTimeText = (a: AlertTime): string => (a.notify === "brief-only" ? "only in the morning brief, with no alert" : `an alert only when something is urgent, and never between ${a.quiet_hours.from} and ${a.quiet_hours.to} unless it is`);

/** Her running duties whose alert time has ended: one line for the morning brief, every day until she answers. */
export async function endedAlertTimes(store: DutyStore, orgId: string, owner: string, now: string): Promise<string | undefined> {
  const ended = (await store.list(orgId)).filter((d) => d.owner === owner && d.status === "active" && alertTime(d, now).ended);
  return ended.length ? `Alert times you set more than ${ALERT_TIME_DAYS} days ago no longer hold: ${ended.map((d) => `${d.spec.title} (${alertTimeText(d.spec)})`).join("; ")}. Until you confirm again at /memory it is ${alertTimeText(DEFAULT)}.` : undefined;
}

/** Asks her again: the same duty, read back in full. Nothing changes until her yes (`keepAlertTime`). */
export async function renewAlertTime(store: DutyStore, who: Identity, dutyId: string): Promise<Outcome> {
  const d = await store.get(who.orgId, dutyId);
  if (!d || who.role !== "owner" || d.owner !== who.userId) return { ok: false, reason: "Only the duty's owner can confirm its alert time." };
  if (d.status !== "active" || !hasOwnAlertTime(d.spec)) return { ok: false, reason: "That duty has no alert time of yours to confirm." };
  return requestChange(store, who, { op: "resume", duty_id: dutyId, fields: {}, unmapped: [] }, "My alert time still holds.");
}

/** Her yes to that read-back: another 90 days from now. */
export const keepAlertTime = (store: DutyStore, who: Identity, dutyId: string, version: number, now: string): Promise<Outcome> => confirm(store, who, dutyId, version, "haan", now);
