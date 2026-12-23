// The owner's words to a proposed change: the model reads the words (structured output, through the port) and code
// checks the result against the schema. The model never applies anything; src/duties/duties.ts does, after the owner
// reads the read-back and says yes. The model sees the duty records, never a message from outside the company.
import type { z } from "zod";
import { DutyChange } from "./schema.ts";
import type { DutyRow } from "./store.ts";

export const PARSE_SYSTEM = `You turn a shop owner's instruction about her standing duties into one JSON change. Answer with one JSON object only:
{"op": "create"|"change"|"pause"|"resume"|"cancel", "duty_id": the duty's id or null, "fields": only the fields her words set, "unmapped": [the exact parts of her words no field can hold]}.
Never invent a field she didn't mention. Put anything you can't hold in a field in "unmapped", word for word. Never set approval rules, budgets, quiet hours or the level.`;

type Port = { structured: <T>(tag: { companyId: string; duty: string }, schema: z.ZodType<T>, system: string, user: string) => Promise<{ ok: true; value: T } | { ok: false; refusal: { kind: string; detail: string } }> };

export async function parseInstruction(port: Port, companyId: string, words: string, duties: DutyRow[]): Promise<{ ok: true; change: DutyChange } | { ok: false; reason: string }> {
  const list = duties.map((d) => `- ${d.id} (${d.status}): ${JSON.stringify(d.spec)}`).join("\n");
  const r = await port.structured({ companyId, duty: "duty-changes" }, DutyChange, PARSE_SYSTEM, `Her duties:\n${list || "- none"}\n\nHer words: ${words}`);
  return r.ok ? { ok: true, change: r.value } : { ok: false, reason: `I couldn't read that as a change (${r.refusal.kind}); nothing changed` };
}
