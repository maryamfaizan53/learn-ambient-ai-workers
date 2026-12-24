// Step 9: the owner's words in the chat, read by the model into a rule the worker can hold (structured output, through
// the port, route `corrections`). The model never decides the scope, the expiry or whether to keep it: code asks her.
import { z } from "zod";
import { CorrectionRule } from "./schema.ts";

export const ReadCorrection = z.strictObject({
  rule: CorrectionRule.nullable(),
  invoice: z.string().nullable(),
  supplier: z.string().nullable(),
  /** The exact parts of her words no rule can hold. */
  unmapped: z.array(z.string()),
});
export type ReadCorrection = z.infer<typeof ReadCorrection>;

export const CORRECTION_SYSTEM = `A shop owner corrects what her assistant offers. Turn her words into one JSON object only:
{"rule": {"kind": "no-late-payment"} | {"kind": "no-asking-supplier"} | {"kind": "no-phrase", "phrase": the phrase} | null,
 "invoice": an invoice number she names or null, "supplier": a supplier she names or null, "unmapped": [the exact parts of her words the rule doesn't hold]}.
Use null for the rule when none fits. Never invent a rule, and never guess how long or how widely she means it: put such words in "unmapped".`;

type Port = { structured: <T>(tag: { companyId: string; duty: string }, schema: z.ZodType<T>, system: string, user: string) => Promise<{ ok: true; value: T } | { ok: false; refusal: { kind: string; detail: string } }> };

export async function readCorrection(port: Port, companyId: string, words: string): Promise<{ ok: true; value: ReadCorrection } | { ok: false; reason: string }> {
  const r = await port.structured({ companyId, duty: "corrections" }, ReadCorrection, CORRECTION_SYSTEM, `Her words: ${words}`);
  return r.ok ? { ok: true, value: r.value } : { ok: false, reason: `I couldn't read that as a correction (${r.refusal.kind}); nothing was remembered` };
}
