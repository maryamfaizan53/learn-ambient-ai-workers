// Runs inside the host's sandboxed frame (Claude, ChatGPT or another MCP Apps host). Only the standard
// MCP Apps API from @modelcontextprotocol/ext-apps: no client-specific calls. Every action is a call to
// our own server, where the tenant module and the role table decide.
import { App, applyDocumentTheme, applyHostStyleVariables } from "@modelcontextprotocol/ext-apps";
import { renderReview, type ReviewData } from "./view.ts";

const app = new App({ name: "Ledger Desk udhaar review", version: "0.1.0" });
const root = document.getElementById("app")!;
const status = document.getElementById("status")!;

function show(data: ReviewData) {
  renderReview(document, root, data, async (proposalId, answer) => {
    status.textContent = "Bhej rahe hain...";
    const r: any = await app.callServerTool({ name: "answer_udhaar_from_screen", arguments: { proposalId, answer } });
    status.textContent = r?.content?.[0]?.text ?? "";
    const fresh: any = await app.callServerTool({ name: "udhaar_review", arguments: {} });
    if (fresh?.structuredContent) show(fresh.structuredContent as ReviewData);
  });
}

app.ontoolresult = (p: any) => { if (p?.structuredContent) show(p.structuredContent as ReviewData); };
app.onhostcontextchanged = (ctx: any) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};
await app.connect();
const ctx: any = app.getHostContext();
if (ctx?.theme) applyDocumentTheme(ctx.theme);
if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
