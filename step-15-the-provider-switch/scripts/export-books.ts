// Exports one shop's books as a CSV, on that shop's written request (founder-only).
// Reads WORKER_URL (or STAGING_URL) and ADMIN_TOKEN from .env; never prints the token.
// Usage: npm run export-books -- <companyId> "<request ref, e.g. req-16dec>"
// Writes exports/<companyId>-<file>.csv. exports/ is git-ignored: the file holds a customer's data,
// so it never goes in the repo. Send it to the owner, then delete it.
import { mkdirSync, writeFileSync } from "node:fs";
const base = process.env.WORKER_URL ?? process.env.STAGING_URL;
const token = process.env.ADMIN_TOKEN;
const [companyId, requestRef] = process.argv.slice(2);
if (!base || !token || !companyId || !requestRef) {
  console.error('Usage: npm run export-books -- <companyId> "<request ref>"   (WORKER_URL and ADMIN_TOKEN in .env)');
  process.exit(1);
}
const res = await fetch(new URL("/admin/export", base), {
  method: "POST",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify({ companyId, requestRef }),
});
if (!res.ok) {
  console.error(res.status, await res.text());
  process.exit(1);
}
const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "books.csv";
const text = await res.text();
mkdirSync("exports", { recursive: true });
const path = `exports/${companyId}-${name}`;
writeFileSync(path, text);
console.log(`Saved ${path} (${text.trim().split("\n").length - 1} entries). Audited as "export". Send it to the owner, then delete it.`);
