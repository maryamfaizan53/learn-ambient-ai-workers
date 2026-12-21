// Month-end summaries sent by hand (founder's "49a", 14 Dec 2026), until the Meta app exists (debt D4).
// Runs as the database owner from the founder's laptop (`npm run summaries`), across all shops: it lists
// what is waiting and gives a WhatsApp link that opens the founder's own WhatsApp with the text filled in.
// It never sends anything itself, and the link carries no phone number: she chooses the owner in WhatsApp.
export type Query = (text: string, params?: unknown[]) => Promise<{ rows: any[] }>;
export type Summary = { seq: number; shop: string; key: string; text: string; createdAt: string };

export function whatsappLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function listUnsentSummaries(q: Query): Promise<Summary[]> {
  const r = await q(`SELECT m.seq, coalesce(o.name, m.company_id) AS shop, m.key, m.text, m.created_at
                     FROM owner_messages m LEFT JOIN organization o ON o.id = m.company_id
                     WHERE m.sent_at IS NULL ORDER BY m.seq`);
  return r.rows.map((x) => ({ seq: Number(x.seq), shop: x.shop, key: x.key, text: x.text, createdAt: new Date(x.created_at).toISOString() }));
}

/** After she has pressed send in WhatsApp. A second call changes nothing. */
export async function markSummarySent(q: Query, seq: number): Promise<"marked" | "already_sent"> {
  const r = await q(`UPDATE owner_messages SET sent_at = clock_timestamp() WHERE seq = $1 AND sent_at IS NULL RETURNING seq`, [seq]);
  return r.rows.length ? "marked" : "already_sent";
}
