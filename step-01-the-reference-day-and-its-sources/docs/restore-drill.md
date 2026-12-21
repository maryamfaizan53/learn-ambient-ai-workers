# Restore drill (step 35)

| Date | Database | Restored to | Ready in | Checked | Result |
| --- | --- | --- | --- | --- | --- |
| 2026-12-16 | dev | 12:45 UTC (1 hour earlier), new branch | about 7 seconds | shops, customers, entries, total, migrations | every count matched (1 shop, 31 customers, 102 entries, Rs 53,271.90, 15 migrations) |
| 2026-12-16 | **production** (her "5. haan") | 14:30 UTC, new branch `prod-restore-drill-16dec` | about 9 seconds | shops, entries, users, audit rows, migrations | matched production (15 migrations; 0 shops, 0 entries, 0 users: no shop has signed up on production yet) |

Both drill branches were deleted afterwards. **Honest limit:** production holds no customer data yet, so the production drill proves the mechanism and the schema, not a restore of real books. Repeat it after the first shop signs up. Neon's free plan keeps 6 hours of history; older damage can't be undone.

**How (for the next drill):** Neon console > Branches > Create branch > parent `production` > "Specific point in time" > check the counts with the SQL above > delete the branch. Pointing the Worker at a restored branch means setting `DATABASE_URL` again (`npx wrangler secret put DATABASE_URL --env production`).
