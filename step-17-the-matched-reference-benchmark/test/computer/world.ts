// Step 14's test world: step 13's, on close day, with each company's computer behind the real engine. The database, the
// policy, the sources, the scripts and the check are the real ones; the machine and the bucket are stand-ins.
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildSourcesServer } from "../../sources/src/server.ts";
import type { Tenant } from "../../src/contracts/fixtures.ts";
import { computerFileOf } from "../../src/computer/company-file.ts";
import { computerEngine, DUTY, type EngineDeps } from "../../src/computer/engine.ts";
import { companyFolder } from "../../src/computer/folder.ts";
import { computerMachine } from "../../src/computer/machine.ts";
import { closeInputs } from "../../src/computer/wire.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { CLOSE_DUTY } from "../../src/duties/nadia.ts";
import { createNeonMeter } from "../../src/identity/spending.ts";
import { closeFilesClient, type CloseFile } from "../../src/sources/client.ts";
import { browserWorld, CS, SB } from "../browser/world.ts";
import { memoryBucket, memoryStorage, standInBox } from "./stand-in.ts";

export { CS, DUTY, SB };
export const FEB = "2027-02";
export const CLOSE_DAY = "2027-03-05T09:00:00+05:00"; // Friday, the fifth working day

export async function computerWorld() {
  const w = await browserWorld();
  for (const [orgId, userId] of [[SB, "u-nadia"], [CS, "u-sana"]]) {
    const who = { orgId, userId, role: "owner" as const };
    const r = await requestChange(w.duties, who, CLOSE_DUTY.change, CLOSE_DUTY.words);
    if (!r.ok) throw new Error(r.reason);
    const c = await confirm(w.duties, who, r.dutyId, r.version, "haan");
    if (!c.ok) throw new Error(c.reason);
  }
  const bucket = memoryBucket();
  const meter = createNeonMeter(w.db, { now: () => w.clock.t });
  /** Changes a company's month-end files, as if its bank had sent something else. */
  const edit: Partial<Record<string, (f: CloseFile) => CloseFile | undefined>> = {};
  const logs: Record<string, unknown>[] = [];
  const company = async (tenant: string, file = computerFileOf(tenant)) => {
    const box = standInBox(w.clock);
    const machine = computerMachine({ box: box.box, storage: memoryStorage(), file, meter, now: () => w.clock.t, readyMs: 2000 });
    const { sources } = await w.depsFor(tenant);
    const client = new Client({ name: "test", version: "1" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await buildSourcesServer({ tenant: tenant as Tenant, sandbox: w.store[tenant] }).connect(b);
    await client.connect(a);
    const real = closeFilesClient(client);
    const close = { ...real, files: async (m: string, at: string) => (await real.files(m, at)).flatMap((f) => (edit[tenant] ? (edit[tenant]!(f) ?? []) : f)) };
    const folder = companyFolder(bucket, tenant, w.now);
    const inputs = (month: string) => closeInputs({ db: w.db, orgId: tenant, now: w.now, sources: { items: sources, close } }, month);
    const make = (over: Partial<EngineDeps> = {}) => computerEngine({ orgId: tenant, file, db: w.db, records: w.records, duties: w.duties, machine, folder, inputs, reviewer: "Imran", link: (id) => `https://desk.example.com/close/${id}`, now: w.now, log: (l) => { logs.push(l); }, ...over });
    return { tenant, file, box, machine, folder, inputs, make, engine: make() };
  };
  const box = await company(SB);
  return {
    ...w, bucket, meter, edit, logs, computer: company, mine: box,
    /** Thursday's visit to the supplier's portal, as step 13 makes it, and then close day. */
    async closeDay(o: { statement?: boolean } = {}) {
      if (o.statement !== false) await w.sb.engine.fetchStatement("metro-flour", "scheduled:2027-03-04");
      w.clock.t = Date.parse(CLOSE_DAY);
    },
    /** What the owner and the accountant got about the close. */
    told: async (t = SB) => (await w.inbox(t)).filter((e) => e.actionKey.startsWith("close:")),
  };
}
