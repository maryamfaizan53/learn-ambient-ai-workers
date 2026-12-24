// The founder's export on a shop's written request (step 33): POST /admin/export with ADMIN_TOKEN and
// { companyId, requestRef }. It runs through the governed door as the named identity system:export,
// writes an "export" entry in that shop's audit log before answering, and returns the CSV.
// Founder's promise (16 Dec 2026): the file within 7 days of the request.
import { z } from "zod";
import { sameSecret } from "../deletion/forget-route.ts";
import { Refused } from "../dsor/door.ts";
import { looksPersonal } from "../feedback/feedback.ts";
import { exportFileName, toCsv, type ExportRow } from "./csv.ts";

const Body = z.strictObject({
  companyId: z.string().regex(/^[A-Za-z0-9_-]{3,80}$/),
  requestRef: z.string().regex(/^[A-Za-z0-9 _.:-]{3,60}$/), // e.g. "req-16dec"; never a name, phone number or long run of digits
});

export const EXPORT_IDENTITY = "system:export";

export async function exportRoute(
  adminToken: string | undefined,
  run: (companyId: string) => Promise<{ asOf: string; rows: ExportRow[] }>,
  audit: (companyId: string, detail: Record<string, unknown>) => Promise<void>,
  req: Request,
): Promise<Response> {
  if (!adminToken || adminToken.length < 32) return new Response("not found", { status: 404 }); // off unless configured
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (req.method !== "POST" || !(await sameSecret(given, adminToken))) return new Response("refused", { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("bad input", { status: 400 });
  // Checked before any export: the audit log refuses phone-shaped text (a date like 2026-12-16 counts), and an
  // export must never run without its audit entry. Found on staging, 16 Dec 2026.
  if (looksPersonal(parsed.data.requestRef)) return new Response('bad input: requestRef looks like a phone number; use words, e.g. "req-16dec"', { status: 400 });
  let result: { asOf: string; rows: ExportRow[] };
  try { result = await run(parsed.data.companyId); }
  catch (e) { if (e instanceof Refused) return new Response("refused", { status: 403 }); throw e; }
  const { asOf, rows } = result;
  await audit(parsed.data.companyId, { via: "admin", requestRef: parsed.data.requestRef, rows: rows.length });
  return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${exportFileName(asOf.slice(0, 10))}"`, "cache-control": "no-store" } });
}
