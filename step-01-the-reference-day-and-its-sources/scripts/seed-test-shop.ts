// Puts a few MADE-UP udhaar entries into the made-up shop "test-shop-1" on Neon dev, through the door
// (propose, then the owner's yes), so the month-end close on the dev Worker has something to close.
// Run: `npm run seed` (DATABASE_URL in .env, dev branch). Safe to run twice: message ids are fixed.
import { neonTenantDb } from "../src/db/neon.ts";
import { Pool } from "@neondatabase/serverless";
import { createMemoryAuthority } from "../src/dsor/authority.ts";
import { createDoor } from "../src/dsor/door.ts";
import { createNativeNeonUdhaarPort } from "../src/dsor/native-neon.ts";
import { createNeonDoorStore } from "../src/dsor/store-neon.ts";

const ctx = { companyId: "test-shop-1", userId: "test-owner-1" };
// Step 20: the made-up shop and owner also exist in Better Auth's tables (migrations/007), so the Worker's
// authority (Better Auth's member table) knows test-owner-1 is test-shop-1's owner. Made-up email domain.
const admin = new Pool({ connectionString: process.env.DATABASE_URL! });
await admin.query(`INSERT INTO "user" (id, name, email, "emailVerified") VALUES ($1, 'Test Owner', 'test-owner-1@example.test', false) ON CONFLICT DO NOTHING`, [ctx.userId]);
await admin.query(`INSERT INTO organization (id, name, slug, "createdAt") VALUES ($1, 'Test Shop 1', $1, now()) ON CONFLICT DO NOTHING`, [ctx.companyId]);
await admin.query(`INSERT INTO "member" (id, "organizationId", "userId", role, "createdAt") VALUES ('test-member-1', $1, $2, 'owner', now()) ON CONFLICT DO NOTHING`, [ctx.companyId, ctx.userId]);
await admin.end();
const db = neonTenantDb(process.env.DATABASE_URL!);
const door = createDoor({ port: createNativeNeonUdhaarPort(db), store: createNeonDoorStore(db), authority: createMemoryAuthority({ [ctx.companyId]: { [ctx.userId]: "owner" } }) });
const entries = [
  { messageId: "seed-1", customerName: "Akram", kind: "udhaar" as const, amount: "1200" },
  { messageId: "seed-2", customerName: "Bilal", kind: "udhaar" as const, amount: "800" },
  { messageId: "seed-3", customerName: "Akram", kind: "repayment" as const, amount: "500" },
];
for (const e of entries) {
  const p = await door.proposeUdhaar(ctx, e);
  console.log(p.question, "->", (await door.confirmUdhaar(ctx, { proposalId: p.proposalId, answer: "yes" })).status);
}
console.log(JSON.stringify((await door.balances(ctx)).balances.map((b) => `${b.name}: Rs ${b.balance}`)));
await db.end();
