// Step 39: skills over MCP (the standard io.modelcontextprotocol/skills extension). Made-up shops only.
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/client";
import { SkillsClient } from "@modelcontextprotocol/client/ext/skills";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildMcpServer } from "../../src/mcp/server.ts";
import { createMemoryShopRulesStore, createNeonShopRulesStore, renderShopRules, type ShopRulesStore } from "../../src/skills/shop-rules.ts";
import { createLedgerSkillSource, SHOP_RULES_URI } from "../../src/skills/source.ts";
import { SHARED_SKILLS } from "../../src/skills/shared.ts";
import { createMemoryConnectRules, mayConnect } from "../../src/tenant/connect-rules.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { A, A_STAFF, B, world } from "../tenant/helpers.ts";

type Audit = { companyId: string; actor: string; detail: Record<string, string | number> };

async function connect(store: ShopRulesStore, who: typeof A, role: "owner" | "staff", opts: { form?: "yes" | "no"; audits?: Audit[]; roleNow?: string } = {}) {
  const w = world();
  const server = buildMcpServer({
    door: w.door, tenant: { ctx: who, role },
    skills: { store, audit: async (companyId, actor, detail) => { opts.audits?.push({ companyId, actor, detail }); }, currentRole: async () => opts.roleNow ?? role },
  });
  const client = new Client({ name: "t", version: "1" }, { capabilities: opts.form ? { elicitation: { form: {} } } : {} });
  if (opts.form) client.setRequestHandler("elicitation/create", async () => ({ action: "accept", content: { answer: opts.form! } }));
  const [ct, st] = InMemoryTransport.createLinkedPair();
  await server.connect(st); await client.connect(ct);
  return { client, skills: new SkillsClient(client) };
}

const RULES = { udhaarLimit: "5000", rules: ["Naye customer ko 1000 se zyada udhaar nahi"] };

describe("shared skills", () => {
  it("a shared skill that is a draft (not signed or not approved) is never served", async () => {
    // Today: using-ledger-desk is approved by the founder; business-or-personal waits for an accountant's signature.
    expect(SHARED_SKILLS.find((s) => s.path === "business-or-personal")!.approved).toBeNull();
    const { skills } = await connect(createMemoryShopRulesStore(), A, "owner");
    expect(skills.supported).toBe(true);
    expect((await skills.list()).skills.map((s) => s.uri)).toEqual(["skill://ledger-desk/using-ledger-desk/SKILL.md"]);
  });
  it("once approved, a shared skill is listed and its file verifies against the digest", async () => {
    const shared = [{ ...SHARED_SKILLS[0]!, approved: { by: "founder" as const, on: "2026-12-16" } }];
    const src = createLedgerSkillSource({ shared, shopRules: async () => undefined });
    const { skills } = await src.list({}, {} as any);
    expect(skills.map((s) => s.uri)).toEqual(["skill://ledger-desk/using-ledger-desk/SKILL.md"]);
    expect((await src.read("skill://ledger-desk/using-ledger-desk/SKILL.md", {} as any)) && true).toBe(true);
    expect(await src.read("skill://ledger-desk/business-or-personal/SKILL.md", {} as any)).toBeUndefined();
  });
});

describe("the shop's own rules", () => {
  it("draft first, never served; the owner approves in the app's form; then served, verified and audited", async () => {
    const store = createMemoryShopRulesStore();
    const audits: Audit[] = [];
    const { client, skills } = await connect(store, A, "owner", { form: "yes", audits });
    const d: any = await client.callTool({ name: "set_shop_rules", arguments: RULES });
    expect(d.structuredContent).toEqual({ version: 1, state: "draft" });
    expect((await skills.list()).skills.map((s) => s.uri)).not.toContain(SHOP_RULES_URI);
    const ok: any = await client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    expect(ok.structuredContent).toEqual({ version: 1, state: "approved" });
    expect(audits).toEqual([{ companyId: "shop-a", actor: "owner-a", detail: { what: "skill", skill: "shop-rules", version: 1 } }]);
    const listing = await skills.list();
    expect(listing.skills.map((s) => s.uri)).toContain(SHOP_RULES_URI);
    // Caching: on protocol 2025-11-25 (what this SDK negotiates) a listing carries no cache fields, so nothing may
    // reuse it; on 2026-07-28 the extension sends the hint we set: ttlMs 0, cacheScope "private" (src/skills/source.ts).
    expect(listing.cacheScope === undefined || listing.cacheScope === "private").toBe(true);
    const file = await skills.read(listing.skills.find((s) => s.uri === SHOP_RULES_URI)!);
    expect(file.text).toMatch(/Rs 5000\.00/);
    expect(file.text).toMatch(/Naye customer ko 1000 se zyada udhaar nahi/);
  });
  it("if the owner says no in the form, nothing is approved", async () => {
    const store = createMemoryShopRulesStore();
    const { client, skills } = await connect(store, A, "owner", { form: "no" });
    await client.callTool({ name: "set_shop_rules", arguments: RULES });
    await client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    expect(await store.latestApproved("shop-a")).toBeUndefined();
    expect((await skills.list()).skills.map((s) => s.uri)).not.toContain(SHOP_RULES_URI);
  });
  it("a newer draft doesn't replace what is served until it is approved", async () => {
    const store = createMemoryShopRulesStore();
    const { client, skills } = await connect(store, A, "owner", { form: "yes" });
    await client.callTool({ name: "set_shop_rules", arguments: RULES });
    await client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    await client.callTool({ name: "set_shop_rules", arguments: { udhaarLimit: "9000", rules: [] } });
    const file = await skills.read((await skills.list()).skills.find((s) => s.uri === SHOP_RULES_URI)!);
    expect(file.text).toMatch(/version 1/);
    expect(file.text).not.toMatch(/9000/);
  });
  it("in an app that can't show a form, approving says so plainly and approves nothing (no HTTP error)", async () => {
    const store = createMemoryShopRulesStore();
    const { client } = await connect(store, A, "owner");
    await client.callTool({ name: "set_shop_rules", arguments: RULES });
    const r: any = await client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    expect(r.structuredContent).toEqual({ version: 1, state: "draft", reason: "no_form_in_this_app" });
    expect(r.content[0].text).toMatch(/can't show the owner a yes\/no form/);
    expect(await store.latestApproved("shop-a")).toBeUndefined();
  });
  it("staff can't write or approve; an owner demoted since connecting can't approve", async () => {
    const store = createMemoryShopRulesStore();
    const staff = await connect(store, A_STAFF, "staff", { form: "yes" });
    expect(((await staff.client.callTool({ name: "set_shop_rules", arguments: RULES })) as any).isError).toBe(true);
    const owner = await connect(store, A, "owner", { form: "yes", roleNow: "staff" });
    await owner.client.callTool({ name: "set_shop_rules", arguments: RULES });
    const r: any = await owner.client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    expect(r.isError).toBe(true);
    expect(await store.latestApproved("shop-a")).toBeUndefined();
  });
  it("a rule with a phone number in it is refused, not cleaned", async () => {
    const { client } = await connect(createMemoryShopRulesStore(), A, "owner");
    const r: any = await client.callTool({ name: "set_shop_rules", arguments: { udhaarLimit: null, rules: ["Call 0300 1234567 before udhaar"] } });
    expect(r.isError).toBe(true);
  });
  it("the rendered skill never lets the AI post or confirm by itself", () => {
    const md = renderShopRules({ ...RULES, udhaarLimit: "5000.00", version: 2, state: "approved" });
    expect(md).toMatch(/^---\nname: shop-rules\n/);
    expect(md).toMatch(/posted only after the owner says yes/);
  });
});

// Step 39, founder's choice (18 Dec 2026, "han quickly bna dia jai"): Claude and ChatGPT didn't read skills over the
// extension in her test, so a read-only tool shows the approved rules. It never shows a draft and changes nothing.
describe("show_shop_rules (read-only)", () => {
  it("says none are approved yet, then shows only the approved version, never a newer draft", async () => {
    const store = createMemoryShopRulesStore();
    const { client } = await connect(store, A, "owner", { form: "yes" });
    const tools = (await client.listTools()).tools;
    expect(tools.find((t) => t.name === "show_shop_rules")?.annotations?.readOnlyHint).toBe(true);
    const none: any = await client.callTool({ name: "show_shop_rules", arguments: {} });
    expect(none.structuredContent).toEqual({ approved: null });
    expect(none.content[0].text).toMatch(/no approved rules/i);
    await client.callTool({ name: "set_shop_rules", arguments: RULES });
    const stillNone: any = await client.callTool({ name: "show_shop_rules", arguments: {} });
    expect(stillNone.structuredContent).toEqual({ approved: null });
    await client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    await client.callTool({ name: "set_shop_rules", arguments: { udhaarLimit: "9000", rules: [] } });
    const shown: any = await client.callTool({ name: "show_shop_rules", arguments: {} });
    expect(shown.structuredContent).toEqual({ approved: { version: 1, udhaarLimit: "5000.00", rules: RULES.rules } });
    expect(shown.content[0].text).toMatch(/Naye customer ko 1000 se zyada udhaar nahi/);
    expect(shown.content[0].text).not.toMatch(/9000/);
  });
  it("staff can't read it (owner only, like the rules themselves)", async () => {
    const store = createMemoryShopRulesStore();
    const staff = await connect(store, A_STAFF, "staff");
    expect(((await staff.client.callTool({ name: "show_shop_rules", arguments: {} })) as any).isError).toBe(true);
  });
  it("Tenant isolation: B never sees A's approved rules", async () => {
    const store = createMemoryShopRulesStore();
    const a = await connect(store, A, "owner", { form: "yes" });
    await a.client.callTool({ name: "set_shop_rules", arguments: RULES });
    await a.client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    const b = await connect(store, B, "owner");
    const r: any = await b.client.callTool({ name: "show_shop_rules", arguments: {} });
    expect(r.structuredContent).toEqual({ approved: null });
    expect(JSON.stringify(r)).not.toMatch(/Naye customer|5000/);
  });
});

describe("Tenant isolation: one shop's skill is never listed or served to another", () => {
  it("B lists nothing and can't read A's rules by URI; with its own rules, B gets only its own", async () => {
    const store = createMemoryShopRulesStore();
    const a = await connect(store, A, "owner", { form: "yes" });
    await a.client.callTool({ name: "set_shop_rules", arguments: RULES });
    await a.client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    const b = await connect(store, B, "owner", { form: "yes" });
    expect((await b.skills.list()).skills.map((s) => s.uri)).not.toContain(SHOP_RULES_URI);
    await expect(b.client.readResource({ uri: SHOP_RULES_URI })).rejects.toThrow();
    await b.client.callTool({ name: "set_shop_rules", arguments: { udhaarLimit: "300", rules: [] } });
    await b.client.callTool({ name: "approve_shop_rules", arguments: { version: 1 } });
    const fileB = await b.skills.read((await b.skills.list()).skills.find((s) => s.uri === SHOP_RULES_URI)!);
    expect(fileB.text).toMatch(/Rs 300\.00/);
    expect(fileB.text).not.toMatch(/5000|Naye customer/);
  });
  it("in Neon (PGlite, forced row-level security): versions are per shop, and A's rows are invisible to B", async () => {
    const store = createNeonShopRulesStore(await pgliteTenantDb());
    expect((await store.draft(A, RULES)).version).toBe(1);
    expect((await store.draft(B, { udhaarLimit: null, rules: [] })).version).toBe(1);
    expect(await store.approve(B, 2)).toBeUndefined();
    const ap = await store.approve(A, 1);
    expect(ap).toMatchObject({ version: 1, state: "approved", udhaarLimit: "5000.00" });
    expect(await store.latestApproved("shop-b")).toBeUndefined();
    expect(await store.approve(A, 1)).toBeUndefined(); // an approved version is never approved twice
  });
});

describe("who may connect (founder's 11.a: only the owner)", () => {
  it("default is owner only; the owner may let staff connect; the owner can never be removed", async () => {
    const rules = createMemoryConnectRules();
    expect(mayConnect(await rules.rolesFor("shop-a"), "owner")).toBe(true);
    expect(mayConnect(await rules.rolesFor("shop-a"), "staff")).toBe(false);
    expect(mayConnect(await rules.rolesFor("shop-a"), "system")).toBe(false);
    await rules.set("shop-a", "owner-a", ["owner", "staff"]);
    expect(mayConnect(await rules.rolesFor("shop-a"), "staff")).toBe(true);
    expect(mayConnect(await rules.rolesFor("shop-b"), "staff")).toBe(false);
    await expect(rules.set("shop-a", "owner-a", ["staff"])).rejects.toThrow();
  });
});
