// Runs the end-of-day list now on a deployed Worker (founder-only), to test it on staging or redo a missed night.
// Reads STAGING_URL (or WORKER_URL) and ADMIN_TOKEN from .env; never prints the token.
// Usage: npm run daily-list-now -- [YYYY-MM-DD] [companyId]   (default day: today in Karachi)
export {};
const base = process.env.WORKER_URL ?? process.env.STAGING_URL;
const token = process.env.ADMIN_TOKEN;
if (!base || !token) {
  console.error("Set STAGING_URL (or WORKER_URL) and ADMIN_TOKEN in .env first.");
  process.exit(1);
}
const day = process.argv[2] ?? new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
const companyId = process.argv[3];
const res = await fetch(new URL("/admin/daily-list", base), {
  method: "POST",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify(companyId ? { day, companyId } : { day }),
});
console.log(res.status, await res.text());
console.log(res.ok ? "Queued. To read the text: npm run summaries" : "Not queued.");
