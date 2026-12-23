// Step 38: the dashboard screen, inside the host's sandboxed frame. Standard MCP Apps API only. It draws the
// tool result it is given and calls no tool. Its one button asks the host, through the standard
// ui/message request, to open the step 22 review screen, where every answer is still checked by the server.
import { App, applyDocumentTheme, applyHostStyleVariables } from "@modelcontextprotocol/ext-apps";
import { renderDashboard } from "./view.ts";
import type { Dashboard } from "../../dashboard/parts.ts";

const app = new App({ name: "Ledger Desk dashboard", version: "0.1.0" });
const root = document.getElementById("app")!;
const status = document.getElementById("status")!;
const show = (d: Dashboard) => renderDashboard(document, root, d, async () => {
  const r: any = await app.sendMessage({ role: "user", content: [{ type: "text", text: "Open the udhaar review screen (udhaar_review) so I can answer the waiting entries." }] }).catch(() => ({ isError: true }));
  status.textContent = r?.isError ? "Yeh app screen khud nahi khol saka: 'udhaar review kholo' likh dein." : "Review screen khul rahi hai...";
});

app.ontoolresult = (p: any) => { if (p?.structuredContent) show(p.structuredContent as Dashboard); };
app.onhostcontextchanged = (ctx: any) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};
await app.connect();
const ctx: any = app.getHostContext();
if (ctx?.theme) applyDocumentTheme(ctx.theme);
if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
