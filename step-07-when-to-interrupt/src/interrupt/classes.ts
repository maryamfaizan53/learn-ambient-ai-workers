// Step 7: what an event can be, by Nadia's definition. The model proposes a class; code checks it (classify.ts) and the
// duty's interruption rule decides what happens (rules.ts). Labels in the answer keys use the same words; the worker
// never reads them.
import { z } from "zod";

/** The urgent classes: a payment that could bounce, a supplier that could stop deliveries, a deadline that could be missed. */
export const URGENT = ["payment-could-bounce", "supplier-could-stop", "deadline-could-be-missed"] as const;
/** Material but not urgent: it belongs in the next brief. */
export const BRIEF = "for-the-brief" as const;
/** Routine: never mentioned. */
export const NEVER = "never-mention" as const;
export const CLASSES = [...URGENT, BRIEF, NEVER] as const;
export type EventClass = (typeof CLASSES)[number];

export const Classification = z.strictObject({
  class: z.enum(CLASSES),
  /** The invoice the event is about, if it names one. */
  invoice: z.string().regex(/^[A-Z]{2,4}-\d{2,5}$/).nullable(),
  reason: z.string().min(1).max(300),
});
export type Classification = z.infer<typeof Classification>;

export const isUrgent = (c: EventClass): c is (typeof URGENT)[number] => (URGENT as readonly string[]).includes(c);
export const isMaterial = (c: EventClass) => c !== NEVER;
