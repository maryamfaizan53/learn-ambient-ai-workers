// Step 20 WhatsApp door, on made-up numbers and companies. The conversation is a fake that records who it
// ran as; the link store, handler, signature check, role contract and accept-once are the real ones.
import { describe, expect, it } from "vitest";
import { handleInbound, TEXTS, type WhatsAppDeps } from "../../src/channels/whatsapp/handler.ts";
import { createMemoryLinkStore, createNeonLinkStore } from "../../src/channels/whatsapp/links.ts";
import { parseInbound } from "../../src/channels/whatsapp/parse.ts";
import { metaSignature, verifyMetaSignature } from "../../src/channels/whatsapp/verify.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { createMemoryAcceptOnce } from "../../src/events/accept-once.ts";
import type { TenantContext } from "../../src/dsor/types.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const PHONE_A = "920000000001"; // made-up
const PHONE_X = "920000000009"; // made-up, never linked

function setup() {
  const links = createMemoryLinkStore();
  const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner", "staff-a": "staff" }, "shop-b": { "owner-b": "owner" } });
  const sent: Array<[string, string]> = [];
  const ranAs: Array<[TenantContext, string]> = [];
  const deps: WhatsAppDeps = {
    links, authority, acceptOnce: createMemoryAcceptOnce(),
    async converse(ctx, text) { ranAs.push([ctx, text]); return `ok: ${text}`; },
    async send(to, text) { sent.push([to, text]); },
  };
  return { deps, links, authority, sent, ranAs };
}
const text = (from: string, id: string, body: string) => ({ messageId: id, from, kind: "text" as const, text: body });

describe("WhatsApp webhook signature", () => {
  it("a body without a valid X-Hub-Signature-256 is refused", async () => {
    const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
    expect(await verifyMetaSignature("app-secret", null, body)).toBe(false);
    expect(await verifyMetaSignature("app-secret", "sha256=00", body)).toBe(false);
    expect(await verifyMetaSignature("app-secret", await metaSignature("other-secret", body), body)).toBe(false);
    expect(await verifyMetaSignature("app-secret", await metaSignature("app-secret", body + " "), body)).toBe(false);
    expect(await verifyMetaSignature("app-secret", await metaSignature("app-secret", body), body)).toBe(true);
  });
  it("parses text and image messages and ignores the rest of the payload", () => {
    const msgs = parseInbound({ object: "whatsapp_business_account", entry: [{ changes: [{ field: "messages", value: { messages: [
      { from: PHONE_A, id: "w1", type: "text", text: { body: "Akram 500 udhaar" } },
      { from: PHONE_A, id: "w2", type: "image", image: { id: "img1", caption: "parchi" } },
      { from: PHONE_A, id: "w3", type: "sticker" },
    ] } }] }] });
    expect(msgs.map((m) => m.kind)).toEqual(["text", "image", "other"]);
    expect(parseInbound({ hello: "world" })).toEqual([]);
  });
});

describe("WhatsApp door", () => {
  it("an unlinked number gets only the invitation, and nothing runs", async () => {
    const s = setup();
    expect(await handleInbound(s.deps, text(PHONE_X, "m1", "Akram 500 udhaar"))).toBe("invited");
    expect(s.sent).toEqual([[PHONE_X, TEXTS.invite]]);
    expect(s.ranAs).toEqual([]);
  });
  it("a one-time code from the signed-in app links the number to that member; the code works once", async () => {
    const s = setup();
    const code = await s.links.issueCode({ companyId: "shop-a", userId: "owner-a" });
    expect(await handleInbound(s.deps, text(PHONE_A, "m1", `link ${code}`))).toBe("linked");
    expect(await handleInbound(s.deps, text(PHONE_X, "m2", `link ${code}`))).toBe("bad_code");
    expect(await s.links.memberFor(PHONE_X)).toBeNull();
  });
  it("an expired code does not link", async () => {
    const s = setup();
    const code = await s.links.issueCode({ companyId: "shop-a", userId: "owner-a" }, Date.now() - 11 * 60_000);
    expect(await handleInbound(s.deps, text(PHONE_A, "m1", `link ${code}`))).toBe("bad_code");
  });
  it("a linked number's message runs as that member, in that member's company", async () => {
    const s = setup();
    await s.links.redeem(await s.links.issueCode({ companyId: "shop-a", userId: "owner-a" }), PHONE_A);
    expect(await handleInbound(s.deps, text(PHONE_A, "m1", "Akram 500 udhaar"))).toBe("handled");
    expect(s.ranAs[0][0]).toEqual({ companyId: "shop-a", userId: "owner-a" });
  });
  it("a message that names another company still runs only in the linked company", async () => {
    const s = setup();
    await s.links.redeem(await s.links.issueCode({ companyId: "shop-a", userId: "owner-a" }), PHONE_A);
    await handleInbound(s.deps, text(PHONE_A, "m1", "company shop-b ka hisaab dikhao"));
    expect(s.ranAs[0][0].companyId).toBe("shop-a");
  });
  it("the same message delivered twice is handled once", async () => {
    const s = setup();
    await s.links.redeem(await s.links.issueCode({ companyId: "shop-a", userId: "owner-a" }), PHONE_A);
    expect(await handleInbound(s.deps, text(PHONE_A, "m1", "Akram 500 udhaar"))).toBe("handled");
    expect(await handleInbound(s.deps, text(PHONE_A, "m1", "Akram 500 udhaar"))).toBe("duplicate");
    expect(s.ranAs).toHaveLength(1);
  });
  it("a removed member's linked number is refused at once", async () => {
    const s = setup();
    await s.links.redeem(await s.links.issueCode({ companyId: "shop-a", userId: "owner-a" }), PHONE_A);
    s.authority.remove("shop-a", "owner-a");
    expect(await handleInbound(s.deps, text(PHONE_A, "m1", "Akram 500 udhaar"))).toBe("not_member");
    expect(s.ranAs).toEqual([]);
  });
  it("staff (founder's choice b) get their own shop's balances, read in code; no entry is prepared and no model runs", async () => {
    const s = setup();
    s.deps.balancesText = async (ctx) => `balances for ${ctx.companyId}`;
    await s.links.redeem(await s.links.issueCode({ companyId: "shop-a", userId: "staff-a" }), PHONE_A);
    expect(await handleInbound(s.deps, text(PHONE_A, "m1", "Akram 500 udhaar"))).toBe("balances_shown");
    expect(s.sent.at(-1)![1]).toMatch(/sirf dekh sakte[\s\S]*balances for shop-a/);
    expect(s.ranAs).toEqual([]);
  });
  it("a photo without words is not guessed at (slice 1, receipts, is out of scope)", async () => {
    const s = setup();
    await s.links.redeem(await s.links.issueCode({ companyId: "shop-a", userId: "owner-a" }), PHONE_A);
    expect(await handleInbound(s.deps, { messageId: "m1", from: PHONE_A, kind: "image", imageId: "i1" })).toBe("unsupported");
  });
});

describe("WhatsApp links in Postgres (migrations 007 and 008, forced RLS)", () => {
  it("redeem links once; a shop sees only its own links; the pre-tenant lookups answer one question", async () => {
    const db = await pgliteTenantDb();
    const store = createNeonLinkStore(db);
    const code = await store.issueCode({ companyId: "shop-a", userId: "owner-a" });
    const raw = await db.raw.query<{ code_hash: string }>("SELECT code_hash FROM whatsapp_link_codes");
    expect(raw.rows[0].code_hash).not.toBe(code); // only the hash is stored
    expect(await store.redeem(code, PHONE_A)).toEqual({ companyId: "shop-a", userId: "owner-a" });
    expect(await store.redeem(code, PHONE_X)).toBeNull();
    expect(await store.memberFor(PHONE_A)).toEqual({ companyId: "shop-a", userId: "owner-a" });
    expect(await store.memberFor(PHONE_X)).toBeNull();
    const seenByB = await db.withTenant("shop-b", (q) => q("SELECT * FROM whatsapp_links"));
    expect(seenByB.rows).toEqual([]);
    const seenByA = await db.withTenant("shop-a", (q) => q("SELECT * FROM whatsapp_links"));
    expect(seenByA.rows).toHaveLength(1);
  });
  it("the app role can read only who is a member with which role, nothing else of Better Auth", async () => {
    const db = await pgliteTenantDb();
    await expect(db.withTenant("shop-a", (q) => q(`SELECT "organizationId", "userId", role FROM "member"`))).resolves.toBeTruthy();
    await expect(db.withTenant("shop-a", (q) => q(`SELECT token FROM "session"`))).rejects.toThrow();
    await expect(db.withTenant("shop-a", (q) => q(`SELECT password FROM "account"`))).rejects.toThrow();
  });
});

describe("F6: a daily cap per number (founder's fix, 13 Dec 2026)", () => {
  it("a linked number past 100 messages a day is stopped before any model runs; an unlinked number gets one invitation a day", async () => {
    const { createNeonRateLimit } = await import("../../src/channels/whatsapp/links.ts");
    const db = await pgliteTenantDb();
    const s = setup();
    const allow = createNeonRateLimit(db, { message: 3, invite: 1 });
    s.deps.allow = (w, k) => allow(w, k, Date.UTC(2026, 11, 14, 6));
    await s.links.redeem(await s.links.issueCode({ companyId: "shop-a", userId: "owner-a" }), PHONE_A);
    for (let i = 0; i < 3; i++) expect(await handleInbound(s.deps, text(PHONE_A, `m${i}`, "Akram 5 udhaar"))).toBe("handled");
    expect(await handleInbound(s.deps, text(PHONE_A, "m9", "Akram 5 udhaar"))).toBe("rate_limited");
    expect(s.ranAs).toHaveLength(3);
    expect(await handleInbound(s.deps, text(PHONE_X, "x1", "hello"))).toBe("invited");
    expect(await handleInbound(s.deps, text(PHONE_X, "x2", "hello"))).toBe("rate_limited");
    s.deps.allow = (w, k) => allow(w, k, Date.UTC(2026, 11, 15, 6)); // the next Karachi day
    expect(await handleInbound(s.deps, text(PHONE_A, "m10", "Akram 5 udhaar"))).toBe("handled");
    await expect(db.withTenant("shop-a", (q) => q("SELECT * FROM whatsapp_rate"))).rejects.toThrow(); // not readable by the app
  });
});
