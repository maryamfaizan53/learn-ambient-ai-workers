// @vitest-environment happy-dom
// Step 22: the udhaar review screen (MCP App). Made-up companies only.
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildMcpServer, MAX_ROWS, REVIEW_URI } from "../../src/mcp/server.ts";
import { renderReview, CSS } from "../../src/screens/review/view.ts";
import { REVIEW_HTML } from "../../src/screens/review.generated.ts";
import { udhaarTools } from "../../src/tools/udhaar.ts";
import { A, A_STAFF, B, world } from "../tenant/helpers.ts";

const HTML_BUDGET = 512 * 1024; // co-founder's default budget; the founder decides
const RESULT_BUDGET = 32 * 1024;

async function connect(w: ReturnType<typeof world>, who: typeof A, role: "owner" | "staff", formAnswer?: "yes" | "no") {
  const server = buildMcpServer({ door: w.door, tenant: { ctx: who, role } });
  const client = new Client({ name: "t", version: "1" }, { capabilities: formAnswer ? { elicitation: { form: {} } } : {} });
  if (formAnswer) client.setRequestHandler("elicitation/create", async () => ({ action: "accept", content: { answer: formAnswer } }));
  const [ct, st] = InMemoryTransport.createLinkedPair();
  await server.connect(st); await client.connect(ct);
  return client;
}

describe("review screen: server side", () => {
  it("the screen's tool also returns a complete text answer", async () => {
    const w = world();
    await udhaarTools(w.door).propose_udhaar.run(A, { messageId: "a1", customerName: "Customer Aye", kind: "udhaar", amount: "300" });
    const c = await connect(w, A, "owner");
    const r: any = await c.callTool({ name: "udhaar_review", arguments: {} });
    const t = r.content[0].text;
    expect(t).toMatch(/Customer Aye ne Rs 300 ka udhaar liya\. sahi hai\?/);
    expect(t).toMatch(/id shop-a:a1/);
    expect(t).toMatch(/confirm_udhaar/);
    const tools = await c.listTools();
    expect((tools.tools.find((x) => x.name === "udhaar_review") as any)._meta.ui.resourceUri).toBe(REVIEW_URI);
  });
  it("a click is a server-checked call: the owner's Haan posts; staff calling the hidden tool directly is refused", async () => {
    const w = world();
    const p = await udhaarTools(w.door).propose_udhaar.run(A, { messageId: "a1", customerName: "Customer Aye", kind: "udhaar", amount: "300" });
    const staff = await connect(w, A_STAFF, "staff");
    const refused: any = await staff.callTool({ name: "answer_udhaar_from_screen", arguments: { proposalId: p.proposalId, answer: "yes" } });
    expect(refused.isError).toBe(true);
    expect(await w.port.listMovements(A)).toEqual([]);
    const owner = await connect(w, A, "owner", "yes");
    const ok: any = await owner.callTool({ name: "answer_udhaar_from_screen", arguments: { proposalId: p.proposalId, answer: "yes" } });
    expect(ok.structuredContent.status).toBe("posted");
  });
  it("F12 (founder's 14a): a Haan press is asked once more in the app's form; if the form says no, nothing posts", async () => {
    const w = world();
    const p = await udhaarTools(w.door).propose_udhaar.run(A, { messageId: "a1", customerName: "Customer Aye", kind: "udhaar", amount: "300" });
    const c = await connect(w, A, "owner", "no");
    await c.callTool({ name: "answer_udhaar_from_screen", arguments: { proposalId: p.proposalId, answer: "yes" } });
    expect(await w.port.listMovements(A)).toEqual([]);
  });
  it("a user of company A can't load or answer company B's screen data", async () => {
    const w = world();
    const pb = await udhaarTools(w.door).propose_udhaar.run(B, { messageId: "b1", customerName: "Customer Bee", kind: "udhaar", amount: "900" });
    const c = await connect(w, A, "owner");
    const r: any = await c.callTool({ name: "udhaar_review", arguments: {} });
    expect(JSON.stringify(r)).not.toMatch(/Bee/);
    const x: any = await c.callTool({ name: "answer_udhaar_from_screen", arguments: { proposalId: pb.proposalId, answer: "yes" } });
    expect(x.isError).toBe(true);
    expect(await w.port.listMovements(B)).toEqual([]);
  });
  it("the result stays within the payload budget even with many rows", async () => {
    const w = world();
    const t = udhaarTools(w.door);
    for (let i = 0; i < 120; i++) await t.propose_udhaar.run(A, { messageId: `m${i}`, customerName: `Customer Number ${i}`, kind: "udhaar", amount: "10" });
    const c = await connect(w, A, "owner");
    const r: any = await c.callTool({ name: "udhaar_review", arguments: {} });
    expect(r.structuredContent.pending).toHaveLength(MAX_ROWS);
    expect(JSON.stringify(r).length).toBeLessThan(RESULT_BUDGET);
  });
  it("the screen is one self-contained HTML file within budget, served as an MCP App resource", async () => {
    const c = await connect(world(), A, "owner");
    const res: any = await c.readResource({ uri: REVIEW_URI });
    expect(res.contents[0].mimeType).toBe("text/html;profile=mcp-app");
    expect(REVIEW_HTML.length).toBeLessThan(HTML_BUDGET);
    expect(REVIEW_HTML).not.toMatch(/<script[^>]+src=|<link[^>]+href=["']https?:/); // nothing loaded from the network
  });
  it("a half-finished review resumes anywhere: the waiting entries live in the company's records, not the client", async () => {
    const w = world();
    const t = udhaarTools(w.door);
    const p1 = await t.propose_udhaar.run(A, { messageId: "a1", customerName: "Customer One", kind: "udhaar", amount: "1" });
    await t.propose_udhaar.run(A, { messageId: "a2", customerName: "Customer Two", kind: "udhaar", amount: "2" });
    await (await connect(w, A, "owner", "yes")).callTool({ name: "answer_udhaar_from_screen", arguments: { proposalId: p1.proposalId, answer: "yes" } });
    const other: any = await (await connect(w, A, "owner")).callTool({ name: "udhaar_review", arguments: {} }); // another client
    expect(other.structuredContent.pending.map((p: any) => p.question)).toEqual([expect.stringMatching(/Customer Two/)]);
    const b: any = await (await connect(w, B, "owner")).callTool({ name: "udhaar_review", arguments: {} });
    expect(b.structuredContent.pending).toEqual([]);
  });
});

describe("review screen: in the browser", () => {
  const data = (name: string) => ({ asOf: "2026-12-14T10:00:00Z", pending: [{ proposalId: "p1", question: `${name} ne Rs 5 ka udhaar liya. sahi hai?` }], balances: [{ name, balance: "5.00" }] });
  it("a customer record holding HTML or script is shown as text, never run", () => {
    const root = document.createElement("div");
    (globalThis as any).pwned = false;
    renderReview(document, root, data(`<img src=x onerror="globalThis.pwned=true"><script>globalThis.pwned=true</script>`), () => {});
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("script")).toBeNull();
    expect(root.textContent).toContain("<script>");
    expect((globalThis as any).pwned).toBe(false);
  });
  it("works by keyboard with spoken labels: real buttons, labelled, with visible focus and a phone-width layout", () => {
    const root = document.createElement("div");
    const answers: string[] = [];
    renderReview(document, root, data("Customer Aye"), (id, a) => answers.push(`${id}:${a}`));
    const buttons = [...root.querySelectorAll("button")];
    expect(buttons).toHaveLength(2);
    for (const b of buttons) { expect(b.getAttribute("type")).toBe("button"); expect(b.getAttribute("aria-label")).toMatch(/Customer Aye/); }
    buttons[0].click();
    expect(answers).toEqual(["p1:yes"]);
    expect((buttons[1] as HTMLButtonElement).disabled).toBe(true); // no double answer
    expect(CSS).toMatch(/:focus-visible/);
    expect(CSS).toMatch(/@media \(max-width:420px\)/);
    expect(root.querySelectorAll("th[scope=col]")).toHaveLength(2);
  });
});
