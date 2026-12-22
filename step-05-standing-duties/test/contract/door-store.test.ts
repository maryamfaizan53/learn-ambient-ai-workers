import { createMemoryDoorStore } from "../../src/dsor/store.ts";
import { createNeonDoorStore } from "../../src/dsor/store-neon.ts";
import { runDoorStoreContract } from "./door-store.contract.ts";
import { pgliteTenantDb } from "./pglite-db.ts";

runDoorStoreContract("memory", async () => createMemoryDoorStore());
runDoorStoreContract("neon (on PGlite)", async () => createNeonDoorStore(await pgliteTenantDb()));
