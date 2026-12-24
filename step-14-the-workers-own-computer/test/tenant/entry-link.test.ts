// Founder's "a" (16 Dec 2026): where the AI app can't show a yes/no form, the owner gets a signed link for ONE
// waiting entry, opens it in a browser, signs in and presses Haan or Nahi. Opening changes nothing; answering
// works once, only for the link's person, only while their role allows it and the entry is still waiting.
import { describe, expect, it } from "vitest";
import { mintApprovalToken, type LinkClaims } from "../../src/approvals/links.ts";
import { answerEntryLink, entryLinkPage, isEntryLink, showEntryLink, type EntryLinkDeps } from "../../src/approvals/entry-link.ts";
import { A, req, world } from "./helpers.ts";

const SECRET = "a-made-up-test-secret-of-32-chars-or-more";

async function setup() {
  const w = world();
  const p = await w.door.proposeUdhaar(A, { messageId: "m-1", customerName: "Customer Aye", kind: "udhaar", amount: "500" });
  const id = (p as { proposalId: string }).proposalId;
  const used = new Set<string>();
  const audited: Record<string, string>[] = [];
  const deps: EntryLinkDeps = {
    secret: SECRET, sessions: w.sessions, authority: w.authority,
    pending: (c) => w.door.pending(c),
    confirm: (c, proposalId, answer) => w.door.confirmUdhaar(c, { proposalId, answer }),
    async useOnce(c, n) { const k = `${c}|${n}`; if (used.has(k)) return false; used.add(k); return true; },
    async audit(_c, d) { audited.push(d); },
  };
  const mint = (over: Partial<LinkClaims> = {}, ttl = 3600) =>
    mintApprovalToken(SECRET, { companyId: "shop-a", userId: "owner-a", action: "confirm_udhaar", ref: id, ...over }, ttl);
  return { w, id, deps, audited, mint };
}
const open = (token: string | null) => req("/approve", token);

describe("the per-entry link", () => {
  it("is recognised only for confirm_udhaar tokens", async () => {
    const { mint } = await setup();
    expect(await isEntryLink(SECRET, await mint())).toBe(true);
    expect(await isEntryLink(SECRET, await mint({ action: "approve_close" }))).toBe(false);
    expect(await isEntryLink(SECRET, "junk")).toBe(false);
  });
  it("not signed in: asks to sign in, and opening changes nothing", async () => {
    const { w, id, deps, mint } = await setup();
    expect(await showEntryLink(deps, open(null), await mint())).toEqual({ kind: "sign_in" });
    expect((await w.door.pending(A)).map((x) => x.proposalId)).toContain(id);
  });
  it("the owner sees the entry, presses Haan once: posted once, audited, and the link is spent", async () => {
    const { w, id, deps, audited, mint } = await setup();
    const t = await mint();
    expect((await showEntryLink(deps, open("tok-a"), t)).kind).toBe("ask");
    expect(await answerEntryLink(deps, open("tok-a"), t, "yes")).toEqual({ kind: "done", posted: true });
    expect((await w.door.pending(A)).map((x) => x.proposalId)).not.toContain(id);
    expect(audited).toEqual([{ action: "confirm_udhaar", via: "entry_link", ref: id, answer: "yes", result: "posted" }]);
    const again = await answerEntryLink(deps, open("tok-a"), t, "yes");
    expect(again).toMatchObject({ kind: "refused", status: 409 });
    expect(audited).toHaveLength(1);
  });
  it("Nahi records nothing", async () => {
    const { deps, mint } = await setup();
    expect(await answerEntryLink(deps, open("tok-a"), await mint(), "no")).toEqual({ kind: "done", posted: false });
  });
  it("another person, even signed in to the same shop or another shop, is refused", async () => {
    const { deps, audited, mint } = await setup();
    const t = await mint();
    expect(await answerEntryLink(deps, open("tok-a-staff"), t, "yes")).toMatchObject({ kind: "refused", status: 403 });
    expect(await answerEntryLink(deps, open("tok-b"), t, "yes")).toMatchObject({ kind: "refused", status: 403 });
    expect(audited).toEqual([]);
  });
  it("a link minted for a staff member is refused by the role check, read now", async () => {
    const { deps, mint } = await setup();
    expect(await answerEntryLink(deps, open("tok-a-staff"), await mint({ userId: "staff-a" }), "yes")).toMatchObject({ kind: "refused", status: 403 });
  });
  it("an owner removed after the link was sent is refused", async () => {
    const { w, deps, mint } = await setup();
    const t = await mint();
    w.authority.remove("shop-a", "owner-a");
    expect(await answerEntryLink(deps, open("tok-a"), t, "yes")).toMatchObject({ kind: "refused", status: 403 });
  });
  it("expired, forged, wrong-action and wrong-answer links are refused", async () => {
    const { deps, mint } = await setup();
    expect(await answerEntryLink(deps, open("tok-a"), await mint({}, -1), "yes")).toMatchObject({ kind: "refused", status: 403 });
    expect(await answerEntryLink(deps, open("tok-a"), (await mint()).replace(/.$/, "x"), "yes")).toMatchObject({ kind: "refused" });
    expect(await answerEntryLink(deps, open("tok-a"), await mint({ action: "approve_close" }), "yes")).toMatchObject({ kind: "refused", status: 403 });
    expect(await answerEntryLink(deps, open("tok-a"), await mint(), "maybe")).toMatchObject({ kind: "refused", status: 400 });
  });
  it("an entry no longer waiting is refused", async () => {
    const { w, id, deps, mint } = await setup();
    await w.door.confirmUdhaar(A, { proposalId: id, answer: "no" });
    expect(await answerEntryLink(deps, open("tok-a"), await mint(), "yes")).toMatchObject({ kind: "refused", status: 409 });
  });
  it("the page escapes the entry text and locks itself down", async () => {
    const res = entryLinkPage({ kind: "ask", question: "<script>x</script> Rs 500" }, "tok");
    const html = await res.text();
    expect(html).not.toContain("<script>x</script>");
    expect(html).toContain("&lt;script&gt;");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});
