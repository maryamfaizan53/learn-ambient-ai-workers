// Step 40: the plugin in venture/plugin is checked like code: valid JSON, an https connector, commands that
// name only tools the server really offers, and the same skill text the server would serve.
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildMcpServer } from "../../src/mcp/server.ts";
import { SHARED_SKILLS } from "../../src/skills/shared.ts";
import { A, world } from "../tenant/helpers.ts";

const root = new URL("../../../plugin/", import.meta.url);
// Line endings are normalized: a Windows checkout turns LF into CRLF, which is not a content change.
const read = (p: string) => readFileSync(new URL(p, root), "utf8").replace(/\r\n/g, "\n");

// The plugin is part of the Academy fork (venture/plugin). This repo has no copy, so there is nothing here to check and
// these three are skipped, not passed. Beside a plugin they run as before.
describe.skipIf(!existsSync(root))("venture/plugin", () => {
  it("has a manifest with a name and version, and an https connector", () => {
    const m = JSON.parse(read(".claude-plugin/plugin.json"));
    expect(m.name).toBe("ledger-desk");
    expect(m.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(read("CHANGELOG.md")).toContain(`## ${m.version}`);
    const mcp = JSON.parse(read(".mcp.json"));
    expect(mcp.mcpServers["ledger-desk"]).toEqual({ type: "http", url: expect.stringMatching(/^https:\/\/[^/]+\/mcp$/) });
    expect(read(".mcp.json")).not.toMatch(/token|secret|key|authorization/i);
  });
  it("its commands name only tools the server offers to the model", async () => {
    const server = buildMcpServer({ door: world().door, tenant: { ctx: A, role: "owner" } });
    const client = new Client({ name: "t", version: "1" });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await server.connect(st); await client.connect(ct);
    const offered = new Set((await client.listTools()).tools.map((t) => t.name));
    const files = readdirSync(new URL("commands/", root));
    expect(files.sort()).toEqual(["aaj-ki-list.md", "udhaar-kis-par.md"]);
    for (const f of files) {
      const named = [...read(`commands/${f}`).matchAll(/`([a-z_]+)`/g)].map((m) => m[1]!).filter((n) => n.includes("_") && n !== "who_owes");
      expect(named.length).toBeGreaterThan(0);
      for (const n of named) expect(offered.has(n), `${f} names ${n}`).toBe(true);
    }
  });
  it("bundles the same using-ledger-desk text the server serves, and never the unsigned business-or-personal skill", () => {
    expect(read("skills/using-ledger-desk/SKILL.md")).toBe(SHARED_SKILLS.find((s) => s.path === "using-ledger-desk")!.files["SKILL.md"]);
    expect(readdirSync(new URL("skills/", root))).toEqual(["using-ledger-desk"]);
  });
});

describe("directory rules every tool must meet (read 16 Dec 2026: Claude's connector checklist, OpenAI's plugin guidelines)", () => {
  it("every tool has a title and explicit readOnly, destructive and openWorld hints; names are 64 characters or fewer", async () => {
    const w = world();
    const server = buildMcpServer({
      door: w.door, tenant: { ctx: A, role: "owner" },
      skills: { store: (await import("../../src/skills/shop-rules.ts")).createMemoryShopRulesStore(), audit: async () => {}, currentRole: async () => "owner" },
      longWork: { jobs: {} as any, sealKey: "x".repeat(32), approvalLink: async () => "https://example.test", currentRole: async () => "owner" },
    });
    const client = new Client({ name: "t", version: "1" });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await server.connect(st); await client.connect(ct);
    const { tools } = await client.listTools();
    expect(tools.length).toBeGreaterThan(10);
    for (const t of tools) {
      expect(t.name.length, t.name).toBeLessThanOrEqual(64);
      expect(t.title, t.name).toBeTruthy();
      for (const h of ["readOnlyHint", "destructiveHint", "openWorldHint"] as const) expect(typeof t.annotations?.[h], `${t.name} ${h}`).toBe("boolean");
      expect(t.description ?? "", t.name).not.toMatch(/Rs ?\d+ a month|free trial|discount/i); // no pricing in descriptions
    }
  });
});
