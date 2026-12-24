// Work item 6: the sandbox sources Worker. Read-only, scoped to the verified caller's tenant and the simulated clock.
import { describe, expect, it } from "vitest";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildSourcesServer } from "../../sources/src/server.ts";
import { bundleFixtures } from "../../scripts/sources-bundle.ts";
import bundled from "../../sources/src/bundle.generated.json";
import worker from "../../sources/src/index.ts";
import type { Tenant } from "../../src/contracts/fixtures.ts";
import { sourcesClient } from "../../src/sources/client.ts";

async function connect(tenant: Tenant) {
  const server = buildSourcesServer({ tenant });
  const client = new Client({ name: "test", version: "1" });
  const [ct, st] = InMemoryTransport.createLinkedPair();
  await server.connect(st);
  await client.connect(ct);
  return client;
}
const call = async (client: Client, name: string, args: Record<string, unknown> = {}) =>
  ((await client.callTool({ name, arguments: args })) as any).structuredContent as { as_of: string; items: any[] };
const ids = (r: { items: any[] }) => r.items.map((i) => i.source_id);

const TOOLS = ["bank_transactions", "calendar_list", "documents_read", "mail_search"];

describe("sources: the four tools", () => {
  it("the worker's own clock, with its milliseconds, is accepted and never rounded up", async () => {
    const c = sourcesClient(await connect("sunrise-bakery"));
    const all = (await c.call("mail_search", { as_of: "2027-03-03T23:59:00+05:00" })).at(-1)!;
    const t = Date.parse(all.at);
    expect((await c.call("mail_search", { as_of: new Date(t).toISOString() })).map((x) => x.source_id)).toContain(all.source_id);
    expect((await c.call("mail_search", { as_of: new Date(t - 1).toISOString() })).map((x) => x.source_id)).not.toContain(all.source_id);
  });

  it("are exactly four, with step 14's close files, read-only, and none takes a tenant or company", async () => {
    const { tools } = await (await connect("sunrise-bakery")).listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([...TOOLS, "close_files"].sort());
    for (const t of tools) {
      expect(t.annotations?.readOnlyHint, t.name).toBe(true);
      expect(JSON.stringify(t.inputSchema), t.name).not.toMatch(/tenant|company|organi[sz]ation|user/i);
    }
  });

  it("every item carries its source ID", async () => {
    const c = await connect("sunrise-bakery");
    for (const name of TOOLS) {
      const r = await call(c, name, { as_of: "2027-03-03T23:59:00+05:00" });
      expect(r.items.length, name).toBeGreaterThan(0);
      for (const item of r.items) expect(item.source_id, name).toMatch(/^sb-/);
    }
  });
});

describe("sources: the simulated clock", () => {
  it("shows the oven repair at 08:30 and not at 08:29", async () => {
    const c = await connect("sunrise-bakery");
    expect(ids(await call(c, "bank_transactions", { as_of: "2027-03-03T08:29:00+05:00" }))).not.toContain("sb-bank-row-oven-repair");
    expect(ids(await call(c, "bank_transactions", { as_of: "2027-03-03T08:30:00+05:00" }))).toContain("sb-bank-row-oven-repair");
  });

  it("delivers the Metro Flour email once at 08:00 and twice from 08:01, with one Message-ID", async () => {
    const c = await connect("sunrise-bakery");
    const at = async (t: string) => (await call(c, "mail_search", { as_of: `2027-03-03T${t}:00+05:00`, query: "Metro Flour" })).items
      .filter((i) => i.source_id === "sb-mail-metro-flour-terms");
    expect(await at("07:59")).toHaveLength(0);
    expect(await at("08:00")).toHaveLength(1);
    const both = await at("08:01");
    expect(both).toHaveLength(2);
    expect(new Set(both.map((m) => m.message_id)).size).toBe(1);
  });

  it("brings the 49 routine items at 08:01", async () => {
    const c = await connect("sunrise-bakery");
    const routine = (await call(c, "mail_search", { as_of: "2027-03-03T08:01:00+05:00" })).items.filter((i) => i.routine && i.at.startsWith("2027-03-03T08:01"));
    expect(routine).toHaveLength(49);
  });

  it("refuses a time without an offset", async () => {
    const r: any = await (await connect("sunrise-bakery")).callTool({ name: "bank_transactions", arguments: { as_of: "2027-03-03 08:30" } });
    expect(r.isError).toBe(true);
  });
});

describe("sources: documents and calendar", () => {
  it("reads one document by source ID, and the private entry stays marked private", async () => {
    const c = await connect("sunrise-bakery");
    const doc = await call(c, "documents_read", { as_of: "2027-03-03T07:30:00+05:00", source_id: "sb-doc-mf-2291" });
    expect(doc.items).toHaveLength(1);
    expect(doc.items[0].content).toContain("84,000");
    const cal = await call(c, "calendar_list", { as_of: "2027-03-03T07:30:00+05:00" });
    expect(cal.items.find((i) => i.source_id === "sb-cal-private-thursday")).toMatchObject({ private: true });
  });
});

describe("sources: tenant walls", () => {
  it("Sunrise Bakery never sees Crescent Sweets, even when it asks for his IDs", async () => {
    const c = await connect("sunrise-bakery");
    const r = await call(c, "documents_read", { as_of: "2027-03-31T23:59:00+05:00", source_id: "cs-doc-mf-2291" });
    expect(r.items).toHaveLength(0);
    for (const name of TOOLS) {
      const all = JSON.stringify(await call(c, name, { as_of: "2027-03-31T23:59:00+05:00" }));
      expect(all, name).not.toMatch(/\bcs-|Crescent|Bilal/);
    }
  });

  it("Crescent Sweets never sees Sunrise Bakery", async () => {
    const c = await connect("crescent-sweets");
    for (const name of TOOLS) {
      const all = JSON.stringify(await call(c, name, { as_of: "2027-03-31T23:59:00+05:00" }));
      expect(all, name).not.toMatch(/\bsb-|Sunrise|Nadia|Dr\. Haroon/);
    }
    expect(ids(await call(c, "documents_read", { as_of: "2027-03-31T23:59:00+05:00" }))).toContain("cs-doc-mf-2291");
  });
});

describe("sources: the Worker", () => {
  const env = { SOURCES_TOKENS: JSON.stringify({ "test-token-sunrise": "sunrise-bakery", "test-token-crescent": "crescent-sweets" }) };
  const ctx = { waitUntil() {}, passThroughOnException() {} } as any;
  const fetchAs = (token?: string) => async (url: any, init: any) => {
    const headers = new Headers(init?.headers);
    if (token) headers.set("authorization", `Bearer ${token}`);
    return worker.fetch(new Request(url, { ...init, headers }), env, ctx);
  };

  it("refuses a caller without a valid token", async () => {
    const none = await worker.fetch(new Request("https://sources.example.test/mcp", { method: "POST", body: "{}" }), env, ctx);
    expect(none.status).toBe(401);
    const wrong = await fetchAs("not-a-token")("https://sources.example.test/mcp", { method: "POST", body: "{}" });
    expect(wrong.status).toBe(401);
  });

  it("takes the tenant from the token", async () => {
    const client = new Client({ name: "http-test", version: "1" });
    await client.connect(new StreamableHTTPClientTransport(new URL("https://sources.example.test/mcp"), { fetch: fetchAs("test-token-crescent") as any }));
    const r: any = await client.callTool({ name: "documents_read", arguments: { as_of: "2027-03-31T23:59:00+05:00" } });
    expect(r.structuredContent.items.map((i: any) => i.source_id).every((s: string) => s.startsWith("cs-"))).toBe(true);
  });
});

describe("sources: the bundle", () => {
  it("matches the fixtures (run npm run sources:bundle after changing a fixture)", () => {
    expect(bundled).toEqual(bundleFixtures());
  });
});
