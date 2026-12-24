// Step 38: the dashboard from a fixed parts library. Made-up companies only.
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildMcpServer, DASHBOARD_URI } from "../../src/mcp/server.ts";
import { buildDashboard, dashboardText, Layout } from "../../src/dashboard/parts.ts";
import { DASHBOARD_HTML } from "../../src/screens/dashboard.generated.ts";
import { udhaarTools } from "../../src/tools/udhaar.ts";
import { A, A_STAFF, B, world } from "../tenant/helpers.ts";

const NOW = new Date("2026-12-14T10:00:00Z"); // the helpers' door clock: 14 Dec in Karachi
const ALL = { parts: ["today_total", "who_owes", "waiting", "trend_7d"] };

async function book(w: ReturnType<typeof world>, who: typeof A, id: string, name: string, kind: "udhaar" | "repayment", amount: string, confirm = true) {
  const t = udhaarTools(w.door);
  const p = await t.propose_udhaar.run(who, { messageId: id, customerName: name, kind, amount });
  if (confirm) await t.confirm_udhaar.run(who, { proposalId: p.proposalId, answer: (p as any).match?.kind === "none" ? "new_customer" : "yes" });
  return p;
}

describe("layout: the model may only pick parts from the library", () => {
  it("refuses unknown parts, repeats, an empty layout and extra fields", () => {
    for (const bad of [{ parts: ["sql_query"] }, { parts: ["who_owes", "who_owes"] }, { parts: [] }, { parts: ["who_owes"], html: "<b>" }, { parts: ["who_owes"], companyId: "shop-b" }])
      expect(Layout.safeParse(bad).success).toBe(false);
    expect(Layout.safeParse(ALL).success).toBe(true);
  });
});

describe("dashboard numbers come from the books, computed in code", () => {
  it("owner: today's total, who owes (highest first, with the total), waiting, and 7 days", async () => {
    const w = world();
    await book(w, A, "a1", "Customer Aye", "udhaar", "300");
    await book(w, A, "a2", "Customer Bee", "udhaar", "1000.50");
    await book(w, A, "a3", "Customer Aye", "repayment", "100");
    await book(w, A, "a4", "Customer Aye", "udhaar", "50", false); // still waiting
    const d = await buildDashboard(w.door, { ctx: A, role: "owner" }, ALL, NOW);
    const [today, owes, waiting, trend] = d.parts as any[];
    expect(today).toMatchObject({ part: "today_total", day: "2026-12-14", udhaar: "1300.50", repayment: "100.00", entries: 3 });
    expect(owes.rows).toEqual([{ name: "Customer Bee", balance: "1000.50" }, { name: "Customer Aye", balance: "200.00" }]);
    expect(owes.total).toBe("1200.50");
    expect(waiting.rows).toHaveLength(1);
    expect(trend.days.map((x: any) => x.day)).toEqual(["2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14"]);
    expect(trend.days[6]).toEqual({ day: "2026-12-14", udhaar: "1300.50", repayment: "100.00" });
    expect(dashboardText(d)).toMatch(/Customer Bee: Rs 1000\.50/);
  });
  it("a customer who paid back more than owed (below zero) sorts last and lowers the total", async () => {
    const w = world();
    await book(w, A, "a1", "Customer Aye", "udhaar", "100");
    await book(w, A, "a2", "Customer Aye", "repayment", "150");
    await book(w, A, "a3", "Customer Bee", "udhaar", "20");
    const owes: any = (await buildDashboard(w.door, { ctx: A, role: "owner" }, { parts: ["who_owes"] }, NOW)).parts[0];
    expect(owes.rows.map((r: any) => r.balance)).toEqual(["20.00", "-50.00"]);
    expect(owes.total).toBe("-30.00");
  });
  it("only the parts asked for, in the order asked", async () => {
    const d = await buildDashboard(world().door, { ctx: A, role: "owner" }, { parts: ["trend_7d", "today_total"] }, NOW);
    expect(d.parts.map((p) => p.part)).toEqual(["trend_7d", "today_total"]);
  });
});

describe("role and tenant walls apply to every part", () => {
  it("staff: the waiting part is 'not allowed', never empty or invented", async () => {
    const w = world();
    await book(w, A, "a1", "Customer Aye", "udhaar", "300", false);
    const d = await buildDashboard(w.door, { ctx: A_STAFF, role: "staff" }, ALL, NOW);
    expect(d.parts.find((p) => p.part === "waiting")).toEqual({ part: "waiting", notAllowed: true });
    expect(dashboardText(d)).toMatch(/waiting: not allowed/);
  });
  it("Tenant isolation: company A's dashboard never shows company B's customers or totals", async () => {
    const w = world();
    await book(w, B, "b1", "Customer Bee", "udhaar", "900");
    await book(w, B, "b2", "Customer Bee", "udhaar", "5", false);
    const d = await buildDashboard(w.door, { ctx: A, role: "owner" }, ALL, NOW);
    const s = JSON.stringify(d) + dashboardText(d);
    expect(s).not.toMatch(/Bee|900|b1|b2|shop-b/);
  });
});

describe("show_dashboard over MCP", () => {
  async function connect(w: ReturnType<typeof world>, who: typeof A, role: "owner" | "staff") {
    const server = buildMcpServer({ door: w.door, tenant: { ctx: who, role }, now: () => NOW });
    const client = new Client({ name: "t", version: "1" });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await server.connect(st); await client.connect(ct);
    return client;
  }
  it("returns text and structured parts, points to the dashboard screen, and refuses a made-up part", async () => {
    const w = world();
    await book(w, A, "a1", "Customer Aye", "udhaar", "300");
    const c = await connect(w, A, "owner");
    const tool: any = (await c.listTools()).tools.find((t) => t.name === "show_dashboard");
    expect(tool._meta.ui.resourceUri).toBe(DASHBOARD_URI);
    expect(tool.annotations.readOnlyHint).toBe(true);
    const r: any = await c.callTool({ name: "show_dashboard", arguments: { parts: ["who_owes"] } });
    expect(r.content[0].text).toMatch(/Customer Aye: Rs 300\.00/);
    expect(r.structuredContent.parts[0].rows[0]).toEqual({ name: "Customer Aye", balance: "300.00" });
    const bad: any = await c.callTool({ name: "show_dashboard", arguments: { parts: ["raw_sql"] } });
    expect(bad.isError).toBe(true);
    const res: any = await c.readResource({ uri: DASHBOARD_URI });
    expect(res.contents[0].text).toBe(DASHBOARD_HTML);
  });
  it("the screen is self-contained: no network loads", () => {
    expect(DASHBOARD_HTML).not.toMatch(/<script[^>]+src=|<link[^>]+href=|https?:\/\/[^"' ]+\.(js|css)/);
  });
});
