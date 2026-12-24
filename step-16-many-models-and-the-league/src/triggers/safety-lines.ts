import type { TenantDb } from "../db/types.ts";
import { heldLine } from "../quarantine/hold.ts";
import { stoppedLine } from "../stops/stops.ts";

/** Step 12: the brief's lines about what was put aside and what is stopped. */
export const safetyLines = (db: TenantDb, tenant: string) => async (since: string | undefined, now: string) => (await Promise.all([heldLine(db, tenant, since), stoppedLine(db, tenant, now)])).filter(Boolean).join("\n") || undefined;
