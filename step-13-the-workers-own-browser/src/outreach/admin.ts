// Step 41: the founder's outreach routes, ADMIN_TOKEN only (off unless configured). They never return phone
// numbers: items carry the contact id and the exact text that would be sent, so the founder approves words.
//   POST /admin/outreach {"action":"add","id":"ref-0001","label":"Shop F (referred by Grocer B)","waId":"...","optedInAt":"..."}
//   POST /admin/outreach {"action":"draft","template":"first_follow_up"}  -> the batch to read
//   POST /admin/outreach {"action":"approve","batchId":"..."}            -> sent at the next 8 AM run
//   POST /admin/outreach {"action":"funnel"}                              -> counts per stage
import { z } from "zod";
import { sameSecret } from "../deletion/forget-route.ts";
import type { OutreachStore } from "./outreach.ts";

const Body = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("add"), id: z.string().regex(/^ref-\d{4}$/), label: z.string().min(3).max(80), waId: z.string().regex(/^\d{10,15}$/), referredBy: z.string().max(80).optional(), optedInAt: z.iso.datetime() }),
  z.strictObject({ action: z.literal("draft"), template: z.enum(["first_follow_up", "second_follow_up"]) }),
  z.strictObject({ action: z.literal("approve"), batchId: z.string().min(5).max(80) }),
  z.strictObject({ action: z.literal("funnel") }),
]);

export async function outreachRoute(adminToken: string | undefined, store: () => OutreachStore, req: Request): Promise<Response> {
  if (!adminToken || adminToken.length < 32) return new Response("not found", { status: 404 });
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (req.method !== "POST" || !(await sameSecret(given, adminToken))) return new Response("refused", { status: 401 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return new Response("bad input", { status: 400 });
  const s = store();
  const json = (v: unknown) => Response.json(v);
  switch (b.data.action) {
    case "add": await s.addContact(b.data); return json({ added: b.data.id });
    case "draft": return json(await s.draftBatch(b.data.template));
    case "approve": return json({ approved: await s.approve(b.data.batchId) });
    case "funnel": return json(await s.funnel());
  }
}
