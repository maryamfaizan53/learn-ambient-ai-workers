// Founder's "49a" (14 Dec 2026): month-end summaries reach owners without the Meta app. The founder runs
// `npm run summaries`, which lists each shop's unsent summary with a WhatsApp link that opens HER WhatsApp
// with the text filled in. She picks the owner and presses send herself; then marks it sent. Nothing is sent
// automatically.
import { describe, expect, it } from "vitest";
import { pgliteTenantDb } from "./contract/pglite-db.ts";
import { listUnsentSummaries, markSummarySent, whatsappLink } from "../src/process/summaries.ts";

describe("summaries sent by hand (49a)", () => {
  it("a link opens WhatsApp with the text filled in and no phone number in it", () => {
    const l = whatsappLink("Dukaan ka hisaab: Rs 1,500 baaki & 2 log");
    expect(l.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(l.split("text=")[1])).toBe("Dukaan ka hisaab: Rs 1,500 baaki & 2 log");
  });
  it("lists only unsent summaries, oldest first, with the shop's name; marking one sent removes it, once", async () => {
    const { raw } = await pgliteTenantDb();
    const q = (t: string, p?: unknown[]) => raw.query(t, p as any[]) as any;
    await raw.query(`INSERT INTO organization (id, name, slug, "createdAt") VALUES ('shop-a', 'Made-up Shop A', 'a', now()), ('shop-b', 'Made-up Shop B', 'b', now())`);
    await raw.query(`INSERT INTO owner_messages (company_id, key, text) VALUES ('shop-a', 'close:2026-12', 'A summary'), ('shop-b', 'close:2026-12', 'B summary')`);
    await raw.query(`INSERT INTO owner_messages (company_id, key, text, sent_at) VALUES ('shop-a', 'close:2026-11', 'old', now())`);
    const list = await listUnsentSummaries(q);
    expect(list.map((x) => [x.shop, x.text])).toEqual([["Made-up Shop A", "A summary"], ["Made-up Shop B", "B summary"]]);
    expect(await markSummarySent(q, list[0].seq)).toBe("marked");
    expect(await markSummarySent(q, list[0].seq)).toBe("already_sent");
    expect((await listUnsentSummaries(q)).map((x) => x.shop)).toEqual(["Made-up Shop B"]);
  });
});
