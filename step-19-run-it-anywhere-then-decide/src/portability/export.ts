// Step 19: one customer's work in one file: duties, tasks, corrections and records. No key, no token, no signature, and no
// approval that still counts. Read by the database owner (scripts/export-company.ts), never by the worker: nothing in the
// deployed worker imports this folder.
import { z } from "zod";
import type { Query } from "../db/types.ts";
import { CARRIED, LEFT_BEHIND } from "./tables.ts";

export const FORMAT = "ledger-desk-worker-export";
const Row = z.record(z.string(), z.unknown());
export const ExportFile = z.strictObject({
  format: z.literal(FORMAT),
  version: z.literal(1),
  company: z.string().regex(/^[a-z0-9-]{3,64}$/),
  exported_at: z.string().datetime({ offset: true }),
  /** User IDs named in the rows. The restore asks who each one is in the next account. */
  people: z.array(z.string()),
  tables: z.record(z.string(), z.array(Row)),
  left_behind: z.record(z.string(), z.string()),
  removed: z.number().int().min(0),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
}).superRefine((f, c) => {
  const known = new Set(CARRIED.map((t) => t.table));
  for (const t of Object.keys(f.tables)) if (!known.has(t)) c.addIssue({ code: "custom", message: `${t} isn't a table an export holds` });
  for (const t of known) if (!f.tables[t]) c.addIssue({ code: "custom", message: `${t} is missing` });
  for (const [t, rows] of Object.entries(f.tables)) if (rows.some((r) => r.org_id !== f.company)) c.addIssue({ code: "custom", message: `${t} holds a row of another company` });
  // An approval in an export is history. One that could still be used makes the whole file invalid.
  for (const a of f.tables.approvals ?? []) if (!a.used_at && !a.closed_at) c.addIssue({ code: "custom", message: "an approval in this file isn't void" });
  for (const g of f.tables.standing_grants ?? []) if (!g.revoked_at) c.addIssue({ code: "custom", message: "a standing permission in this file isn't void" });
  for (const w of f.tables.waiting_work ?? []) if (/"sig"/.test(String(w.envelope))) c.addIssue({ code: "custom", message: "a waiting event still has its signature" });
});
export type ExportFile = z.infer<typeof ExportFile>;

/** What a key or a token looks like. A supplier's email can hold one too, so a match is taken out and counted. */
const SECRETS = [
  /\bgsk_[A-Za-z0-9]{16,}/g, /\bsk[-_](?:live|test|ant|proj)?[-_]?[A-Za-z0-9_-]{16,}/g, /\b(?:npg|ghp|gho|github_pat|xox[abp])_?[A-Za-z0-9_-]{10,}/g,
  /\bpostgres(?:ql)?:\/\/[^\s"@]+@[^\s"]+/g, /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/g, /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+/g, /-----BEGIN [A-Z ]*PRIVATE KEY-----[^-]*(?:-----END [A-Z ]*PRIVATE KEY-----)?/g,
];
export const GONE = "[taken out: it looked like a key]";
function clean(v: unknown, known: string[], hit: () => void): unknown {
  if (typeof v === "string") {
    let s = v;
    for (const k of known) if (s.includes(k)) { hit(); s = s.split(k).join(GONE); }
    for (const re of SECRETS) s = s.replace(re, () => { hit(); return GONE; });
    return s;
  }
  if (Array.isArray(v)) return v.map((x) => clean(x, known, hit));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x, known, hit)]));
  return v;
}

const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v);
/** Finds a file that was cut short or changed by accident. It isn't a signature: anyone who edits the file can write a new one. */
export async function digest(f: Omit<ExportFile, "sha256">): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(sorted(f))));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** Inside one read-only, repeatable-read transaction of the database owner, so every table is from the same moment. */
export async function exportCompany(q: Query, company: string, at: string, knownSecrets: string[] = []): Promise<ExportFile> {
  const p = (await q(`SELECT status FROM worker_principals WHERE org_id = $1`, [company])).rows[0];
  if (!p) throw new Error(`${company} has no worker here`);
  if (p.status !== "off") throw new Error(`${company}'s worker is still on: switch it off first, so nothing happens after the export and two workers never act for one shop`);
  for (const t of CARRIED) {
    if (t.busy && (await q(`SELECT 1 FROM ${t.table} WHERE org_id = $1 AND ${t.busy.where} LIMIT 1`, [company])).rows.length) throw new Error(`${t.busy.say}: let it finish, then export again`);
  }
  let removed = 0;
  const known = knownSecrets.filter((k) => k.length >= 12);
  const tables: ExportFile["tables"] = {};
  const people = new Set<string>();
  for (const t of CARRIED) {
    const rows = (await q(`SELECT to_jsonb(x) AS r FROM ${t.table} x WHERE org_id = $1 ORDER BY ${t.order}`, [company])).rows.map((x) => clean(x.r, known, () => void removed++) as Record<string, unknown>);
    for (const r of rows) {
      for (const c of t.people ?? []) if (typeof r[c] === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(r[c] as string) && !["owner", "worker", "system"].includes(r[c] as string)) people.add(r[c] as string);
      if (t.table === "stop_records" && r.scope === "approver") people.add(String(r.target));
      if (t.table === "approvals" && !r.used_at && !r.closed_at) r.closed_at = at;
      if (t.table === "standing_grants" && !r.revoked_at) r.revoked_at = at;
      if (t.table === "waiting_work") { const { sig: _sig, ...e } = JSON.parse(String(r.envelope)); r.envelope = JSON.stringify(e); }
    }
    tables[t.table] = rows;
  }
  const body = { format: FORMAT as typeof FORMAT, version: 1 as const, company, exported_at: at, people: [...people].sort(), tables, left_behind: LEFT_BEHIND, removed };
  return ExportFile.parse({ ...body, sha256: await digest(body) });
}
