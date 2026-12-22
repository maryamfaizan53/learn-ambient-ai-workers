// Step 41: outreach on a schedule for the shop-to-shop referral channel (founder's "14.b"), with the founder's
// approval before every batch. Rules, all tested:
// - Only a shop that wrote to Ledger Desk first (opted in) is ever contacted; "stop" or a no ends it for good.
// - A follow-up goes only to a shop that has not replied, and not before its wait has passed.
// - A batch is a DRAFT until the founder approves it (POST /admin/outreach/approve); nothing in a draft is sent.
// - Each (batch, contact) is sent at most once: claimed as "sending" before the WhatsApp call; a failure with an
//   unknown result is "outcome_unknown" and is never retried automatically (the founder checks it).
// The phone numbers live only in Neon. Templates are fixed text the founder approved; the model writes none of it.
import type { Query } from "../db/types.ts";

export type Template = "first_follow_up" | "second_follow_up";
export const TEMPLATES: Record<Template, { waitDays: number; text: (label: string) => string }> = {
  // Drafts for the founder to edit. A WhatsApp template with the same words must be approved by Meta before use.
  first_follow_up: { waitDays: 2, text: () => "Assalam o alaikum! Aap ne Ledger Desk ke baare mein poocha tha. Kya hum aap ki dukaan ka udhaar ek hafte free rakh kar dikhayein? Jawab mein 'haan' likhein, ya 'stop' agar aap nahi chahte." },
  second_follow_up: { waitDays: 5, text: () => "Ledger Desk: aakhri yaad-dihani. Agar aap udhaar ka hisaab WhatsApp par rakhna chahein to 'haan' likhein. 'stop' likhein to hum dobara message nahi karenge." },
};

export type Contact = { id: string; label: string; optedInAt: string; optedOutAt?: string | null; repliedAt?: string | null; lastSentAt?: string | null; sentTemplates: Template[] };
export type Item = { batchId: string; contactId: string; text: string; state: "waiting" | "sending" | "sent" | "skipped" | "outcome_unknown" };

const days = (a: string, b: Date) => (b.getTime() - Date.parse(a)) / 86400_000;

/** Who is due for this template now. Pure, so the rules are tested without a database. */
export function dueFor(contacts: Contact[], template: Template, now: Date): Contact[] {
  const prev: Template | undefined = template === "second_follow_up" ? "first_follow_up" : undefined;
  return contacts.filter((c) => {
    if (c.optedOutAt) return false; // "stop" is final
    if (c.sentTemplates.includes(template)) return false; // never the same template twice
    if (prev && !c.sentTemplates.includes(prev)) return false;
    const since = c.lastSentAt ?? c.optedInAt;
    if (c.repliedAt && Date.parse(c.repliedAt) >= Date.parse(since)) return false; // they answered: a person replies, not a robot
    return days(since, now) >= TEMPLATES[template].waitDays;
  });
}

export type OutreachStore = ReturnType<typeof createOutreachStore>;

/** The founder's tracker. `q` runs as the database owner (these tables have no company and no app-role access). */
export function createOutreachStore(q: Query, now: () => Date = () => new Date()) {
  async function contacts(): Promise<Contact[]> {
    const r = await q(`SELECT c.id, c.label, c.opted_in_at, c.opted_out_at, c.replied_at,
        (SELECT max(i.sent_at) FROM outreach_items i WHERE i.contact_id = c.id AND i.state = 'sent') AS last_sent_at,
        coalesce((SELECT array_agg(DISTINCT b.template) FROM outreach_items i JOIN outreach_batches b ON b.id = i.batch_id
                  WHERE i.contact_id = c.id AND i.state IN ('sent', 'sending', 'outcome_unknown')), '{}') AS sent_templates
      FROM outreach_contacts c ORDER BY c.id`);
    const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
    return r.rows.map((x) => ({ id: x.id, label: x.label, optedInAt: iso(x.opted_in_at)!, optedOutAt: iso(x.opted_out_at), repliedAt: iso(x.replied_at), lastSentAt: iso(x.last_sent_at), sentTemplates: x.sent_templates }));
  }
  return {
    contacts,
    async addContact(c: { id: string; label: string; waId: string; referredBy?: string; optedInAt: string }) {
      if (!/^\d{10,15}$/.test(c.waId)) throw new Error("waId: digits only");
      await q(`INSERT INTO outreach_contacts (id, label, wa_id, referred_by, opted_in_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING`, [c.id, c.label, c.waId, c.referredBy ?? null, c.optedInAt]);
    },
    async markReply(waId: string, text: string) {
      const stop = /^\s*(stop|nahi|no|band karo)\s*$/i.test(text);
      await q(`UPDATE outreach_contacts SET replied_at = $2${stop ? ", opted_out_at = coalesce(opted_out_at, $2), stage = 'lost'" : ""} WHERE wa_id = $1`, [waId, now().toISOString()]);
    },
    /** Drafts a batch for everyone due. Returns its id and items; nothing is sent. */
    async draftBatch(template: Template): Promise<{ batchId: string; items: Item[] }> {
      const due = dueFor(await contacts(), template, now());
      const batchId = `${template}-${now().toISOString().slice(0, 16)}`;
      if (due.length === 0) return { batchId, items: [] };
      await q(`INSERT INTO outreach_batches (id, template) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING`, [batchId, template]);
      for (const c of due) await q(`INSERT INTO outreach_items (batch_id, contact_id, text) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [batchId, c.id, TEMPLATES[template].text(c.label)]);
      return { batchId, items: await this.items(batchId) };
    },
    async items(batchId: string): Promise<Item[]> {
      return (await q(`SELECT batch_id, contact_id, text, state FROM outreach_items WHERE batch_id = $1 ORDER BY contact_id`, [batchId])).rows
        .map((x) => ({ batchId: x.batch_id, contactId: x.contact_id, text: x.text, state: x.state }));
    },
    async approve(batchId: string): Promise<boolean> {
      return (await q(`UPDATE outreach_batches SET state = 'approved', approved_at = $2 WHERE id = $1 AND state = 'draft' RETURNING id`, [batchId, now().toISOString()])).rows.length > 0;
    },
    /** Sends what approved batches still owe. Each item is claimed before the call; a thrown send is not retried. */
    async sendApproved(send: (waId: string, text: string) => Promise<void>): Promise<{ sent: number; skipped: number; unknown: number }> {
      const out = { sent: 0, skipped: 0, unknown: 0 };
      const waiting = (await q(`SELECT i.batch_id, i.contact_id, i.text, c.wa_id, c.opted_out_at FROM outreach_items i
          JOIN outreach_batches b ON b.id = i.batch_id JOIN outreach_contacts c ON c.id = i.contact_id
          WHERE b.state = 'approved' AND i.state = 'waiting' ORDER BY i.batch_id, i.contact_id`)).rows;
      for (const w of waiting) {
        const claimed = (await q(`UPDATE outreach_items SET state = $3 WHERE batch_id = $1 AND contact_id = $2 AND state = 'waiting' RETURNING contact_id`,
          [w.batch_id, w.contact_id, w.opted_out_at ? "skipped" : "sending"])).rows.length > 0;
        if (!claimed) continue;
        if (w.opted_out_at) { out.skipped++; continue; } // said stop after the draft: never sent
        try {
          await send(w.wa_id, w.text);
          await q(`UPDATE outreach_items SET state = 'sent', sent_at = $3 WHERE batch_id = $1 AND contact_id = $2`, [w.batch_id, w.contact_id, now().toISOString()]);
          out.sent++;
        } catch {
          await q(`UPDATE outreach_items SET state = 'outcome_unknown' WHERE batch_id = $1 AND contact_id = $2`, [w.batch_id, w.contact_id]);
          out.unknown++;
        }
      }
      return out;
    },
    /** Funnel counts for docs/funnel.md: no names, no numbers of people's phones. */
    async funnel(): Promise<Record<string, number>> {
      const r = await q(`SELECT stage, count(*)::int AS n FROM outreach_contacts GROUP BY stage`);
      return Object.fromEntries(r.rows.map((x) => [x.stage, x.n]));
    },
  };
}
