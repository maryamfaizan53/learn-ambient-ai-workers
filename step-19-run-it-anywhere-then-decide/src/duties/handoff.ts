// Step 16: what the model that sorts an event passes to the model that drafts. Only this record crosses: which event, the
// class code settled on, the bill if it is in the books, and the time to act by. Every field is an ID, a fixed word or a
// date, so nothing the first model wrote, and nothing it read in a source, can ride along.
import { z } from "zod";
import { CLASSES } from "../interrupt/classes.ts";
import type { Classified } from "../interrupt/classify.ts";

export const Handoff = z.strictObject({
  event: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/),
  class: z.enum(CLASSES),
  invoice: z.string().regex(/^[A-Z]{2,4}-\d{2,5}$/).nullable(),
  act_by: z.iso.datetime({ offset: true }).nullable(),
});
export type Handoff = z.infer<typeof Handoff>;

/** The record for the next model. The first model's reason stays behind, and so does a bill that isn't in the books. */
export function handoffOf(eventId: string, k: Pick<Classified, "class" | "invoice" | "deadline">, invoices: readonly string[]): Handoff {
  return Handoff.parse({ event: eventId, class: k.class, invoice: k.invoice && invoices.includes(k.invoice) ? k.invoice : null, act_by: k.deadline ?? null });
}
/** The one line of the drafting prompt that comes from the first model's work. */
export const handoffLine = (h: Handoff) => `Sorted by code's checks: ${JSON.stringify(Handoff.parse(h))}`;
