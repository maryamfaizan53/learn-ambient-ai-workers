// Drives one month-end close on the DEV Worker for the made-up shop, without JSON quoting in PowerShell.
//   npm run close -- start     start the close for test-shop-1, period 2026-12 (stable id)
//   npm run close -- status    show its steps
// The old "haan" command (sending the owner's check straight to the Workflow) was REMOVED on 13 Dec 2026:
// step 24 finding F1, the founder's "15a". The owner now confirms only through the signed link.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Run wrangler's own JS with this Node, so no shell touches the JSON (works the same on Windows).
const WRANGLER = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));

const WF = "ambient-step-04-worker-udhaar-close";
const params = { companyId: "test-shop-1", period: "2026-12" };
const id = `company-${params.companyId}-close-${params.period}`;
const cmd = process.argv[2];
const args =
  cmd === "start" ? ["workflows", "trigger", WF, JSON.stringify(params), "--id", id] :
  cmd === "status" ? ["workflows", "instances", "describe", WF, id] :
  undefined;
if (!args) {
  console.log("use: npm run close -- start | status");
  process.exit(1);
}
const r = spawnSync(process.execPath, [WRANGLER, ...args], { stdio: "inherit" });
process.exit(r.status ?? 1);
