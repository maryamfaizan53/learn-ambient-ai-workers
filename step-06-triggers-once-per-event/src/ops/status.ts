// Step 35: the public status page (founder's choice "4. a": a /status route on the Worker). It says whether the
// product answers and whether the database answers. It holds no shop data. Honest limit: if the Worker itself
// is down, this page is down too; the founder tells shops on WhatsApp then (runbook).
export async function statusPage(checkDb: () => Promise<void>, version: string, now = new Date()): Promise<Response> {
  let db = "working";
  try { await checkDb(); } catch { db = "not answering"; }
  const ok = db === "working";
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ledger Desk status</title><body style="font-family:system-ui;max-width:32rem;margin:2rem auto;padding:0 1rem">
<h1>Ledger Desk: ${ok ? "working" : "having a problem"}</h1>
<ul><li>Product: working</li><li>Database: ${db}</li></ul>
<p>Checked ${now.toISOString().slice(0, 16).replace("T", " ")} UTC. Version ${version.replace(/[^A-Za-z0-9.-]/g, "").slice(0, 12) || "unknown"}.</p>
<p>Entries you send while something is wrong are not lost: they wait for your "haan". If this page says there is a problem, we tell every shop on WhatsApp.</p>
</body></html>`;
  return new Response(html, { status: ok ? 200 : 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

/** The shop's own service levels for its owner (GET /api/v1/service-levels). */
export { listLevel, replyLevel } from "./service-levels.ts";
