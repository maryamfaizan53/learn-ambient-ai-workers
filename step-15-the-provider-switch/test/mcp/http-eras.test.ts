// Step 40: Claude now connects with the 2026-07-28 protocol (server/discover, no initialize); older clients still
// send initialize. Both must work through the same HTTP handler the Worker uses.
import { describe, expect, it } from "vitest";
import { createMcpHandler } from "agents/mcp/server";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { buildMcpServer } from "../../src/mcp/server.ts";
import { A, world } from "../tenant/helpers.ts";

async function connectOver(mode: "auto" | "legacy", caps: Record<string, unknown> = {}, opts: { role?: string; entryLink?: (c: any, id: string) => Promise<string> } = {}) {
  const w = world();
  const h = createMcpHandler((c: any) => buildMcpServer({ door: w.door, tenant: c.authInfo.extra.tenant, log: () => {}, entryLink: opts.entryLink }), { route: "/mcp" });
  const ai = { authInfo: { token: "t", clientId: "c", scopes: [], extra: { tenant: { ctx: A, role: opts.role ?? "owner" } } } } as any;
  const methods: string[] = [];
  const fetchFn = async (url: any, init: any) => {
    if (init?.body) methods.push(JSON.parse(String(init.body)).method);
    return h.fetch(new Request(url, init), ai);
  };
  const client = new Client({ name: "era-test", version: "1" }, { versionNegotiation: { mode }, capabilities: caps } as any);
  await client.connect(new StreamableHTTPClientTransport(new URL("https://example.test/mcp"), { fetch: fetchFn as any }));
  const { tools } = await client.listTools();
  return { methods, tools, client, w };
}

describe("MCP over HTTP, both protocol eras", () => {
  it("a 2026-07-28 client (server/discover) connects and lists the tools", async () => {
    const r = await connectOver("auto");
    expect(r.methods[0]).toBe("server/discover");
    expect(r.methods).not.toContain("initialize");
    expect(r.tools.length).toBeGreaterThan(0);
  });
  it("a 2025 client (initialize) still connects", async () => {
    const r = await connectOver("legacy");
    expect(r.methods[0]).toBe("initialize");
    expect(r.tools.length).toBeGreaterThan(0);
  });
});

describe("confirming where the app can't show a form (Claude.ai, Dec 2026)", () => {
  for (const mode of ["auto", "legacy"] as const) {
    it(`${mode}: confirm_udhaar posts nothing, keeps the entry waiting, and says only the owner can confirm`, async () => {
      const { client, w } = await connectOver(mode);
      const p: any = await client.callTool({ name: "propose_udhaar", arguments: { messageId: `m-${mode}`, customerName: "Customer Aye", kind: "udhaar", amount: "500" } });
      const id = p.structuredContent.proposalId;
      const r: any = await client.callTool({ name: "confirm_udhaar", arguments: { proposalId: id } });
      expect(r.isError).toBeFalsy();
      expect(r.structuredContent).toMatchObject({ status: "waiting", reason: "no_form_in_this_app" });
      expect(r.content[0].text).toMatch(/only the owner can confirm/i);
      expect((await w.door.pending(A)).map((x: any) => x.proposalId)).toContain(id);
    });
  }
});

describe("the per-entry link where there is no form (founder's \"a\", 16 Dec 2026)", () => {
  const link = async (c: any, id: string) => `https://ledger.test/approve?t=for-${c.userId}-${encodeURIComponent(id)}`;
  it("the owner gets a link for that one entry, still nothing posted", async () => {
    const { client, w } = await connectOver("auto", {}, { entryLink: link });
    const p: any = await client.callTool({ name: "propose_udhaar", arguments: { messageId: "m-link", customerName: "Customer Aye", kind: "udhaar", amount: "500" } });
    const id = p.structuredContent.proposalId;
    const r: any = await client.callTool({ name: "confirm_udhaar", arguments: { proposalId: id } });
    expect(r.structuredContent).toMatchObject({ status: "waiting", reason: "no_form_in_this_app", link: await link(A, id) });
    expect(r.content[0].text).toContain(await link(A, id));
    expect((await w.door.pending(A)).map((x: any) => x.proposalId)).toContain(id);
  });
  it("a role that may not confirm gets no link", async () => {
    let minted = 0;
    const { client } = await connectOver("auto", {}, { role: "staff", entryLink: async (c, id) => { minted++; return link(c, id); } });
    const r: any = await client.callTool({ name: "confirm_udhaar", arguments: { proposalId: "shop-a:none" } });
    expect(r.structuredContent?.link).toBeUndefined();
    expect(minted).toBe(0);
  });
});
