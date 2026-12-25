// Step 5: a standing duty as a record. One Zod schema gives the type, the runtime check and the JSON Schema the model
// gets when it turns the owner's words into a proposed change. The read-back is generated from this record by code,
// so what the owner reads is what runs.
import { z } from "zod";

export const SOURCES = ["mail", "bank", "calendar", "documents"] as const;
export const EVENTS = ["supplier-email", "bank-row", "document-change", "calendar-change", "schedule"] as const;
/** What always needs the owner's approval. A rail: a duty can add to this list, never remove from it. */
export const ALWAYS_APPROVED = ["pay", "send", "change-payment-run"] as const;

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const DutySpec = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{3,48}$/),
  kind: z.string().regex(/^[a-z0-9-]{3,48}$/), // morning-brief, watch-bills, chase-missing, keep-close-moving, or one the worker proposes
  title: z.string().min(3).max(80),
  owner: z.string().min(1), // the verified user ID of the person the duty works for
  instruction: z.string().max(500), // in the owner's words
  scope: z.strictObject({
    from_domains: z.array(z.string().regex(/^(\*|[a-z0-9.-]+\.[a-z]{2,})$/)).min(1), // ["*"] = every sender in the watched mailbox
    min_amount_pkr: z.number().int().nonnegative().optional(),
    ignore_routine: z.boolean(),
  }),
  sources: z.array(z.enum(SOURCES)).min(1),
  events: z.array(z.enum(EVENTS)).min(1),
  schedule: z.strictObject({ days: z.enum(["working-days", "every-day", "mondays", "tuesdays", "wednesdays", "thursdays", "fridays", "saturdays", "sundays"]), at: hhmm }).nullable(),
  deadline: date.nullable(),
  quiet_hours: z.strictObject({ from: hhmm, to: hhmm }),
  approval_needed_for: z.array(z.string()).refine((a) => ALWAYS_APPROVED.every((x) => a.includes(x)), { message: `must include ${ALWAYS_APPROVED.join(", ")}: they always need the owner's approval` }),
  stop_condition: z.union([z.null(), z.strictObject({ until: date }), z.strictObject({ when: z.string().max(200) })]),
  target_level: z.number().int().min(0).max(4),
  notify: z.enum(["alert-when-urgent", "brief-only"]),
  budget: z.strictObject({ model_requests_per_run: z.number().int().min(1).max(50), usd_per_day: z.number().min(0).max(5) }),
});
export type DutySpec = z.infer<typeof DutySpec>;
export type DutyField = Exclude<keyof DutySpec, "id" | "owner">;

export const DutyStatus = z.enum(["draft", "proposed", "active", "paused", "cancelled", "declined"]);
export type DutyStatus = z.infer<typeof DutyStatus>;

/** What the model may return when it reads the owner's words. Code decides what applies. */
export const DutyChange = z.strictObject({
  op: z.enum(["create", "change", "pause", "resume", "cancel"]),
  duty_id: z.string().nullable(),
  fields: DutySpec.omit({ id: true, owner: true }).partial(),
  unmapped: z.array(z.string()), // parts of the instruction no field can hold
});
export type DutyChange = z.infer<typeof DutyChange>;

/** Who is asking, from the verified sign-in or the linked WhatsApp number. Never from a message's text. */
export type Identity = { orgId: string; userId: string; role: "owner" | "accountant" | "manager" | "staff" };

/** Defaults a shop owner never has to say. */
export const DEFAULTS: Omit<DutySpec, "id" | "kind" | "title" | "owner" | "instruction"> = {
  scope: { from_domains: ["*"], ignore_routine: true },
  sources: ["mail", "bank", "documents"],
  events: ["supplier-email", "bank-row", "document-change"],
  schedule: null,
  deadline: null,
  quiet_hours: { from: "22:00", to: "07:00" },
  approval_needed_for: [...ALWAYS_APPROVED],
  stop_condition: null,
  target_level: 1,
  notify: "alert-when-urgent",
  budget: { model_requests_per_run: 6, usd_per_day: 0.25 },
};
/** The brief opens every source before it writes, one a request, so it gets two requests more (my decision, 25 Dec 2026). */
export const BRIEF_BUDGET: DutySpec["budget"] = { ...DEFAULTS.budget, model_requests_per_run: 8 };

const SOURCE_WORDS: Record<(typeof SOURCES)[number], string> = { mail: "your mailbox", bank: "the bank feed", calendar: "your calendar", documents: "the document folder" };
const list = (xs: string[], and = "and") => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs.at(-1)}`);
const ACTION_WORDS: Record<string, string> = { pay: "pay", send: "send anything", "change-payment-run": "change the payment run" };
const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

/** The plain-words read-back, from the record alone. Deterministic: the same record always reads the same. */
export function readBack(s: DutySpec, status?: DutyStatus): string {
  const lines = [`${s.title}${status ? ` (${status})` : ""}.`];
  lines.push(`I read ${list(s.sources.map((x) => SOURCE_WORDS[x]))}.`);
  if (s.schedule) lines.push(`I run ${s.schedule.days === "working-days" ? "every working day" : s.schedule.days === "every-day" ? "every day" : `every ${s.schedule.days[0].toUpperCase()}${s.schedule.days.slice(1, -1)}`} at ${s.schedule.at}.`);
  const who = s.scope.from_domains.includes("*") ? "every sender" : `emails from ${list(s.scope.from_domains)}`;
  lines.push(`I watch ${who}${s.scope.min_amount_pkr ? `, for amounts of ${rs(s.scope.min_amount_pkr)} or more` : ""}${s.scope.ignore_routine ? ", and leave routine items out" : ""}.`);
  lines.push(s.notify === "brief-only" ? "I put what I find in your morning brief and never send a notification." : `I notify you only when something is urgent, and never between ${s.quiet_hours.from} and ${s.quiet_hours.to} unless it is.`);
  lines.push(`I never ${list(s.approval_needed_for.map((a) => ACTION_WORDS[a] ?? a.replace(/-/g, " ")), "or")} without your approval.`);
  if (s.deadline) lines.push(`The deadline is ${s.deadline}.`);
  if (s.stop_condition) lines.push("until" in s.stop_condition ? `I stop on ${s.stop_condition.until}.` : `I stop when ${s.stop_condition.when}.`);
  lines.push(`I start at level ${s.target_level}${s.target_level <= 1 ? " (I prepare; you decide)" : ""}.`);
  return lines.join(" ");
}
