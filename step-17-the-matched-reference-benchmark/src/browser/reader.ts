// Step 13: the model's one job in the browser: figures out of a page's text (route `read-statement`). It gets the text as a
// data block and gives back a shape; it holds no session, no tool and no address. What it says is checked in statement.ts.
import type { z } from "zod";
import { SpendingStop, type LimitStop } from "../identity/spending.ts";
import { Statement, type Reader } from "./statement.ts";

type Structured = { structured: <T>(tag: { companyId: string; duty: string; spendDuty?: string; spendKey?: string | null }, schema: z.ZodType<T>, system: string, user: string) => Promise<{ ok: true; value: T } | { ok: false; refusal: { kind: string; detail: string; stop?: LimitStop } }> };
export function portReader(port: Structured, companyId: string, duty: string): Reader {
  return async (system, user) => {
    const r = await port.structured({ companyId, duty: "read-statement", spendDuty: duty, spendKey: null }, Statement, system, user);
    if (r.ok) return { ok: true, value: r.value };
    if (r.refusal.stop) throw new SpendingStop(r.refusal.stop);
    return { ok: false, why: `the reading failed (${r.refusal.kind})` };
  };
}
