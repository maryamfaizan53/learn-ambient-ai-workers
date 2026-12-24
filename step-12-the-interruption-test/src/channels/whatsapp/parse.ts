// Parses the WhatsApp Cloud API webhook body into the few fields we use. Anything else is ignored.
// The sender's number (wa_id) only finds the link; the company and role come from the link, never the text.
import { z } from "zod";

const message = z.object({
  from: z.string().min(5).max(20),
  id: z.string().min(1).max(200),
  timestamp: z.string().optional(),
  type: z.string(),
  text: z.object({ body: z.string().max(4096) }).optional(),
  image: z.object({ id: z.string(), caption: z.string().max(1024).optional(), mime_type: z.string().optional() }).optional(),
});
const body = z.object({
  object: z.literal("whatsapp_business_account"),
  entry: z.array(z.object({ changes: z.array(z.object({ field: z.string(), value: z.object({ messages: z.array(message).optional() }).passthrough() })) })),
});

export type Inbound = { messageId: string; from: string; kind: "text" | "image" | "other"; text?: string; imageId?: string };

export function parseInbound(json: unknown): Inbound[] {
  const r = body.safeParse(json);
  if (!r.success) return [];
  const out: Inbound[] = [];
  for (const e of r.data.entry) for (const c of e.changes) {
    if (c.field !== "messages") continue;
    for (const m of c.value.messages ?? []) {
      if (m.type === "text" && m.text) out.push({ messageId: m.id, from: m.from, kind: "text", text: m.text.body });
      else if (m.type === "image" && m.image) out.push({ messageId: m.id, from: m.from, kind: "image", imageId: m.image.id, text: m.image.caption });
      else out.push({ messageId: m.id, from: m.from, kind: "other" });
    }
  }
  return out;
}
