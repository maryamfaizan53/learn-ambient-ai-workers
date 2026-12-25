// Step 19: an export into another account's database. It writes only for a company that has a worker there, switched off,
// and no work yet. Whatever the file says, no approval comes in able to be used: every action asks again.
import type { Query } from "../db/types.ts";
import { endEveryApproval } from "../policy/moved.ts";
import { sign, type Unsigned } from "../triggers/envelope.ts";
import { digest, ExportFile } from "./export.ts";
import { CARRIED } from "./tables.ts";

export type Restored = { rows: Record<string, number>; approvalsEnded: number; permissionsEnded: number };

/** Inside one transaction of the database owner: everything is written, or nothing is. */
export async function restoreCompany(q: Query, input: unknown, o: { at: string; people: Record<string, string>; signingKey: string }): Promise<Restored> {
  const f = ExportFile.parse(input);
  const { sha256, ...body } = f;
  if ((await digest(body)) !== sha256) throw new Error("this file isn't the one that was exported: it was cut short or changed");
  const p = (await q(`SELECT status, id FROM worker_principals WHERE org_id = $1`, [f.company])).rows[0];
  if (!p) throw new Error(`${f.company} has no worker in this account yet: npm run identity:seed first`);
  if (p.status !== "off") throw new Error(`${f.company}'s worker is on here: switch it off, restore, look at it, then switch it on`);
  if (f.tables.activity_records.some((r) => r.principal_id !== p.id)) throw new Error("the worker has another name in this account than in the file");
  const unknown = f.people.filter((x) => !o.people[x]);
  if (unknown.length) throw new Error(`who are these people in this account? ${unknown.join(", ")}`);
  const who = (v: unknown) => (typeof v === "string" && Object.hasOwn(o.people, v) ? o.people[v] : v);

  const rows: Record<string, number> = {};
  for (const t of CARRIED) if ((await q(`SELECT 1 FROM ${t.table} WHERE org_id = $1 LIMIT 1`, [f.company])).rows.length) throw new Error(`${f.company} already has work here (${t.table}): a restore never mixes two`);
  for (const t of CARRIED) {
    const cols = (await q(`SELECT column_name AS c, (is_identity = 'YES' OR column_default LIKE 'nextval(%') AS counted FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`, [t.table])).rows as { c: string; counted: boolean }[];
    const mine = f.tables[t.table].map((r) => {
      const x: Record<string, unknown> = { ...r };
      for (const c of t.people ?? []) x[c] = who(x[c]);
      if (t.table === "stop_records" && x.scope === "approver") x.target = who(x.target);
      return x;
    });
    for (const r of mine) for (const k of Object.keys(r)) if (!cols.some((c) => c.c === k)) throw new Error(`${t.table}.${k} isn't in this database: run the migrations first`);
    if (t.table === "waiting_work") for (const r of mine) r.envelope = JSON.stringify(await sign(JSON.parse(String(r.envelope)) as Unsigned, o.signingKey));
    // The order numbers are this database's own.
    const names = cols.filter((c) => !c.counted && mine.some((r) => c.c in r)).map((c) => `"${c.c}"`).join(", ");
    for (let i = 0; i < mine.length; i += 200) await q(`INSERT INTO ${t.table} (${names}) SELECT ${names} FROM jsonb_populate_recordset(NULL::${t.table}, $1::jsonb)`, [JSON.stringify(mine.slice(i, i + 200))]);
    rows[t.table] = Number((await q(`SELECT count(*) AS n FROM ${t.table} WHERE org_id = $1`, [f.company])).rows[0].n);
    if (rows[t.table] !== mine.length) throw new Error(`${t.table}: ${mine.length} rows in the file, ${rows[t.table]} here`);
  }
  // The file is checked above. This doesn't rely on it.
  const ended = await endEveryApproval(q, f.company, o.at);
  const voided = (t: string, used: string, end: string) => f.tables[t].filter((r) => !r[used] && r[end] === f.exported_at).length;
  return { rows, approvalsEnded: ended.approvals + voided("approvals", "used_at", "closed_at"), permissionsEnded: ended.permissions + voided("standing_grants", "never", "revoked_at") };
}
