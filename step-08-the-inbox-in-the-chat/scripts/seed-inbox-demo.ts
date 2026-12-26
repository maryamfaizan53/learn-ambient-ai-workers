// Step 8: fills the demo Worker's own database for the two screenshots: one account, the made-up bakery, and the Metro Flour
// bill after the oven repair. Recorded proposals, synthetic data, no model.
//   npm run migrate              first, on the same empty database
//   npm run seed:inbox-demo      asks for an email and a new password in your own terminal
// It refuses a database that already has a company or a person, so it can't touch another product's data.
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { createAuth } from "../src/auth/better-auth.ts";
import { neonTenantDb } from "../src/db/neon.ts";
import type { TenantDb } from "../src/db/types.ts";
import { NADIA } from "../src/duties/nadia.ts";
import { ITEMS, prepare } from "./inbox-session.ts";

type Pool = Parameters<typeof createAuth>[1] & {};

export async function seedInboxDemo(db: TenantDb, pool: Pool, who: { email: string; password: string }): Promise<{ userId: string; tasks: string[] }> {
  const n = (await pool.query(`SELECT (SELECT count(*) FROM organization)::int + (SELECT count(*) FROM "user")::int AS n`)).rows[0].n;
  if (Number(n) !== 0) throw new Error("this database already has a company or a person: use a new, empty one");
  // The secret signs only this script's own session, which nobody uses; the password's hash doesn't depend on it.
  const auth = createAuth({ DATABASE_URL: "unused", BETTER_AUTH_SECRET: randomBytes(32).toString("hex"), BETTER_AUTH_URL: "http://localhost", SIGNUP_ALLOWLIST: who.email }, pool);
  const { user } = await auth.api.signUpEmail({ body: { email: who.email, password: who.password, name: "Nadia (demo)" } });
  await pool.query(`INSERT INTO organization (id, name, slug, "createdAt") VALUES ($1, 'Sunrise Bakery', $1, now())`, [NADIA.orgId]);
  await pool.query(`INSERT INTO "member" (id, "organizationId", "userId", role, "createdAt") VALUES ('demo-member-1', $1, $2, 'owner', now())`, [NADIA.orgId, user.id]);
  const { records } = await prepare(ITEMS[1], Date.now, { db, userId: user.id });
  return { userId: user.id, tasks: (await records.openTasks(NADIA.orgId)).map((t) => t.id) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.env.DATABASE_URL || !process.stdin.isTTY) {
    console.error("Run this in your own terminal, with DATABASE_URL in .env.");
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const email = (await rl.question("Email for the demo account: ")).trim();
  const password = await rl.question("A new password, used nowhere else (8 characters or more): ");
  rl.close();
  const db = neonTenantDb(process.env.DATABASE_URL);
  try {
    const r = await seedInboxDemo(db, db.pool as unknown as Pool, { email, password });
    console.log(`Ready. Waiting in the inbox: ${r.tasks.join(", ")}`);
  } catch (e) {
    console.log(`Stopped: ${(e as Error).message}`);
    process.exitCode = 1;
  } finally { await db.end(); }
}
