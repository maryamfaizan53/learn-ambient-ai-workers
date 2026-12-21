// The same contract against the real Neon dev branch. Runs only when DATABASE_URL is set
// (the founder's laptop, .env, dev branch only). Each run uses fresh made-up company ids.
import { randomUUID } from "node:crypto";
import { describe } from "vitest";
import { neonTenantDb } from "../../src/db/neon.ts";
import { createNativeNeonUdhaarPort } from "../../src/dsor/native-neon.ts";
import type { TenantContext, UdhaarPort } from "../../src/dsor/types.ts";
import { runUdhaarPortContract } from "./udhaar-port.contract.ts";
import { runDoorStoreContract } from "./door-store.contract.ts";
import { createNeonDoorStore } from "../../src/dsor/store-neon.ts";
import type { DoorStore } from "../../src/dsor/store.ts";
import { runCaseFileContract } from "./case-file.contract.ts";
import { createNeonCaseFile } from "../../src/ssor/case-file-neon.ts";
import type { CaseFile } from "../../src/ssor/case-file.ts";

const url = process.env.DATABASE_URL;

// The contract uses the company ids "shop-a" and "shop-b"; prefix them per run so runs never collide.
function prefixed(port: UdhaarPort, run: string): UdhaarPort {
  const c = (ctx: TenantContext) => ({ ...ctx, companyId: `test-${run}-${ctx.companyId}` });
  return {
    listCustomers: (ctx) => port.listCustomers(c(ctx)),
    addCustomer: (ctx, n) => port.addCustomer(c(ctx), n),
    postMovement: (ctx, m) => port.postMovement(c(ctx), m),
    listMovements: (ctx) => port.listMovements(c(ctx)),
    unsentEvents: (ctx) => port.unsentEvents(c(ctx)),
    markSent: (ctx, ids) => port.markSent(c(ctx), ids),
  };
}

function prefixedStore(store: DoorStore, run: string): DoorStore {
  const c = (ctx: TenantContext) => ({ ...ctx, companyId: `test-${run}-${ctx.companyId}` });
  return Object.fromEntries(
    Object.entries(store).map(([k, f]) => [k, (ctx: TenantContext, ...rest: unknown[]) => (f as any)(c(ctx), ...rest)]),
  ) as unknown as DoorStore;
}

function prefixedCase(cf: CaseFile, run: string): CaseFile {
  const c = (ctx: TenantContext) => ({ ...ctx, companyId: `test-${run}-${ctx.companyId}` });
  return Object.fromEntries(
    Object.entries(cf).map(([k, f]) => [k, (ctx: TenantContext, ...rest: unknown[]) => (f as any)(c(ctx), ...rest)]),
  ) as CaseFile;
}

describe.skipIf(!url)("live Neon dev", () => {
  runCaseFileContract("neon (live Neon dev)", async () => prefixedCase(createNeonCaseFile(neonTenantDb(url!)), randomUUID().slice(0, 8)));
  runDoorStoreContract("neon (live Neon dev)", async () => prefixedStore(createNeonDoorStore(neonTenantDb(url!)), randomUUID().slice(0, 8)));
  runUdhaarPortContract("native-neon (live Neon dev)", async () =>
    prefixed(createNativeNeonUdhaarPort(neonTenantDb(url!)), randomUUID().slice(0, 8)),
  );
});
